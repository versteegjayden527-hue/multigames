'use strict';
// Run with node blockdash-tests.cjs. Tests the game movement functions without WebGL.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const path=require('node:path');
const C=require('./blockdash-course.js'),src=fs.readFileSync(path.join(__dirname,'blockdash.js'),'utf8'),html=fs.readFileSync(path.join(__dirname,'blockdash.html'),'utf8');
const range=(start,end)=>{
  let i=src.indexOf(start),j=src.indexOf(end,i+start.length);
  assert(i>=0&&j>i,'Missing test section '+start);
  return src.slice(i,j);
};
const context=vm.createContext({Course:C,console});
vm.runInContext(`
${range('  const {scale:AVATAR_SIZE','  p.body.scale.setScalar').split('\n')[0]}
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const p={}; let walls=[],bots=[],party=null,partyHost=false,peers=new Map(),coach={};
const puff=()=>{},diveDust=()=>{},pulse=()=>{},trainingEdge=()=>false;
const ABILITIES={}; const reportEdge=()=>{};
const breakBlock=(w,b)=>{b.broken=true;};
const noop=()=>{};function obj(){return {position:{set:noop},rotation:{set:noop},scale:{setScalar:noop},visible:true}}
function create(x=0,z=5){let a={g:obj(),body:obj(),head:obj(),arms:[obj(),obj()],legs:[obj(),obj()],glove:obj(),bubble:obj(),ballMesh:obj(),icon:obj()};resetActor(a,x,z);return a}
function events(t,drill){const old=new Map(walls.map(w=>[w.id,w]));walls=Course.active(t,drill).map(e=>{let w=old.get(e.id);if(w){w.prevZ=w.group.position.z;w.prevY=w.group.position.y;w.group.position.z=e.z;w.group.position.y=e.y;return w;}return {id:e.id,course:e.course,prevZ:e.z,prevY:e.y,group:{position:{z:e.z,y:e.y}},blocks:e.parts.map(b=>({...b,broken:false}))};});}
function wall(z,y=0,depth=.525,x=0){walls=[{id:0,prevZ:z,prevY:y,group:{position:{z,y}},blocks:[{half:.738,x,bottom:0,h:1.28,depth},{half:.738,x,bottom:1.28,h:2.56,depth}]}];return walls[0]}
function advance(a,x,z,dt,moveWall=false){const steps=Course.physicsSteps(dt,a.vx,a.vz),h=dt/steps; if(moveWall)for(const w of walls){w.prevZ=w.group.position.z;w.prevY=w.group.position.y;w.group.position.z+=Course.speed*dt;}
for(let k=0;k<steps;k++)stepActor(a,x,z,h,(k+1)/steps,dt);}
function clean(){walls=[];p.g={visible:false};}
`+range('  function tauntBlocked(', '  function tauntVisible(')+range('  function resetActor(', '  function normalizeCount(')+range('  const MOVE_SPEED =', '  let cameraYaw =')+range('  function cancelEmotes(', '  const fragments =')+range('  const PLAYER_HEAD_RADIUS', '  function move(')+range('  function exposed(', '  function newWall(')+`
globalThis.api={flipGesture,rebound,playerContact,create,events,wall,advance,clean,jumpActor,returnLine,tryEdgeDive,outside,inReach,hopSurface,underWindow,canQueueUnder,stepActor,knock,cancelEmotes,spikeContact,barContact,getWalls:()=>walls};
`,context);
const H=context.api;

