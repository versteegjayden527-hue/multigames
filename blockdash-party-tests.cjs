'use strict';
// Optional real Socket.IO integration tests.
// Install socket.io + socket.io-client in the project (or set NODE_PATH to them).
const assert=require('node:assert/strict'),http=require('node:http'),{performance}=require('node:perf_hooks');
const {Server}=require('socket.io'),{io:connect}=require('socket.io-client');
const C=require('./blockdash-course.js');
const server=http.createServer(),io=new Server(server);require('./blockdash-party.cjs')(io);
const sleep=t=>new Promise(r=>setTimeout(r,t));
const wait=(s,event,predicate=()=>true)=>new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{s.off(event,handler);reject(Error('Timeout '+event));},4000);
  function handler(q){if(predicate(q)){clearTimeout(timer);s.off(event,handler);resolve(q);}}s.on(event,handler);
});
const emit=(s,event,q)=>new Promise((resolve,reject)=>s.timeout(3000).emit(event,q,(err,v)=>err?reject(err):resolve(v)));
const pose=(s,q)=>s.emit('bd:pose',{x:0,y:0,z:0,dir:0,ground:true,...q});
let count=0;function pass(s){console.log('PASS '+s);count++;}
(async()=>{
 let clients=[];
 try{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));const url='http://127.0.0.1:'+server.address().port;
 clients=[0,1,2].map(()=>connect(url,{transports:['websocket']}));
 await Promise.all(clients.map(s=>wait(s,'connect')));
 const [a,b,c]=clients;
 async function room(drill){
   for(const s of clients)s.emit('bd:leave');await sleep(30);
   const host=await emit(a,'bd:join',{code:'',build:C.build,drill,bots:0});
   assert(host.ok&&host.drill===drill);
   for(const s of [b,c]){
     const join=await emit(s,'bd:join',{code:host.code,build:C.build,drill:0,bots:12});
     assert(join.ok&&join.drill===drill&&join.code===host.code&&join.botCount===0);
   }
   return host;
 }
 const incompatible=await emit(a,'bd:join',{code:'',build:'bad',drill:27,bots:0});assert(!incompatible.ok);
 let r=await room(0);pass('three clients share host course; wrong build rejected');
 async function clock(s,origin=0){
   const sent=performance.now()+origin,res=await emit(s,'bd:clock',{code:r.code}),received=performance.now()+origin;
   const clock=C.roomClock();assert(res.clock!==false&&res.drill===r.drill&&res.code===r.code);
   clock.observe(res.elapsed,sent,received);return {clock,origin,res};
 }
 const clocks=await Promise.all([clock(a),clock(b,30000),clock(c,1500)]);
 let at=performance.now()+100;
 let elapsed=clocks.map(q=>q.clock.read(at+q.origin));
 assert(Math.max(...elapsed)-Math.min(...elapsed)<.035,elapsed);
 const grids=elapsed.map(t=>C.active(t,0));
 assert.deepEqual(grids[0].map(w=>w.id),grids[1].map(w=>w.id));
 assert(Math.abs(grids[0][0].z-grids[1][0].z)<.16);
 pass('independent round trip clock samples agree within 35 ms');
 // Break one tile near the first row and confirm late snapshot includes it.
 const row=C.active(clocks[0].clock.read(performance.now()),0)[0],idx=row.parts.findIndex(q=>q.cracked&&q.bottom===0);assert(idx>=0);
 pose(a,{x:row.parts[idx].x,z:row.z+.1,y:.3,ground:false,dive:true,diveAge:.1,prone:true});
 const broken=wait(b,'bd:broken');
 assert(await emit(a,'bd:break',{wave:row.id,part:idx}));assert.equal((await broken).part,idx);
 assert((await clock(c)).res.broken.includes(row.id+':'+idx));pass('server sends shared broken blocks in clock response');
 let q;
 r=await room(0);pose(a,{});pose(b,{z:1});pose(c,{x:6});await sleep(35);
 const caught=wait(c,'bd:grip');a.emit('bd:ability',{kind:'hug'});
 assert.equal((await caught).to,b.id);pass('hug closest player');
 const free=wait(b,'bd:grip');a.emit('bd:release');assert.equal((await free).to,null);pass('early release');
 r=await room(0);pose(a,{});pose(b,{z:1});pose(c,{x:6});await sleep(30);
 const banana=wait(b,'bd:impact');a.emit('bd:ability',{kind:'banana'});
 assert.equal((await banana).slip,1.04);pass('direct banana hit');
 r=await room(0);pose(a,{});pose(b,{z:8});pose(c,{x:6});await sleep(30);
 const threw=wait(b,'bd:peel');a.emit('bd:ability',{kind:'banana'});
 const peel=await threw;await sleep(800);
 const slipped=wait(c,'bd:impact');pose(c,{z:5.7});assert.equal((await slipped).knockdown,true);pass('peel stays after a miss and trips a late arrival');
 r=await room(0);pose(a,{});pose(b,{z:1});pose(c,{x:6});await sleep(30);
 a.emit('bd:ability',{kind:'slide',windup:true});await sleep(75);
 const tripped=wait(b,'bd:impact');a.emit('bd:ability',{kind:'slide',retry:true});
 assert.equal((await tripped).stun,C.slide.stun);pass('slide kick after windup');
 // Strong diving strike, verified against a real observed dive state.
 for(const superPunch of [false,true]){
   r=await room(0);
   pose(b,{x:3,z:0});pose(c,{x:8,z:12});pose(a,{x:0,z:0,y:.35,dir:Math.PI/2,ground:false,dive:true,prone:true,diveAge:.025});
   await sleep(50);
   pose(a,{x:.46,z:0,y:.4,dir:Math.PI/2,ground:false,dive:true,prone:true,diveAge:.075});
   await sleep(5);
   const hit=wait(b,'bd:impact');a.emit('bd:punch',{aim:Math.PI/2,divingPunch:true,superPunch,slidePunch:false,diveAge:.075});
   q=await hit;assert.equal(q.force,superPunch?C.superPunchForce:C.divePunchForce);assert(q.hardLaunch&&q.knockdown);pass((superPunch?'precision superpunch':'regular dive punch')+' accepted with high force');
 }
 // Same-frame dive transition is not lost to the 15 ms pose throttle.
 r=await room(0);pose(a,{dir:Math.PI/2});pose(b,{x:2,z:0});pose(c,{x:8,z:12});
 const rapid=wait(b,'bd:impact');
 pose(a,{dir:Math.PI/2,ground:false,dive:true,prone:true,diveAge:.01,y:.2});
 a.emit('bd:punch',{aim:Math.PI/2,divingPunch:true,diveAge:.01});
 q=await rapid;assert.equal(q.force,C.divePunchForce);pass('same-frame dive input survives pose throttling');
 // Punch first, dive during contact windup.
 r=await room(0);pose(a,{dir:Math.PI/2,ground:false,y:.4});pose(b,{x:2,z:0});pose(c,{x:8,z:12});
 await sleep(20);
 const late=wait(b,'bd:impact');a.emit('bd:punch',{aim:Math.PI/2,divingPunch:false});
 await sleep(30);pose(a,{dir:Math.PI/2,ground:false,dive:true,prone:true,diveAge:.01,y:.4});
 q=await late;assert.equal(q.force,C.divePunchForce);pass('punch windup correctly upgrades on subsequent actual dive');
 // A slide on landing still carries the preceding dive's power.
 r=await room(0);pose(a,{dir:Math.PI/2,ground:false,dive:true,prone:true,diveAge:.2,y:.1});pose(b,{x:2,z:0});pose(c,{x:8,z:12});
 await sleep(20);pose(a,{dir:Math.PI/2,ground:true,glide:true,prone:true});
 const glide=wait(b,'bd:impact');a.emit('bd:punch',{aim:Math.PI/2,divingPunch:true});
 q=await glide;assert.equal(q.force,C.divePunchForce);pass('observed dive landing glide retains full dive impact');
 // Power cannot be spoofed with a ground pose.
 r=await room(0);pose(a,{dir:Math.PI/2});pose(b,{x:2,z:0});pose(c,{x:8,z:12});await sleep(30);
 const normal=wait(b,'bd:impact');a.emit('bd:punch',{aim:Math.PI/2,divingPunch:true,superPunch:true,slidePunch:false,diveAge:.075});
 q=await normal;assert(q.force<10);pass('ground punch cannot claim dive bonus');
 await room(0);pose(a,{});pose(b,{z:1});await sleep(30);
 let illegal=false;b.once('bd:abilityFx',()=>illegal=true);
 for(const kind of ['slap','shutdown','shield','power','spin','boost','rewind','invis','ball'])a.emit('bd:ability',{kind});
 await sleep(100);assert(!illegal);pass('old emotes rejected');
 await room(0);
 const braking=wait(b,'bd:poses',rows=>rows.some(q=>q.id===a.id&&q.gestureKind===2&&q.gestureLeft>.6&&!q.dive&&!q.ground));
 pose(a,{ground:false,dive:true,prone:true,y:1,z:1});
 pose(a,{ground:false,gestureKind:2,gestureLeft:1.35,y:1,z:1});
 await braking;
 const stopped=wait(b,'bd:poses',rows=>rows.some(q=>q.id===a.id&&!q.gestureKind&&!q.gestureLeft));
 await sleep(50);pose(a,{ground:false,gestureKind:0,gestureLeft:0,y:.75,z:1});await stopped;
 pass('a second client sees the dive brake and midair cancel');
 await room(23);pose(a,{ground:false,spikeReady:true,hazard:.44,y:1});await sleep(90);
 const fx=wait(b,"bd:abilityFx",q=>q.id===a.id&&q.kind==="punch");a.emit("bd:rebound");await fx;
 await wait(b,"bd:poses",rows=>rows.some(p=>p.id===a.id&&!p.down));pass("spike launch clears stun on peer");
 console.log(count+' real multiplayer checks passed');
 }finally{
 for(const s of clients)s.disconnect();
 io.close();server.close();
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
