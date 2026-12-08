'use strict';
// Online walking combat: each accepted swing is relayed, whether it hits or misses.
const COOLDOWN=420, MAX_AGE=500, REACH=1.85;
function recordCarPose(room,pose,now=Date.now()){
 if(room.mode!=='car')return;
 (room.footPoses??=new Map()).set(pose.id,{...pose,at:now});
}
function forgetCarPose(room,id){room.footPoses?.delete(id);room.footPunches?.delete(id);room.carShots?.delete(id);}
function installCarPunch(io,rooms,socket,now=Date.now){
 socket.on('car-punch',d=>{
  const r=rooms.get(socket.data.sideCode),t=now();
  if(r?.mode!=='car'||!r.started||!r.members.has(socket.id)||!Number.isFinite(d?.yaw))return;
  const a=r.footPoses?.get(socket.id);if(!a||a.driving||t-a.at>MAX_AGE)return;
  const last=r.footPunches??=new Map();if(last.has(socket.id)&&t-last.get(socket.id)<COOLDOWN)return;
  last.set(socket.id,t);
  const yaw=Math.atan2(Math.sin(d.yaw),Math.cos(d.yaw));let targetId=null,best=REACH;
  for(const [id,b] of r.footPoses){
   if(id===socket.id||!r.members.has(id)||b.driving||t-b.at>MAX_AGE||Math.abs(a.y-b.y)>1.05)continue;
   const dx=b.x-a.x,dz=b.z-a.z,dist=Math.hypot(dx,dz);
   if(dist>best||dist<.001||(dx*Math.sin(yaw)+dz*Math.cos(yaw))/dist<.45)continue;
   best=dist;targetId=id;
  }
  io.to('side:'+r.code).emit('car-punch',{id:socket.id,yaw,targetId});
 });
}
module.exports={recordCarPose,forgetCarPose,installCarPunch};
