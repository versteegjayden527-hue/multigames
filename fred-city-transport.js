/* Solo vehicle activities: deterministic, bounded, no network or asset dependencies. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredCityTransport=v;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
'use strict';
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,k)=>a+(b-a)*k;
const types={motor:{name:'Motor',mode:'land',max:27,acc:15,turn:2.1,r:1.18,clear:.66},scooter:{name:'Scooter',mode:'land',max:15,acc:9,turn:2.6,r:1.18,clear:.59},boat:{name:'Speedboot',mode:'water',max:20,acc:8,turn:1.55,r:2.40,clear:.02},jetski:{name:'Jetski',mode:'water',max:23,acc:12,turn:2.2,r:1.30,clear:.02},heli:{name:'Helikopter',mode:'heli',max:24,acc:12,turn:1.5,r:3.1,clear:1.15},plane:{name:'Sportvliegtuig',mode:'plane',max:37,acc:9,turn:.85,r:2.65,clear:.83}};
function state(kind,x,z,y,yaw=0){if(!Object.hasOwn(types,kind)||![x,y,z,yaw].every(Number.isFinite))return null;return {kind,x,y,z,yaw,v:0,vy:0,steer:0,roll:0,pitch:0,wheel:0,hit:false,ground:true};}
function step(s,input,dt,env){
 const t=types[s.kind];if(!t||!Number.isFinite(s.x+s.y+s.z+s.yaw+s.v+s.vy))return false;
 dt=clamp(Number.isFinite(dt)?dt:0,0,.1);if(dt===0)return true;const n=Math.max(1,Math.ceil(dt/.0125)),h=dt/n;
 const axis=k=>clamp(Number.isFinite(input[k])?input[k]:0,-1,1);
 const throttle=axis('throttle'),steer=axis('steer'),lift=axis('lift');s.hit=false;
 for(let i=0;i<n;i++){
  const old={x:s.x,y:s.y,z:s.z},wasGround=s.ground;const floor=env.floor(s.x,s.z)+t.clear;
  s.steer=mix(s.steer,steer,1-Math.exp(-h*9));
  const target=input.brake?0:throttle>=0?throttle*t.max:throttle*(t.mode==='plane'?5:t.max*.30);
  const desired=t.mode==='plane'&&!s.ground&&throttle>=0&&!input.brake?Math.max(14,target):target;
  const delta=clamp(desired-s.v,-t.acc*h*(input.brake?2.4:1.2),t.acc*h);s.v+=delta;
  if(!throttle&&!input.brake&&t.mode!=='plane')s.v*=Math.exp(-h*.6);
  const turnFactor=t.mode==='heli'?1:Math.min(1,Math.abs(s.v)/3)*Math.sign(s.v);
  s.yaw+=s.steer*t.turn*turnFactor*h;
  let nx=s.x+Math.sin(s.yaw)*s.v*h,nz=s.z+Math.cos(s.yaw)*s.v*h,ny=s.y;
  if(t.mode==='land'){ny=env.floor(nx,nz)+t.clear;s.ground=true;s.vy=0;if(Math.abs(ny-old.y)>h*10+.08){s.v=0;s.hit=true;continue;}}
  if(t.mode==='water'){ny=t.clear;s.ground=true;s.vy=0;}
  if(t.mode==='heli'){const vy=lift*11;s.vy=mix(s.vy,vy,1-Math.exp(-h*5));const gnext=env.floor(nx,nz)+t.clear;ny=Math.min(78,s.y+s.vy*h);if(gnext>s.y+.24&&ny<gnext){s.v=0;s.vy=0;s.hit=true;continue;}ny=Math.max(gnext,ny);s.ground=ny<=env.floor(nx,nz)+t.clear+.025;if(s.ground&&s.vy<0)s.vy=0;}
  if(t.mode==='plane'){
   const takeoff=s.v>18&&lift>.1;
   const airborne=!s.ground||takeoff;
   const vy=airborne?(s.v<14?-4:lift*8-.25):0;
   s.vy=mix(s.vy,vy,1-Math.exp(-h*4));
   const ground=env.floor(nx,nz)+t.clear;
   ny=airborne?Math.min(78,s.y+s.vy*h):ground;
   if(ny<=ground){if(!s.ground&&s.v>21){s.v*=.7;s.hit=true;}ny=ground;s.vy=0;s.ground=true;}else s.ground=false;
  }
  if(Math.abs(nx)>331-t.r||Math.abs(nz)>331-t.r||!env.allowed(t,{x:nx,y:ny,z:nz,yaw:s.yaw},old)){s.v=0;s.vy=0;s.ground=wasGround;s.hit=true;continue;}
  s.x=nx;s.y=ny;s.z=nz;s.wheel=(s.wheel+s.v*h/.32)%(Math.PI*2);
  s.roll=mix(s.roll,-s.steer*Math.min(1,Math.abs(s.v)/8)*(t.mode==='land'?.43:t.mode==='water'?.15:.25),1-Math.exp(-h*7));
  s.pitch=mix(s.pitch,t.mode==='land'&&input.wheelie&&s.v>4?-.24:t.mode==='plane'||t.mode==='heli'?-s.vy*.025:0,1-Math.exp(-h*6));
 }
 return [s.x,s.y,s.z,s.yaw,s.v,s.vy,s.roll,s.pitch].every(Number.isFinite);
}
function recovery(t){t=clamp(t,0,1);const smooth=x=>x*x*(3-2*x);return {roll:t<.38?1.35:1.35*(1-smooth((t-.38)/.62)),knees:Math.sin(Math.PI*t)*1.12,arms:Math.sin(Math.PI*t)*.65};}
// Vertical first, then forward, with the feet above the ledge. No teleport through walls.
function vaultPoint(from,to,t){const smooth=x=>x*x*(3-2*x);t=clamp(t,0,1);const high=Math.max(from.y,to.y)+.20;return {x:mix(from.x,to.x,smooth(clamp((t-.35)/.48,0,1))),z:mix(from.z,to.z,smooth(clamp((t-.35)/.48,0,1))),y:t<.35?mix(from.y,high,smooth(t/.35)):t<.83?high:mix(high,to.y,smooth((t-.83)/.17))};}
function vaultPlan(from,heading,env){const dx=Math.sin(heading),dz=Math.cos(heading);if(![from.x,from.y,from.z,heading].every(Number.isFinite))return null;
 for(let d=.55;d<=1.85;d+=.10){const x=from.x+dx*d,z=from.z+dz*d,top=env.top(x,z,from.y);
  if(!Number.isFinite(top)||top-from.y<.35||top-from.y>1.65)continue;
  const to={x,z,y:top};if(!env.clear(to)||!env.support(to))continue;let ok=true;
  for(let i=0;i<=40;i++)if(!env.clear(vaultPoint(from,to,i/40))){ok=false;break;}
  if(ok)return to;
 }return null;
}
return {types,state,step,recovery,vaultPoint,vaultPlan};
});
