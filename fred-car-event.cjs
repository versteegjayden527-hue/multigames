'use strict';
// Optional cooperative in-game objective; no change to ordinary Madness missions.
module.exports=function(io,rooms,socket,{now=Date.now,later=setTimeout}={}){
 const room=()=>{const r=rooms.get(socket.data.sideCode);return r?.started&&r.mode==='car'&&r.members.has(socket.id)?r:null;};
 const sites=[[40,0],[0,40]],base=[40,40];
 const state=r=>({endAt:r.heist.endAt,sites,base,players:[...r.members].map(([id,name])=>({id,name,role:r.heist.roles.get(id)||'robber',loot:r.heist.loot.get(id)===true,score:r.heist.score.get(id)||0})),teamScore:r.heist.teamScore,policeScore:r.heist.policeScore});
 const emit=r=>io.to('side:'+r.code).emit('car-heist',state(r));
 socket.on('car-heist-role',d=>{const r=room();if(!r||!['police','robber'].includes(d?.role)||r.heist?.endAt>now())return;if(!r.heist)r.heist={endAt:0,roles:new Map(),loot:new Map(),score:new Map(),teamScore:0,policeScore:0};r.heist.roles.set(socket.id,d.role);emit(r);});
 socket.on('car-heist-start',()=>{const r=room();if(!r||r.host!==socket.id||r.members.size<2||r.heist?.endAt>now())return;const roles=r.heist?.roles||new Map();if([...r.members.keys()].every(id=>roles.get(id)==='police'))return socket.emit('side-error','Minstens één overvaller nodig.');const h=r.heist={endAt:now()+90000,roles,loot:new Map(),score:new Map(),poses:new Map(),last:new Map(),teamScore:0,policeScore:0};emit(r);later(()=>{if(rooms.get(r.code)===r&&r.heist===h)emit(r);},90000);});
 socket.on('car-heist-sync',()=>{const r=room();if(r?.heist)socket.emit('car-heist',state(r));});
 socket.on('side-state',d=>{const r=room(),h=r?.heist,t=now();if(!h||h.endAt<=t||!d||d.driving!==true||![d.x,d.y,d.z].every(Number.isFinite)||Math.abs(d.y)>4||Math.abs(d.x)>335||Math.abs(d.z)>335)return;const id=socket.id,prev=h.poses.get(id);if(prev&&t-prev.t<70)return;const pose={x:d.x,z:d.z,t};h.poses.set(id,pose);if(prev&&t-prev.t<2000&&Math.hypot(pose.x-prev.x,pose.z-prev.z)>Math.max(7,(t-prev.t)*.12))return;const near=(x,z)=>Math.hypot(pose.x-x,pose.z-z)<6;const score=(id,n)=>h.score.set(id,(h.score.get(id)||0)+n);if(t-(h.last.get(id)||0)<1000)return;
 if(h.roles.get(id)==='police'){for(const [other,p] of h.poses){if(!r.members.has(other)||h.roles.get(other)==='police'||!h.loot.get(other)||t-p.t>500||Math.hypot(p.x-pose.x,p.z-pose.z)>4)continue;h.loot.set(other,false);h.last.set(other,t);h.last.set(id,t);score(id,1);h.policeScore++;emit(r);break;}}
 else if(h.loot.get(id)&&near(...base)){h.loot.set(id,false);h.last.set(id,t);score(id,1);h.teamScore++;emit(r);}else if(!h.loot.get(id)&&sites.some(s=>near(...s))){h.loot.set(id,true);h.last.set(id,t);emit(r);}
 });
};