let checks=0;function check(name,fn){fn();checks++;console.log('PASS '+name)}
check('builds browser/server/html match',()=>{
  assert(src.includes("const CLIENT_BUILD = '"+C.build+"'"));
  for(const name of ['blockdash.js','blockdash-course.js'])assert(html.includes(name+'?v='+C.build));
});
check('31 video drills, all selectable and in rotation',()=>{
  assert.equal(C.standard,31);assert(src.includes("28,Course.standard"));
  const seen=new Set();for(let t=0;t<400;t+=.25)for(const w of C.active(t))seen.add(w.course);
  assert.equal(seen.size,C.standard);
});
check('all drill schedules stable, positive and valid geometry',()=>{
  for(let drill=0;drill<C.standard;drill++){
    for(let t=0;t<25;t+=.125){
      const a=C.active(t,drill);assert.deepEqual(a,C.active(t,drill));assert.equal(new Set(a.map(w=>w.id)).size,a.length);
      for(const row of a){assert(row.color>=0&&row.color<10);assert(row.z>=-15);assert(row.parts.every(q=>q.h>q.bottom&&q.depth>0&&q.half>0));}
    }
  }
});
check('open gates leave a feasible no-ability route',()=>{
  for(const i of [1,2,4,5,10,11,13,15,27]){
    const r=C.courses[i],rows=[r,...(r.follow||[])];let safe=rows[0].line.split('').flatMap((s,i)=>s==='.'?[i]:[]);
    for(let j=1;j<rows.length;j++){
      const dt=rows[j].at-(rows[j-1].at||0),reachable=6.7*Math.max(0,dt-.55);
      safe=rows[j].line.split('').flatMap((s,i)=>s==='.'&&safe.some(k=>Math.abs(k-i)*1.5<=reachable)?[i]:[]);
      assert(safe.length,'No feasible gap on '+r.name+' row '+j);
    }
    assert(safe.length);
  }
});
check('punch reach, angle and precision unchanged',()=>{
  const a={x:0,y:0,z:0,dir:0};assert(C.contact(a,{x:0,y:1.5,z:3.2}));assert(!C.contact(a,{x:0,y:1.6,z:3.2}));assert(!C.contact(a,{x:0,y:0,z:3.23}));assert(!C.contact(a,{x:1.2,y:0,z:1},'punch',true));assert(C.superWindow(.10,8));assert(!C.superWindow(.24,8));
});
check('under-wall dive timing rejects early/late and low-charge',()=>{
  H.clean();H.wall(13.45);let a=H.create(0,14.25);
  Object.assign(a,{ground:false,facePush:.064,inputZ:-1,vy:-5,y:-.45});
  assert(!H.canQueueUnder(a));a.y=-.83;assert(H.canQueueUnder(a));
  a.y=-1.12;assert(!H.canQueueUnder(a));a.y=-.83;a.inputZ=-.7;assert(!H.canQueueUnder(a));
  a.inputZ=-1;a.diveRest=1.7;H.tryEdgeDive(a);assert(!a.usedDive);
});
check('walking off rear and pressing outward cannot return',()=>{
  H.clean();let a=H.create(0,13.7);Object.assign(a,{ground:false,y:-.2,inputZ:1,vy:-3});H.jumpActor(a);assert(!a.usedDive);
});
check('late or overlong fall rejected',()=>{
  H.clean();let a=H.create(0,15.2);Object.assign(a,{ground:false,y:-1.6,inputZ:-1,vy:-5});H.jumpActor(a);assert(!a.usedDive);
});
check('wallhop timing needs valid physical surface and apex',()=>{
  H.clean();H.wall(5);
  const a=H.create(0,5.81);Object.assign(a,{ground:false,jumpBase:0,y:1.82,inputZ:-1,vy:0,hopContact:.025});
  H.jumpActor(a);assert(a.wallHopped);assert.equal(a.vy,C.clutch.wallHopUp);H.jumpActor(a);assert(a.usedDive,'a distinct dive can follow wallhop');
  const b=H.create(0,5.81);Object.assign(b,{ground:false,jumpBase:0,y:1.82,inputZ:-1,vy:1.1,hopContact:.025});H.jumpActor(b);assert(!b.wallHopped);
});
for(const fps of [30,60,120]){
  check('free-edge timed dive succeeds at '+fps+' fps',()=>{
    H.clean();const a=H.create(0,13.8);Object.assign(a,{ground:false,y:-.4,vy:-3,inputZ:-1});
    H.jumpActor(a);assert(a.clutch&&a.usedDive);
    for(let i=0;i<fps;i++)H.advance(a,0,-1,1/fps);
    assert(!a.fall&&H.outside(a)===0&&a.ground,JSON.stringify({x:a.x,y:a.y,z:a.z,fall:a.fall,ground:a.ground}));
  });
  check('rear jump-turn-dive succeeds at '+fps+' fps',()=>{
    H.clean();const a=H.create(0,13.9);Object.assign(a,{ground:false,jumpBase:0,y:.85,vy:-.8,inputZ:-1});
    H.jumpActor(a);assert(a.usedDive);
    for(let i=0;i<fps;i++)H.advance(a,0,-1,1/fps);
    assert(!a.fall&&a.ground&&H.outside(a)===0);
  });
}
function routeFor(r){
  const rows=[r,...(r.follow||[])];let paths=rows[0].line.split('').flatMap((s,i)=>s==='.'?[[i]]:[]);
  for(let j=1;j<rows.length;j++){
    const dt=rows[j].at-(rows[j-1].at||0),reachable=6.7*Math.max(0,dt-.55);
    paths=rows[j].line.split('').flatMap((s,i)=>s==='.'?paths.filter(p=>Math.abs(p.at(-1)-i)*1.5<=reachable).map(p=>[...p,i]):[]);
  }
  return paths.sort((a,b)=>a.reduce((s,n,i)=>s+(i?Math.abs(n-a[i-1]):Math.abs(n-5.5)*.1),0)-b.reduce((s,n,i)=>s+(i?Math.abs(n-b[i-1]):Math.abs(n-5.5)*.1),0))[0];
}
function routeTrial(drill,fps){
  H.clean();const r=C.courses[drill],rows=[r,...(r.follow||[])],route=routeFor(r);
  const a=H.create(C.laneCenter(route[0]),5);
  let current=0;const end=(rows.at(-1).at||0)+(5+15)/C.speed+.55;
  for(let k=1;k<=Math.ceil(end*fps);k++){
    const t=k/fps;H.events(t,drill);
    if(current<rows.length-1 && t>(rows[current].at||0)+(5+15+1.12)/C.speed)current++;
    const target=C.laneCenter(route[current]);
    H.advance(a, Math.max(-1,Math.min(1,(target-a.x)*7)),0,1/fps);
    if(a.down||a.fall||a.y<-.01||Math.abs(a.z-5)>.15)return {ok:false,t,x:a.x,z:a.z,down:a.down,route,current,drill};
  }
  return {ok:true};
}
for(const fps of [30,60,120]){
  for(const i of [1,2,4,5,10,11,13,15,27])check(C.courses[i].name+' collision route at '+fps+' fps',()=>{
    const result=routeTrial(i,fps);assert(result.ok,JSON.stringify(result));
  });
  // Sweep one deliberate jump-button press through a wall-push and a normal
  // jump into a moving wall. Count only real returns to the deck.
  check('under-wall clutch is possible, with a small timing window at '+fps+' fps',()=>{
    let success=[],attempts=0;
    for(let tap=1;tap<=Math.ceil(fps*.9);tap++){
      H.clean(); H.wall(11.9);const a=H.create(0,12.711);a.inputZ=-1;
      let eligible=false;
      for(let k=1;k<=Math.ceil(fps*1.65);k++){
        H.advance(a,0,-1,1/fps,true);
        if(k===tap){H.jumpActor(a);eligible=a.clutch||a.edgeDive>0;}
      }
      attempts++;if(eligible&&!a.fall&&a.ground&&H.outside(a)===0)success.push(Math.round(tap/fps*1000));
    }
    assert(success.length>0&&success.length/attempts<.15,JSON.stringify({success,attempts}));
    console.log('  correct taps '+success.length+'/'+attempts+'; '+success[0]+'–'+success.at(-1)+' ms');
  });
  check('wallhop is possible, with a small timing window at '+fps+' fps',()=>{
    let success=[],tries=0;
    for(let tap=1;tap<=Math.ceil(fps*.75);tap++){
      H.clean();H.wall(5);const a=H.create(0,5.81);a.inputZ=-1;H.jumpActor(a);
      let hop=false;
      for(let k=1;k<=Math.ceil(fps*1.6);k++){
        H.advance(a,0,-1,1/fps,true);
        if(k===tap){H.jumpActor(a);hop=a.wallHopped;}
      }
      tries++; if(hop&&!a.fall&&H.outside(a)===0&&a.z<H.getWalls()[0].group.position.z)success.push(Math.round(tap/fps*1000));
    }
    assert(success.length>0&&success.length/tries<.15,JSON.stringify({success,tries}));
    console.log('  correct taps '+success.length+'/'+tries+'; '+success[0]+'–'+success.at(-1)+' ms');
  });
  check('diagonal jump-turn-dive at '+fps+' fps',()=>{
    H.clean();const a=H.create(5.4,14.05);
    Object.assign(a,{ground:false,jumpBase:0,y:.85,vy:-.8,inputX:-.6,inputZ:-.8});
    H.jumpActor(a);assert(a.usedDive);
    for(let i=0;i<fps;i++)H.advance(a,-.6,-.8,1/fps);
    assert(!a.fall&&a.ground&&H.outside(a)===0);
  });
}
check('spike and bar cause physical knockback and temporarily disable controls',()=>{
  H.clean();const a=H.create(0,5),spike={spike:true,x:0,half:.738,depth:.525};
  a.y=2.6;assert(H.spikeContact(a,spike,2.56,1.4,5.05));assert.equal(a.down,C.hazard.spike);const vy=a.vy;H.jumpActor(a);assert.equal(a.vy,vy);
  H.clean();const b=H.create(0,5.15),bar={bar:true,depth:.23};
  assert(H.barContact(b,bar,1.4,5,4.96,5.15,.47,.93));assert.equal(b.down,C.hazard.bar);
});
check('server elapsed clock corrects different local origins, RTT and sleeping tabs',()=>{
  const a=C.roomClock(),b=C.roomClock();
  // Same room elapsed 10000 ms, but independent browser monotonic origins.
  a.observe(10000,5000-30,5000+30);b.observe(10000,80000-110,80000+110);
  assert.equal(a.read(6000),b.read(81000));
  // A queued 600 ms reply is rejected in favour of the lower RTT sample.
  a.observe(11000,5900,6500);assert.equal(a.read(7000),12);
  b.observe(12000,81975,82025);assert.equal(b.read(82000),12);
  assert.equal(a.read(45000),50);
  // A faulty initial sample is corrected immediately, not capped at old time.
  const c=C.roomClock();c.observe(1000,0,1000);c.read(1000);
  c.observe(1800,1780,1820);assert.equal(c.read(2000),2);
  assert.deepEqual(C.active(a.read(46000)),C.active(b.read(121000)));
});
for(const fps of [30,60,120])for(const superPunch of [false,true])check((superPunch?'precision superpunch':'regular dive punch')+' reaches opposite side laser while victim runs back, '+fps+' fps',()=>{
  H.clean();const a=H.create(-8,0);
  const q=C.impact({dir:Math.PI/2},a,'punch',superPunch,false,false,true);
  assert(q.force>=78);H.knock(a,q.dx,q.dz,q.force,q.up,q.stun,q.knockdown,q.slip,q.hardLaunch);
  let laser=false;for(let i=0;i<fps;i++){H.advance(a,-1,0,1/fps);if(a.y<=-5&&a.fall){laser=true;break;}}
  assert(laser,JSON.stringify({x:a.x,y:a.y,z:a.z,fall:a.fall}));
});
check('high velocity launch cannot pass through an intact block',()=>{
  H.clean();H.wall(5);const a=H.create(0,0);
  const q=C.impact({dir:0},a,'punch',true,false,false,true);
  H.knock(a,q.dx,q.dz,q.force,q.up,q.stun,q.knockdown,q.slip,q.hardLaunch);
  for(let i=0;i<12;i++)H.advance(a,0,1,1/60);
  assert(a.z<4.2,JSON.stringify({x:a.x,y:a.y,z:a.z}));
});
check('local dive initiated after punch is latched during windup',()=>{
  H.clean();const a=H.create(0,0);a.attack={kind:'punch',hit:false,slidePunch:false};
  a.inputX=1;H.jumpActor(a);H.jumpActor(a);
  assert(a.diveAir&&a.attack.divingPunch&&a.attack.moveReleased);
  assert(C.isDiveStrike(a));
  a.ground=true;a.diveAir=false;a.dive=0;a.groundGlide=.12;assert(C.isDiveStrike(a));
  a.groundGlide=0;assert(!C.isDiveStrike(a));
});
for(const fps of [30,60,120])check('spike launch at '+fps+' fps',()=>{
 H.clean();
 const a=H.create(0,5);a.y=2.6;
 assert(H.spikeContact(a,{spike:true,x:0,half:.738,depth:.525},2.56,1.4,5.05));
 assert(C.canRebound(a));
 for(let i=0;i<fps/10;i++)H.advance(a,0,0,1/fps);
 assert(H.rebound(a));assert(!H.rebound(a));assert.equal(a.cd.punch,C.cooldown.punch);
 const y=a.y;
 for(let i=0;i<fps*.4;i++)H.advance(a,0,0,1/fps);
 assert(a.y>y+2.4 && !a.down);
});
check('bodyblock stops only inward velocity',()=>{
 H.clean();const a=H.create(.5,5),b=H.create(0,5);a.vx=-3;a.vz=4;
 H.playerContact(a,b,.6,0,5,1.4);assert(a.x>.65&&a.vx===0&&a.vz===4);
});
check('late or disabled rebound rejected',()=>{
 const a=H.create();Object.assign(a,{spikeReady:true,hazard:.2,down:.2});assert(!H.rebound(a));
 a.hazard=.34;a.disabled=1;assert(!H.rebound(a));a.disabled=0;a.cd.punch=.5;assert(!H.rebound(a));
});
for(const fps of [30,60,120]){
 check('rapid jumps lose height and recover at '+fps,()=>{
  H.clean();const a=H.create();
  function jump(){
   H.jumpActor(a);let peak=0;
   for(let n=0;!a.ground&&n<2*fps;n++){H.advance(a,0,0,1/fps);peak=Math.max(peak,a.y)}
   assert(a.ground);return peak;
  }
  const first=jump();assert(first>1.3);
  jump();jump();jump();assert(jump()<first*.17);
  for(let n=0;n<fps;n++)H.advance(a,0,0,1/fps);
  assert(Math.abs(first-jump())<.01);
 });
}
check('cracked tile requires a clean dive',()=>{
 function hit(x){
  H.clean();const w=H.wall(5);w.blocks[0].cracked=true;
  const a=H.create(x,5.82);Object.assign(a,{ground:false,usedDive:true,diveAir:true,dive:.25,diveGravity:15,vz:-8,y:.25});
  H.advance(a,0,-1,1/120);return !!w.blocks[0].broken;
 }
 assert(hit(0));assert(!hit(.68));
});
check('fast lip landing extends glide',()=>{
 function glide(x){
  H.clean();H.wall(5);const a=H.create(x,5);
  Object.assign(a,{ground:false,usedDive:true,diveAir:true,dive:.25,diveGravity:15,vz:-8,y:2.57,vy:-3});
  H.advance(a,0,-1,1/120);return a.groundGlide;
 }
 assert(glide(0)>0);assert(glide(.7)>glide(0)+.10);
});
check('ordinary wall drops about 540 ms after its front reaches the rear edge',()=>{
 const first=C.active(0,0)[0],edge=(C.rear-first.z-first.parts[0].depth)/C.speed;
 const wall=t=>C.active(edge+t,0).find(w=>w.id===first.id);
 assert.equal(wall(.53).y+0,0);assert(wall(.55).y<0);assert(wall(.63).y < -2);assert(!wall(.73));
});
check('exactly four playable actions',()=>{
 assert.deepEqual(Object.keys(C.cooldown),['punch','slide','hug','banana']);
 assert.deepEqual([...html.split('<div id="abilities">')[1].split('</div>')[0].matchAll(/button id="(.*?)"/g)].map(m=>m[1]),Object.keys(C.cooldown));
});
check('hug requires a close, frontal target',()=>{
 const a={x:0,y:0,z:0,dir:0};
 for(const [z,y,ok] of [[1,0,true],[-1,0,false],[2,0,false],[1,1,false]])assert.equal(C.contact(a,{x:0,y,z},'hug'),ok);
});
for(const fps of [30,60,120]){
 check('banana hits only on actual contact at '+fps,()=>{
  const a={id:'a',x:0,y:0,z:0,dir:0},b={...a,id:'b',z:1};
  const q=C.peel(a,a.id);let hit;
  for(let i=0;i<fps&&!hit;i++)hit=C.advancePeel(q,1/fps,[],[a,b]);
  assert.equal(hit,b);
  const ground=C.peel(a,a.id);
  assert(!C.advancePeel(ground,1,[],[a]));assert(ground.rest);
  b.z=ground.z;b.y=.7;assert(!C.advancePeel(ground,.01,[],[b]));
  b.y=0;assert.equal(C.advancePeel(ground,.01,[],[b]),b);
  assert.equal(C.advancePeel(C.peel(a,a.id),1,[{z:2,y:0,parts:[{x:0,half:.75,depth:.5,bottom:0,h:2.56}]}],[b]),true);
 });
 check('moving front spike to timed launch at '+fps,()=>{
  H.clean();const w=H.wall(4),a=H.create(0,5);
  for(const b of w.blocks){b.steel=true;b.flanks=[];}
  H.advance(a,0,0,1/fps,true);assert(a.spikeReady);assert(C.canRebound(a));
  for(let i=0;i<fps/10;i++)H.advance(a,0,0,1/fps,true);
  assert(H.rebound(a));assert(!H.rebound(a));
  for(let i=0;i<fps/2;i++)H.advance(a,0,-1,1/fps,true);
  assert(a.y>3,JSON.stringify([a.y,a.z,a.vy]));
 });
}
function replay(fps,jump,dive){
 H.clean();const a=H.create(-.75,12.85);
 const edge=(C.rear+15-.525)/C.speed;
 for(let k=-Math.round(.15*fps);k<=Math.round(1.75*fps);k++){
  H.events(edge+k/fps,0);H.advance(a,0,-1,1/fps);
  if(k===Math.round(jump*fps)||k===Math.round(dive*fps))H.jumpActor(a);
 }
 return !a.fall&&a.ground&&H.outside(a)===0;
}
for(const fps of [20,30,60,120]){
 check('moving yellow wall: jump then dive after the edge at '+fps,()=>{
   assert(replay(fps,.02,.59));
   assert(!replay(fps,.02,.38),'early dive should hit the wall');
   assert(!replay(fps,.02,1.15),'late dive should miss the deck');
   assert(!replay(fps,.10,3),'no automatic return');
 });
}
for(const fps of [20,30,60,120]){
 check('taunt brakes dive with input held, gravity continues at '+fps,()=>{
  H.clean();const a=H.create();a.inputX=1;
  H.jumpActor(a);
  for(let i=0;i<Math.round(fps*.33);i++)H.advance(a,1,0,1/fps);
  H.jumpActor(a);H.advance(a,1,0,1/fps);assert(a.diveAir&&a.vx>7);
  const x=a.x,y=a.y,vy=a.vy,rest=a.diveRest;
  assert(H.flipGesture(a,1));assert.equal(a.vx,0);assert.equal(a.vy,vy);assert.equal(a.diveRest,rest);
  for(let i=0;i<Math.round(fps*.15);i++)H.advance(a,1,-1,1/fps);
  assert.equal(a.x,x);assert.equal(a.z,5);assert(a.vy<vy&&a.usedDive&&!a.diveAir);
  assert(!H.flipGesture(a,1));H.advance(a,1,0,1/fps);assert(a.vx>0);
  assert(H.flipGesture(a,2));H.jumpActor(a);assert(!a.diveAir&&a.usedDive);
 });
 check('jump taunt permits second tap to dive at '+fps,()=>{
  H.clean();const a=H.create();H.jumpActor(a);H.advance(a,0,-1,1/fps);
  assert(H.flipGesture(a,1));H.advance(a,0,-1,1/fps);assert.equal(a.vz,0);
  a.inputZ=-1;H.jumpActor(a);assert(a.diveAir&&a.vz<0&&!a.gestureLeft);
 });
}
check('taunt cannot cancel knockback or stop a moving wall',()=>{
 H.clean();H.wall(4);const a=H.create(0,4.811);assert(H.flipGesture(a,1));
 H.advance(a,0,-1,.05,true);assert(a.z>5);
 H.knock(a,1,0,7,2,.6,true);assert(!H.flipGesture(a,1));assert.equal(a.vx,7);
});
function side(fps,out,turn,dive,sign=1){
 H.clean();const a=H.create(sign*8.6,12.85),w=H.wall(C.rear-.525-C.speed*.2,0,.525,sign*8.25);
 let passed=false;
 for(let k=-Math.round(.2*fps);k<=fps;k++){
  const t=k/fps, x=t<out?0:t<turn?sign:t<dive?0:-sign, z=t<turn?0:-1;
  H.advance(a,x,z,1/fps,true);
  if(k===0||k===Math.round(dive*fps))H.jumpActor(a);
  if(a.z<w.group.position.z-.81&&Math.abs(a.x)>9.175)passed=true;
  if(a.fall)break;
 }
 return passed&&!a.fall&&H.outside(a)===0&&a.ground;
}

