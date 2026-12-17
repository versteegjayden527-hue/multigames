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
const BODY_RADIUS=.285,BODY_HEIGHT=1.40,DUCK_HEIGHT=1.22, AVATAR_SIZE=.90;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const p={}; let walls=[],bots=[],party=null,partyHost=false,peers=new Map(),coach={};
const puff=()=>{},diveDust=()=>{},pulse=()=>{},trainingEdge=()=>false,stepTaunt=()=>false;
const ABILITIES={}; const reportEdge=()=>{};
const breakBlock=(w,b)=>{b.broken=true;};
const noop=()=>{};function obj(){return {position:{set:noop},rotation:{set:noop},scale:{setScalar:noop},visible:true}}
function create(x=0,z=5){let a={g:obj(),body:obj(),head:obj(),arms:[obj(),obj()],legs:[obj(),obj()],glove:obj(),bubble:obj(),ballMesh:obj(),icon:obj()};resetActor(a,x,z);return a}
function events(t,drill){const old=new Map(walls.map(w=>[w.id,w]));walls=Course.active(t,drill).map(e=>{let w=old.get(e.id);if(w){w.prevZ=w.group.position.z;w.prevY=w.group.position.y;w.group.position.z=e.z;w.group.position.y=e.y;return w;}return {id:e.id,course:e.course,prevZ:e.z,prevY:e.y,group:{position:{z:e.z,y:e.y}},blocks:e.parts.map(b=>({...b,broken:false}))};});}
function wall(z,y=0,depth=.525,x=0){walls=[{id:0,prevZ:z,prevY:y,group:{position:{z,y}},blocks:[{half:.738,x,bottom:0,h:1.28,depth},{half:.738,x,bottom:1.28,h:2.56,depth}]}];return walls[0]}
function advance(a,x,z,dt,moveWall=false){const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps; if(moveWall)for(const w of walls){w.prevZ=w.group.position.z;w.prevY=w.group.position.y;w.group.position.z+=Course.speed*dt;}
for(let k=0;k<steps;k++)stepActor(a,x,z,h,(k+1)/steps,dt);}
function clean(){walls=[];p.g={visible:false};}
`+range('  function resetActor(', '  function normalizeCount(')+range('  const MOVE_SPEED =', '  let cameraYaw =')+range('  function knock(', '  const fragments =')+range('  const PLAYER_HEAD_RADIUS', '  function move(')+range('  function exposed(', '  function newWall(')+`
globalThis.api={create,events,wall,advance,clean,jumpActor,returnLine,tryEdgeDive,outside,inReach,hopSurface,underWindow,canQueueUnder,stepActor,knock,spikeContact,barContact,getWalls:()=>walls};
`,context);
const H=context.api;

let checks=0;function check(name,fn){fn();checks++;console.log('PASS '+name)}
check('builds browser/server/html match',()=>{
  assert(src.includes("const CLIENT_BUILD = '"+C.build+"'"));
  for(const name of ['blockdash.js','blockdash-course.js'])assert(html.includes(name+'?v='+C.build));
});
check('25 courses, 10 new, all selectable and in rotation',()=>{
  assert.equal(C.standard,25);assert(src.includes("15,Course.standard"));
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
check('new formations all leave a feasible no-ability route',()=>{
  for(let i=15;i<C.standard;i++){
    const r=C.courses[i],rows=[r,...(r.follow||[])];let safe=rows[0].line.split('').flatMap((s,i)=>s==='.'?[i]:[]);
    for(let j=1;j<rows.length;j++){
      const dt=rows[j].at-(rows[j-1].at||0),reachable=5.45*Math.max(0,dt-.55);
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
    const dt=rows[j].at-(rows[j-1].at||0),reachable=5.45*Math.max(0,dt-.55);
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
  for(let i=15;i<C.standard;i++)check(C.courses[i].name+' collision route at '+fps+' fps',()=>{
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
console.log(checks+' checks passed');
