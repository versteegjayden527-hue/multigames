'use strict';
const {weapons,targetFor}=require('./fred-car-weapons.js');
const solids=require('./fred-car-city-solids.json');
const mega=require('./fred-car-megaworld.js');
// Spatial index: check only cells touched by the ray's bounding rectangle.
const cellSize=40,cells=new Map();for(const b of solids){for(let x=Math.floor((b.x-b.w/2)/cellSize);x<=Math.floor((b.x+b.w/2)/cellSize);x++)for(let z=Math.floor((b.z-b.d/2)/cellSize);z<=Math.floor((b.z+b.d/2)/cellSize);z++){const k=x+','+z;if(!cells.has(k))cells.set(k,[]);cells.get(k).push(b);}}
function nearbyRay(a,dx,dz,max){const endX=a.x+dx*max,endZ=a.z+dz*max,result=new Set();for(let x=Math.floor(Math.min(a.x,endX)/cellSize);x<=Math.floor(Math.max(a.x,endX)/cellSize);x++)for(let z=Math.floor(Math.min(a.z,endZ)/cellSize);z<=Math.floor(Math.max(a.z,endZ)/cellSize);z++)for(const b of cells.get(x+','+z)||[])result.add(b);for(const b of mega.nearby((a.x+endX)/2,(a.z+endZ)/2,Math.max(Math.abs(endX-a.x),Math.abs(endZ-a.z))/2+.05))result.add(b);return result;}

function trace(a,yaw,max){const dx=Math.sin(yaw),dz=Math.cos(yaw),y=a.y+1.15;let best=max;
 for(const b of nearbyRay(a,dx,dz,max)){if(y<=b.bottom||y>=b.h)continue;let lo=0,hi=best;for(const [v,o,half,c] of [[dx,a.x,b.w/2,b.x],[dz,a.z,b.d/2,b.z]]){if(Math.abs(v)<1e-8){if(Math.abs(o-c)>=half){lo=Infinity;break;}}else{const t1=(c-half-o)/v,t2=(c+half-o)/v;lo=Math.max(lo,Math.min(t1,t2));hi=Math.min(hi,Math.max(t1,t2));}}if(lo<=hi&&hi>=0)best=Math.min(best,Math.max(0,lo));}return best;}

module.exports=function(io,rooms,socket,now=Date.now){socket.on('car-shot',d=>{
 const r=rooms.get(socket.data.sideCode),t=now(),a=r?.footPoses?.get(socket.id),w=d?.weapon;
 if(r?.mode!=='car'||!r.started||!r.members.has(socket.id)||!a||a.driving||t-a.at>500||typeof w!=='string'||!Object.hasOwn(weapons,w)||!Number.isFinite(d.yaw))return;
 const last=r.carShots??=new Map();if(t-(last.get(socket.id)??-Infinity)<Math.max(180,weapons[w].delay))return;last.set(socket.id,t);
 const yaw=Math.atan2(Math.sin(d.yaw),Math.cos(d.yaw)),target=targetFor(a,[...r.footPoses.values()].filter(p=>r.members.has(p.id)),w,yaw,t);
 const max=weapons[w].range,wall=trace(a,yaw,max),dist=target?Math.hypot(target.x-a.x,target.z-a.z):Infinity,hit=dist<=wall+.01,range=hit?dist:wall;
 io.to('side:'+r.code).emit('car-shot',{id:socket.id,weapon:w,yaw,x:a.x,y:a.y,z:a.z,range,targetId:hit?target.id:null,damage:weapons[w].damage});
 });}

module.exports.trace=trace;
