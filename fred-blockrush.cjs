'use strict';
const {randomInt,randomBytes}=require('node:crypto');
const C=require('./blockrush-core.js');
module.exports=function installBlockRush(io){
 const rooms=new Map(),ns=io.of('/blockrush'),limit=8;
 const colors=[0xff8a50,0x55dec6,0xb38bff,0xffff79,0x71a4ff,0xff75a8,0x65e97c,0x69d7f0];
 const safeName=n=>String(typeof n==='string'?n:'').replace(/[<>\u0000-\u001f]/g,'').trim().slice(0,18)||'Speler';
 const reply=(a,x)=>{if(typeof a==='function')a(x);};
 const state=r=>({code:r.code,host:r.host,phase:r.phase,visibility:r.visibility,players:[...r.members].map(([id,m])=>({id,name:m.name,color:m.color})),capacity:limit,startAt:r.startAt||0});
 const push=r=>ns.to(r.code).emit('lobby',state(r));
 const get=s=>rooms.get(s.data.blockRoom);
 function leave(s){
  const r=get(s);delete s.data.blockRoom;if(!r)return;
  r.members.delete(s.id);s.leave(r.code);
  if(!r.members.size){rooms.delete(r.code);return;}
  if(r.host===s.id)r.host=r.members.keys().next().value;
  const p=r.game?.players.find(p=>p.id===s.id);if(p)p.alive=false;
  push(r);
 }
 function join(s,r,n,a){
  if(!r||r.phase!=='lobby'||r.members.size>=limit)return reply(a,{ok:false,error:'Kamer bestaat niet, is begonnen of is vol.'});
  if(get(s)===r)return reply(a,{ok:true,...state(r)});
  leave(s);s.join(r.code);s.data.blockRoom=r.code;
  const colorsUsed=new Set([...r.members.values()].map(m=>m.color));
  r.members.set(s.id,{name:safeName(n),color:colors.find(c=>!colorsUsed.has(c)),input:{x:0,z:0},at:0,previous:0});
  reply(a,{ok:true,...state(r)});push(r);
 }
 ns.on('connection',s=>{
  let last=0;
  const authorized=a=>{const n=Date.now();if(n-last<220){reply(a,{ok:false,error:'Probeer het over een moment opnieuw.'});return false;}last=n;return true;};
  s.on('create',(data,a)=>{
   if(!authorized(a))return;
   if(rooms.size>=200)return reply(a,{ok:false,error:'Alle kamers zijn bezet.'});
   let code;do{code=randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));
   const r={code,host:s.id,phase:'lobby',visibility:data?.visibility==='public'?'public':'private',members:new Map(),game:null};
   rooms.set(code,r);join(s,r,data?.name,a);
  });
  s.on('join',(data,a)=>{if(authorized(a))join(s,rooms.get(String(typeof data?.code==='string'?data.code:'').trim().toUpperCase().slice(0,6)),data?.name,a);});
  s.on('list',(_data,a)=>{
   reply(a,{ok:true,rooms:[...rooms.values()].filter(r=>r.phase==='lobby'&&r.visibility==='public'&&r.members.size<limit).slice(0,35).map(r=>({code:r.code,count:r.members.size,host:r.members.get(r.host)?.name}))});
  });
  s.on('start',(_data,a)=>{
   const r=get(s);if(!r||r.host!==s.id||r.phase!=='lobby'||r.members.size<2)return reply(a,{ok:false,error:'De host kan starten vanaf twee spelers.'});
   r.game=C.create(randomInt(1,0x7ffffffe),[...r.members].map(([id,m])=>({id,name:m.name,color:m.color})));
   for(const m of r.members.values()){m.input={x:0,z:0};m.at=0;}
   r.phase='countdown';r.startAt=Date.now()+3200;r.ticks=0;
   reply(a,{ok:true});push(r);ns.to(r.code).emit('world',r.game);
  });
  s.on('input',d=>{
   const r=get(s),m=r?.members.get(s.id),n=Date.now();
   if(!m||r.phase!=='playing'||n-m.at<13||!d||!Number.isFinite(d.x)||!Number.isFinite(d.z))return;
   m.at=n;m.input.x=Math.max(-1,Math.min(1,d.x));m.input.z=Math.max(-1,Math.min(1,d.z));
   m.input.jump=m.input.jump||d.jump===true;m.input.dive=m.input.dive||d.dive===true;
  });
  s.on('rematch',(_d,a)=>{
   const r=get(s);if(!r||r.host!==s.id||r.phase!=='ended')return reply(a,{ok:false,error:'Alleen de host kan terug naar de lobby.'});
   r.phase='lobby';r.game=null;r.startAt=0;reply(a,{ok:true});push(r);
  });
  s.on('leave',(_d,a)=>{leave(s);reply(a,{ok:true});});
  s.on('disconnect',()=>leave(s));
 });
 const timer=setInterval(()=>{
  const now=Date.now();
  for(const r of rooms.values()){
   if(r.phase==='countdown'&&now>=r.startAt){r.phase='playing';push(r);}
   if(r.phase!=='playing')continue;
   const inputs=Object.create(null);
   for(const [id,m] of r.members){inputs[id]=now-m.at<400?{...m.input}:{x:0,z:0};m.input.jump=false;m.input.dive=false;}
   C.step(r.game,inputs);
   if(r.game.phase==='ended'){r.phase='ended';ns.to(r.code).emit('world',r.game);push(r);}
   else if(++r.ticks%3===0)ns.to(r.code).volatile.emit('world',r.game);
  }
 },1000/60);timer.unref?.();
 return {close:()=>clearInterval(timer),rooms};
};