for(const fps of [20,30,60,120]){
 check('side dive past two stacked blocks requires a late turn at '+fps,()=>{
  for(const sign of [-1,1]){
   assert(side(fps,.05,7/30,10/30,sign));
   assert(!side(fps,-.1,7/30,10/30,sign));
   assert(!side(fps,.05,7/30,16/30,sign));
  }
 });
 check('pinned front spike re-arms, instant punch launches once at '+fps,()=>{
  H.clean();const w=H.wall(4),a=H.create(0,5);
  for(const b of w.blocks){b.steel=true;b.flanks=[];}
  H.advance(a,0,0,1/fps,true);
  assert(a.down>0 && a.vz>C.speed);
  for(let i=1;i<Math.round(fps*.5);i++)H.advance(a,0,0,1/fps,true);
  assert(!C.canRebound(a));
  for(let i=0;i<fps*.2 && !C.canRebound(a);i++)H.advance(a,0,0,1/fps,true);
  assert(H.rebound(a));assert(!H.rebound(a));
  for(let i=0;i<fps*.46;i++)H.advance(a,0,-1,1/fps,true);
  assert(a.y>2.56 && !a.down);
 });
}
check('recorded gaps and breakable layers in the opening wall',()=>{
 const row=C.active(0,0)[0].parts;
 const lane=i=>row.filter(b=>b.x===C.laneCenter(i));
 assert.equal(lane(9).length+lane(10).length,0);
 assert.deepEqual(lane(7).map(b=>b.cracked),[true,true]);
 assert.deepEqual(lane(8).map(b=>b.cracked),[true,false]);
 assert.deepEqual(lane(11).map(b=>b.cracked),[false,true]);
});
check('paired rods match their displayed radius and clear the standing player only on high side',()=>{
 const rows=C.active(2.46,3),bars=rows.flatMap(r=>r.parts.filter(b=>b.bar));
 assert.equal(bars.length,4);
 assert.equal(bars.filter(b=>b.bottom>C.avatar.height).length,1);
 for(const b of bars)assert(Math.abs(b.h-b.bottom-2*C.rodRadius)<1e-6);
});
check('stair rows alternate, with no additional low row',()=>{
 const rows=C.active(1.3,30);
 assert.equal(rows.length,3);
 assert.equal(rows[0].parts.length,6);
 assert.equal(rows[1].parts.length,12);
 assert(rows[1].parts.every(q=>!rows[0].parts.some(r=>q.x===r.x)));
});
check('upright body clears the middle of a gap but clips its edge',()=>{
 for(const [x,blocked] of [[0,false],[.49,true]]){
  H.clean();H.wall(5,0,.525,1.5);
  const a=H.create(x,6);H.advance(a,0,-1,.3);
  assert.equal(a.z>5.7,blocked);
 }
});
console.log(checks+' checks passed');
