/* Shared answer validation: existing scores and restrictions are authoritative. */
(function(root){
'use strict';
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const valid=m=>m&&typeof m.answer==='string'&&typeof m.score==='number'&&Number.isFinite(m.score)&&m.score>0?m:null;
function known(q,typed,core){
  if(!q||!q.a||typeof q.a!=='object'||typeof typed!=='string'||!typed.trim())return null;
  if(q.exactOnly==='number'||q.exactOnly==='emoji')return valid(core(q.a,typed,q.cat,q.exactOnly,q.answerAliases));
  if(Object.hasOwn(q.a,typed))return valid({answer:typed,score:q.a[typed]});
  const key=norm(typed);if(!key)return null;
  for(const [answer,score] of Object.entries(q.a))if(norm(answer)===key)return valid({answer,score});
  if(q.answerAliases&&Object.hasOwn(q.answerAliases,key)){
    const alias=norm(q.answerAliases[key]);
    for(const [answer,score] of Object.entries(q.a))if(norm(answer)===alias)return valid({answer,score});
  }
  return null;
}
function coreMatch(q,typed,core){return valid(core(q.a,typed,q.cat,q.exactOnly,q.answerAliases));}
function unpack(q,value){
 if(typeof value!=='string'||value.length>160)return '';
 let s=value.trim();
 if(Object.hasOwn(q?.a||{},s))return s;
 s=s.replace(/^(?:mijn antwoord is|ik kies|ik denk aan|my answer is|i choose)\s+(.+)$/i,'$1');
 if(q?.cat==='Clash Royale')s=s.replace(/^(?:de kaart|the card)\s+/i,'');
 if(q?.cat==='Brawl Stars'&&/brawler/i.test(q.q))s=s.replace(/^(?:(?:de |the )?(?:knokker|brawler))\s+/i,'');
 return s;
}
function checkSync(q,typed,{core,extra}){
  typed=unpack(q,typed);
  const direct=known(q,typed,core);if(direct)return {match:direct,extraFailed:false};
  if(!q?.a||!typed?.trim())return {match:null,extraFailed:false};
  let extraFailed=false,match=null;
  if(q.extra!=null&&extra){try{match=valid(extra(q,typed))}catch(err){extraFailed=true;}}
  return {match:match||coreMatch(q,typed,core),extraFailed};
}
async function checkAsync(q,typed,{core,extra,timeoutMs=1800}){
  typed=unpack(q,typed);
  const direct=known(q,typed,core);if(direct)return {match:direct,extraFailed:false};
  if(!q?.a||!typed?.trim())return {match:null,extraFailed:false};
  let extraFailed=false,match=null,timer;
  if(q.extra!=null&&extra){try{match=valid(await Promise.race([Promise.resolve().then(()=>extra(q,typed)),new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Extra answers timed out')),timeoutMs);})]));}catch(err){extraFailed=true;}finally{clearTimeout(timer);}}
  return {match:match||coreMatch(q,typed,core),extraFailed};
}
const api={checkSync,checkAsync};if(typeof module==='object'&&module.exports)module.exports=api;else root.KrillionValidation=api;
})(typeof globalThis==='object'?globalThis:this);
