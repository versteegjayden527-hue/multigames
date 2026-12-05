const selectRounds = require('./krillion-select.js');
const matchAnswer = require('./krillion-autocorrect.js');
const validation = require('./krillion-validation.js');
const packs = require('./krillion-load.cjs');
const {find: findExtra} = require('./krillion-extra.cjs');
const {installPacketGuard}=require('./fred-packet-guard.cjs');
module.exports = function(io, options = {}) {
  const n = io.of('/krillion'), rooms = new Map();
  const roundMs = options.roundMs ?? 25000, transitionMs = options.transitionMs ?? 8000, openingMs = options.openingMs ?? 100;
  // Reserve time for the longest dive, landing reveal and the full scoreboard window.
  const animationBudgetMs = options.animationBudgetMs ?? 5000;
  const validMode = mode => typeof mode === 'string' && Object.hasOwn(packs, mode) && Array.isArray(packs[mode]);
  const reply = (ack, result) => { if(typeof ack === 'function') ack(result); };
  const current = s => rooms.get(s.data.code);
  const deferred=r=>['unique','steal'].includes(r.format);
  const timeFor=r=>r.format==='speed'?5000:roundMs;
  const canonical=a=>String(a||'').normalize('NFKD').replace(/\p{M}/gu,'').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
  const validAdmin = typeof options.validAdmin==='function'?options.validAdmin:()=>false;
  const allConsent = r => r.players.size>=2&&[...r.players.values()].every(p=>p.adminConsent===true);
  function state(r) {
    const snapshot={code:r.code,host:r.host,mode:r.mode,adultPending:r.mode==='18+'&&![...r.players.values()].every(p=>p.adultConsent),phase:r.phase,format:r.format||"solo",votes:r.votes?.size||0,adminAllowed:r.phase==='lobby'?allConsent(r):r.adminAllowed===true,practiceMatch:r.practiceMatch===true, ...(r.phase==='finished' ? {review:r.questions.slice(0,r.i>=7?7:r.i).map(q=>({q:q.q,nl:q.nl,top:Object.keys(q.a).find(key=>q.a[key]===100)}))} : {}),...(r.phase==='transition'&&r.i>=0?{roundResult:{i:r.i,q:r.questions[r.i].q,nl:r.questions[r.i].nl,players:[...r.players.values()].map(p=>({id:p.id,name:p.name,depth:p.depth,team:p.team,eliminated:p.eliminated,validCount:p.answers.filter(a=>a?.score>0).length,answer:p.answers[r.i]}))}}:{}),matchId:r.matchId,players:[...r.players.values()].map(({id,name,depth,done,adminConsent,adultConsent,answers,team,eliminated})=>({id,name,depth,done,team,eliminated,adultConsent:adultConsent===true,adminConsent:adminConsent===true,...(r.phase==='finished'?{answers}:{})}))};
    if(r.format==='blind'&&r.phase!=='finished'){for(const p of r.players.values()){const personal={...snapshot,players:snapshot.players.map(x=>x.id===p.id?x:{...x,depth:null})};if(snapshot.roundResult)personal.roundResult={...snapshot.roundResult,players:snapshot.roundResult.players.filter(x=>x.id===p.id)};n.to(p.id).emit('state',personal);}}else n.to(r.code).emit('state',snapshot);
  }
  function leave(s) {
    const r = current(s); if(!r)return;
    s.leave(r.code); delete s.data.code; r.players.delete(s.id);r.votes?.delete(s.id);
    if(!r.players.size){clearTimeout(r.timer);rooms.delete(r.code);options.onRemoved?.(r.code);return;}
    if(r.host===s.id)r.host=r.players.keys().next().value;
    state(r);
    if(r.phase==='playing'&&[...r.players.values()].every(p=>p.done))next(r);
  }
  function next(r) {
    if(r.phase!=='playing')return;
    clearTimeout(r.timer);
    const matchId=r.matchId;
    for(const p of r.players.values()){if(r.i>=0&&!p.answers[r.i])p.answers[r.i]={answer:"",accepted:"",score:0};p.done=true;}
    if(r.format==='steal'&&r.i>=0){const winners=new Map();for(const p of r.players.values()){const a=p.answers[r.i];if(!a.score)continue;const k=canonical(a.accepted),w=winners.get(k);if(!w||a.order<w.order)winners.set(k,a);}for(const p of r.players.values()){const a=p.answers[r.i];if(a.score&&winners.get(canonical(a.accepted))!==a){a.score=0;a.stolen=true;}delete a.order;p.depth+=a.score*10;}}
    if(r.format==='unique'&&r.i>=0){const counts=new Map();for(const p of r.players.values()){const a=p.answers[r.i];if(a.score){const k=canonical(a.accepted);counts.set(k,(counts.get(k)||0)+1);}}for(const p of r.players.values()){const a=p.answers[r.i];if(a.score&&counts.get(canonical(a.accepted))>1){a.score=0;a.duplicate=true;}p.depth+=a.score*10;}}
    if(r.format==='elimination'&&r.i>=0&&r.i<6){const active=[...r.players.values()].filter(p=>!p.eliminated);if(active.length>1){const min=Math.min(...active.map(p=>p.depth));const low=active.filter(p=>p.depth===min);if(low.length<active.length)for(const p of low)p.eliminated=true;}}
    r.votes=new Set();r.phase='transition';state(r);
    r.timer=setTimeout(()=>{
      if(rooms.get(r.code)!==r||r.matchId!==matchId||r.phase!=='transition')return;
      if(++r.i===7||(r.format==='elimination'&&[...r.players.values()].filter(p=>!p.eliminated).length<=1)){r.phase='finished';if((!r.format||r.format==='solo')&&!r.practiceMatch&&r.mode!=='18+'&&r.i===7){try{options.onFinished?.(r.mode,[...r.players.values()].filter(p=>p.answers.length===7).map(p=>({name:p.name,points:p.depth/10})));}catch(err){console.error('Krillion records:',err.message);}}state(r);return;}
      r.phase='playing';for(const p of r.players.values())p.done=!!p.eliminated;
      r.revision=0;r.votes=new Set();r.deadline=Date.now()+timeFor(r);state(r);
      n.to(r.code).emit('question',{i:r.i,q:r.questions[r.i].q,nl:r.questions[r.i].nl,deadline:r.deadline,remainingMs:Math.max(0,r.deadline-Date.now()),revision:r.revision,matchId:r.matchId});
      r.timer=setTimeout(()=>next(r),timeFor(r));
    },r.i<0?openingMs:animationBudgetMs+transitionMs);
  }
  function join(s,r,name,adultConsent=false){s.data.code=r.code;s.join(r.code);r.players.set(s.id,{id:s.id,name:String(name).trim().slice(0,20),depth:0,done:false,adultConsent:adultConsent===true,adminConsent:false,answers:[]});}
  n.on('connection',s=>{
    installPacketGuard(s);
    s.on('create',(d,ack)=>{
      if(typeof d?.name!=='string'||!d.name.trim())return reply(ack,{error:'Vul eerst je naam in'});
      if(!validMode(d?.mode))return reply(ack,{error:'Invalid mode'});
      if(d.mode==='18+')return reply(ack,{error:'18+ confirmation required'});
      if(rooms.size>=1000)return reply(ack,{error:'Kamerlimiet bereikt'});
      leave(s);let code;do{code=require('crypto').randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
      const r={code,mode:d.mode,host:s.id,phase:'lobby',players:new Map(),i:-1,matchId:0};rooms.set(code,r);join(s,r,d.name,false);reply(ack,{ok:true});state(r);
    });
    s.on('join',(d,ack)=>{
      if(typeof d?.name!=='string'||!d.name.trim())return reply(ack,{error:'Vul eerst je naam in'});
      const r=rooms.get(String(d?.code||'').toUpperCase().trim());
      if(!r||r.phase!=='lobby'||(r.players.size>=8&&s.data.code!==r.code))return reply(ack,{error:'Room unavailable'});
      if(s.data.code!==r.code){if(options.isLocked?.(r.code))return reply(ack,{error:'Deze kamer is gesloten door de admin.'});leave(s);join(s,r,d.name,false);}
      reply(ack,{ok:true});state(r);
    });
    s.on('adminConsent',(d,ack)=>{const r=current(s),p=r?.players.get(s.id);if(!p||r.phase!=='lobby')return reply(ack,{error:'Only in the lobby'});p.adminConsent=d?.allowed===true;reply(ack,{ok:true});state(r);});
    s.on('adultConsent',(d,ack)=>{
      const r=current(s),p=r?.players.get(s.id);
      if(!p||r.phase!=='lobby')return reply(ack,{error:'Only in the lobby'});
      if(r.mode==='18+'&&d?.allowed!==true)return reply(ack,{error:'Leave the 18+ room first'});
      p.adultConsent=d?.allowed===true;reply(ack,{ok:true});state(r);
    });
    s.on('setMode',(d,ack)=>{
      const r=current(s);
      if(!r||r.phase!=='lobby'||r.host!==s.id)return reply(ack,{error:'Only the host can change mode in the lobby'});
      if(!validMode(d?.mode))return reply(ack,{error:'Invalid mode'});
      if(d.mode==='18+')return reply(ack,{error:'All players must confirm 18+'});
      r.mode=d.mode;state(r);reply(ack,{ok:true,mode:r.mode});
    });
    s.on('adminAdult',(d,ack)=>{
      const r=current(s);if(!r||r.phase!=='lobby'||!validAdmin(d?.token))return reply(ack,{error:'Admin only, in lobby'});
      if(d.enabled===true){if(!validMode('18+'))return reply(ack,{error:'18+ unavailable'});if(r.mode!=='18+'){r.previousMode=r.mode;r.mode='18+';for(const p of r.players.values())p.adultConsent=false;}}
      else if(r.mode==='18+'){r.mode=r.previousMode||'Classic';for(const p of r.players.values())p.adultConsent=false;}
      state(r);reply(ack,{ok:true});
    });
    s.on('rematch',()=>{
      const r=current(s);if(!r||r.phase!=='finished')return;
      clearTimeout(r.timer);r.i=-1;r.questions=[];r.deadline=0;r.phase='lobby';r.adminAllowed=false;r.practiceMatch=false;
      for(const p of r.players.values()){p.depth=0;p.done=false;p.answers=[];p.eliminated=false;}
      state(r);
    });
    s.on('format',(d,ack)=>{const r=current(s);if(!r||r.host!==s.id||r.phase!=='lobby'||!['solo','team','elimination','speed','reverse','unique','steal','blind','coop'].includes(d?.format))return reply(ack,{error:'Alleen de host in de lobby'});r.format=d.format;state(r);reply(ack,{ok:true});});
    s.on('voteReplace',(d,ack)=>{const r=current(s),p=r?.players.get(s.id);if(!p||p.eliminated||r.phase!=='playing'||r.i!==d?.i||r.matchId!==d?.matchId||r.revision!==d?.revision||Date.now()>=r.deadline||[...r.players.values()].some(p=>!p.eliminated&&p.done)||r.revision!==0)return reply(ack,{error:'Stemmen kan alleen voordat iemand antwoordt'});const active=[...r.players.values()].filter(p=>!p.eliminated);r.votes.add(s.id);if(r.votes.size<=active.length/2){state(r);return reply(ack,{ok:true});}const used=new Set(r.questions.map(q=>q.q));const pool=packs[r.mode].filter(q=>!used.has(q.q)&&!q.q.includes(';')&&!q.q.includes('starting with'));const q=pool[Math.floor(Math.random()*pool.length)];if(!q)return reply(ack,{error:'Geen vervangende vraag'});r.questions[r.i]=q;r.revision++;r.votes.clear();clearTimeout(r.timer);r.deadline=Date.now()+timeFor(r);state(r);n.to(r.code).emit('question',{i:r.i,q:q.q,nl:q.nl,deadline:r.deadline,remainingMs:Math.max(0,r.deadline-Date.now()),revision:r.revision,matchId:r.matchId});r.timer=setTimeout(()=>next(r),timeFor(r));reply(ack,{ok:true});});
    s.on('start',()=>{
      const r=current(s);if(!r||r.host!==s.id||r.phase!=='lobby'||r.players.size<2)return;
      if(r.mode==='18+'&&![...r.players.values()].every(p=>p.adultConsent))return;
      if(r.format==='team'&&r.players.size%2)return;
      if(r.format==='elimination'&&r.players.size<3)return;
      let ix=0;for(const p of r.players.values()){p.team=ix++%2;p.eliminated=false;p.depth=0;p.answers=[];p.done=false;}
      const pool=packs[r.mode].filter(q=>!q.q.includes(';')&&!q.q.includes('starting with'));
      const questions=selectRounds(pool,Math.random,7);if(questions.length!==7){s.emit('room-error',{message:'Te weinig vragen in deze modus.'});return;}
      clearTimeout(r.timer);r.questions=questions;r.answerOrder=0;r.i=-1;r.matchId++;r.adminAllowed=allConsent(r);r.practiceMatch=r.adminAllowed;r.phase='playing';next(r);
    });
    s.on('answer',(d,ack)=>{
      if(typeof ack!=='function')return;
      const r=current(s),p=r?.players.get(s.id);
      if(!p||r.phase!=='playing'||p.done||Date.now()>=r.deadline)return ack({error:'Round closed'});
      if(d?.i!==r.i||d.matchId!==r.matchId||(d.revision??0)!==r.revision)return ack({error:'Round mismatch'});
      const q=r.questions[r.i];
      const typed=typeof d.answer==='string'?d.answer.trim().slice(0,200):'';
      let match=null, extraFailed=false;
      if(!d.skip){try{const result=validation.checkSync(q,typed,{core:matchAnswer,extra:findExtra});match=result.match;extraFailed=result.extraFailed;}catch(err){console.error('Krillion validation:',err);return ack({error:'Answer validation failed'});}}
      const adminAccepted=!d.skip&&!match?.score&&!!typed&&r.adminAllowed===true&&d.acceptAll===true&&validAdmin(d.adminToken);
      if(adminAccepted)match={answer:typed,score:10};
      const score=match?.score||0;
      if(!score&&!d.skip)return ack({error:extraFailed?'Extra answers unavailable':'Try another answer'});
      p.answers[r.i]={answer:d.skip?"":typed,accepted:match?.answer||"",score,...(r.format==='steal'?{order:++r.answerOrder}:{})};if(!deferred(r))p.depth+=score*10;p.done=true;ack(deferred(r)?{pendingUnique:true}:{score,depth:p.depth,adminAccepted:!!adminAccepted,answer:match?.answer,corrected:!!match&&match.answer!==d.answer});state(r);
      if([...r.players.values()].every(p=>p.done))next(r);
    });
    s.on('leave',()=>leave(s));s.on('disconnect',()=>leave(s));
  });
  return ()=>[...rooms.values()].map(r=>({code:r.code,game:'krillion',players:r.players.size,started:r.phase!=='lobby'}));
};
