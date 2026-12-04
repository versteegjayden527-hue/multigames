const selectRounds = require('./krillion-select.js');
const matchAnswer = require('./krillion-autocorrect.js');
const packs = require('./krillion-load.cjs');
const {find: findExtra} = require('./krillion-extra.cjs');
module.exports = function(io, options = {}) {
  const n = io.of('/krillion'), rooms = new Map();
  const roundMs = options.roundMs ?? 25000, transitionMs = options.transitionMs ?? 8000, openingMs = options.openingMs ?? 100;
  const validMode = mode => typeof mode === 'string' && Object.hasOwn(packs, mode) && Array.isArray(packs[mode]);
  const reply = (ack, result) => { if(typeof ack === 'function') ack(result); };
  const current = s => rooms.get(s.data.code);
  const validAdmin = typeof options.validAdmin==='function'?options.validAdmin:()=>false;
  const allConsent = r => r.players.size>=2&&[...r.players.values()].every(p=>p.adminConsent===true);
  function state(r) {
    n.to(r.code).emit('state', {code:r.code,host:r.host,mode:r.mode,adultPending:r.mode==='18+'&&![...r.players.values()].every(p=>p.adultConsent),phase:r.phase,adminAllowed:r.phase==='lobby'?allConsent(r):r.adminAllowed===true,practiceMatch:r.practiceMatch===true, ...(r.phase==='finished' ? {review:r.questions.map(q=>({q:q.q,nl:q.nl,top:Object.keys(q.a).find(key=>q.a[key]===100)}))} : {}),...(r.phase==='transition'&&r.i>=0?{roundResult:{i:r.i,q:r.questions[r.i].q,nl:r.questions[r.i].nl,players:[...r.players.values()].map(p=>({name:p.name,depth:p.depth,answer:p.answers[r.i]}))}}:{}),matchId:r.matchId,players:[...r.players.values()].map(({id,name,depth,done,adminConsent,adultConsent,answers})=>({id,name,depth,done,adultConsent:adultConsent===true,adminConsent:adminConsent===true,...(r.phase==='finished'?{answers}:{})}))});
  }
  function leave(s) {
    const r = current(s); if(!r)return;
    s.leave(r.code); delete s.data.code; r.players.delete(s.id);
    if(!r.players.size){clearTimeout(r.timer);rooms.delete(r.code);return;}
    if(r.host===s.id)r.host=r.players.keys().next().value;
    state(r);
    if(r.phase==='playing'&&[...r.players.values()].every(p=>p.done))next(r);
  }
  function next(r) {
    if(r.phase!=='playing')return;
    clearTimeout(r.timer);
    const matchId=r.matchId;
    for(const p of r.players.values()){if(r.i>=0&&!p.answers[r.i])p.answers[r.i]={answer:"",accepted:"",score:0};p.done=true;}
    r.phase='transition';state(r);
    r.timer=setTimeout(()=>{
      if(rooms.get(r.code)!==r||r.matchId!==matchId||r.phase!=='transition')return;
      if(++r.i===7){r.phase='finished';state(r);return;}
      r.phase='playing';for(const p of r.players.values())p.done=false;
      r.deadline=Date.now()+roundMs;state(r);
      n.to(r.code).emit('question',{i:r.i,q:r.questions[r.i].q,nl:r.questions[r.i].nl,deadline:r.deadline,matchId:r.matchId});
      r.timer=setTimeout(()=>next(r),roundMs);
    },r.i<0?openingMs:transitionMs);
  }
  function join(s,r,name,adultConsent=false){s.data.code=r.code;s.join(r.code);r.players.set(s.id,{id:s.id,name:String(name).trim().slice(0,20),depth:0,done:false,adultConsent:adultConsent===true,adminConsent:false,answers:[]});}
  n.on('connection',s=>{
    s.on('create',(d,ack)=>{
      if(typeof d?.name!=='string'||!d.name.trim())return reply(ack,{error:'Vul eerst je naam in'});
      if(!validMode(d?.mode))return reply(ack,{error:'Invalid mode'});
      if(d.mode==='18+')return reply(ack,{error:'18+ confirmation required'});
      leave(s);let code;do{code=require('crypto').randomBytes(3).toString('hex').toUpperCase()}while(rooms.has(code));
      const r={code,mode:d.mode,host:s.id,phase:'lobby',players:new Map(),i:-1,matchId:0};rooms.set(code,r);join(s,r,d.name,false);reply(ack,{ok:true});state(r);
    });
    s.on('join',(d,ack)=>{
      if(typeof d?.name!=='string'||!d.name.trim())return reply(ack,{error:'Vul eerst je naam in'});
      const r=rooms.get(String(d?.code||'').toUpperCase().trim());
      if(!r||r.phase!=='lobby'||(r.players.size>=8&&s.data.code!==r.code))return reply(ack,{error:'Room unavailable'});
      if(s.data.code!==r.code){leave(s);join(s,r,d.name,false);}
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
      for(const p of r.players.values()){p.depth=0;p.done=false;p.answers=[];}
      state(r);
    });
    s.on('start',()=>{
      const r=current(s);if(!r||r.host!==s.id||r.phase!=='lobby'||r.players.size<2)return;
      if(r.mode==='18+'&&![...r.players.values()].every(p=>p.adultConsent))return;
      const pool=packs[r.mode].filter(q=>!q.q.includes(';')&&!q.q.includes('starting with'));
      const questions=selectRounds(pool,Math.random,7);if(questions.length!==7)return;
      clearTimeout(r.timer);r.questions=questions;r.i=-1;r.matchId++;r.adminAllowed=allConsent(r);r.practiceMatch=r.adminAllowed;r.phase='playing';next(r);
    });
    s.on('answer',(d,ack)=>{
      if(typeof ack!=='function')return;
      const r=current(s),p=r?.players.get(s.id);
      if(!p||r.phase!=='playing'||p.done||d?.i!==r.i||d.matchId!==r.matchId||Date.now()>=r.deadline)return ack({error:'Round closed'});
      const q=r.questions[r.i];
      const typed=typeof d.answer==='string'?d.answer.trim().slice(0,200):'';
      let match=d.skip?null:(findExtra(q,typed)||matchAnswer(q.a,typed,q.cat,q.exactOnly,q.answerAliases));
      const adminAccepted=!d.skip&&!match?.score&&!!typed&&r.adminAllowed===true&&d.acceptAll===true&&validAdmin(d.adminToken);
      if(adminAccepted)match={answer:typed,score:10};
      const score=match?.score||0;
      if(!score&&!d.skip)return ack({error:'Try another answer'});
      p.answers[r.i]={answer:d.skip?"":typed,accepted:match?.answer||"",score};p.depth+=score*10;p.done=true;ack({score,depth:p.depth,adminAccepted:!!adminAccepted,answer:match?.answer,corrected:!!match&&match.answer!==d.answer});state(r);
      if([...r.players.values()].every(p=>p.done))next(r);
    });
    s.on('leave',()=>leave(s));s.on('disconnect',()=>leave(s));
  });
};
