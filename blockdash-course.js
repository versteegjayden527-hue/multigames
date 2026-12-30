/* Blockblast • arena data and contact rules shared by the browser and the party host. */
(function(root, build) {
  'use strict';
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Blockblast = api;
})(globalThis, function() {
  'use strict';
  // Uploaded runs, in recording order. Timings and obscured tiles are estimates.
  const build='fred-scale-28', speed=5.55, rear=13.175, start=-15, lanes=12;
  // Scale estimated against a stack of two blocks in 11-39-41 at 39.5 s.
  const avatar=Object.freeze({scale:.92,radius:.30,height:1.46,duck:1.22,prone:.66});
  const rodRadius=.34;
  const laneWidth=18/lanes, laneCenter=i=>(i+.5-lanes*.5)*laneWidth;
  // Three cross-walls, joined at their faces by separately breakable tiles.
  // The right-hand run and the mirrored left-hand run are
  // estimated from the orange maze. The off-camera sections use the opposite chamber.
  function chambers(name,color,gates,dividers,mirror=false) {
    const orient=line=>mirror?[...line].reverse().join(''):line;
    const follow=[];
    let z=0;
    for(let i=0;i<dividers.length;i++) {
      const strip=dividers[i];
      // Distances, not approximate delays. No seam for a character to slip into.
      for(let j=0;j<4;j++) follow.push({line:orient(strip),depth:laneWidth/2,
        at:(z+.525+laneWidth*(j+.5))/speed});
      z+=1.05+4*laneWidth;
      follow.push({line:orient(gates[i+1]),at:z/speed});
    }
    return {name,color,line:orient(gates[0]),follow,maze:true};
  }
  const rightGate='#######SCCS#',leftGate='#SCCS#######';
  const rightRib='......C.....',leftRib='.....C......';
  const gates=[rightGate,leftGate,rightGate], ribs=[rightRib,leftRib];
  function steps(name,color){
    return {name,color,line:'o.o.o.o.o.o.',follow:[
      {at:.66,line:'.#.#.#.#.#.#'},
      {at:1.26,line:'X###XXXX###X',rods:[[1,3],[8,10]]}]};
  }
  function islands(name,color){
    return {name,color,line:'oo...oo...oo',depth:1.05,follow:[{at:1.32,line:'DDDDDDDDDDDD'}]};
  }
  const courses=[
    // 11-39-41
    {name:'Yellow split',color:1,line:'#######Cb..t'},
    {name:'Orange split',color:6,line:'##.#.b#.t.##'},
    {name:'Blue crossing',color:0,line:'###oo..oo#bb',follow:[{at:1.65,line:'##..####..#b'}]},
    {name:'High and low',color:6,line:'oo___oo___oo',follow:[{at:2.45,line:'##^^^##___##'}]},
    {name:'Four openings',color:0,line:'b#.#.#b.#.tb'},
    {name:'Twin gates',color:0,line:'###oo..ootb#',follow:[{at:1.65,line:'##..####..b#'}]},
    {name:'Yellow notch',color:1,line:'b##o########'},
    islands('Purple islands',3),islands('Orange islands',6),
    {name:'Orange double crack',color:6,line:'#########CC#'},
    // 11-44-22
    {name:'Split spike gate',color:6,line:'##S..S##SCCS'},
    {name:'Twin spike gates',color:4,line:'##S..S##S..S'},
    {name:'Upper cracks',color:6,line:'#ttt#o######'},
    {name:'Narrow spikes',color:4,line:'##S.S##S.S##'},
    {name:'Yellow seams',color:1,line:'t##b#C#####t'},
    {name:'Staggered spikes',color:1,line:'##S..S##S..S',follow:[{at:1.38,line:'S##S..S##S..'},{at:2.76,line:'..S##S..S##S'}]},
    {name:'Steel line',color:4,line:'#SSSSS##S##S'},
    {name:'Thick yellow cracks',color:1,line:'##CC#t#t#C##',depth:1.05},
    steps('Blue stairs',0),
    {name:'Low rails',color:0,line:'oo___oo___oo'},
    steps('Yellow stairs',1),
    chambers('Orange chambers',6,gates,ribs),
    // 11-46-02, with the offset gates from 11-52-37 at 49 s
    steps('Green stairs',4),
    {name:'High spikes',color:4,line:'#S##SggS##S#'},
    {name:'Purple climb',color:3,line:'..........oo',depth:1.05,follow:[
      {at:.75,line:'.......##...',depth:1.05},{at:1.5,line:'....##......',depth:1.05},
      {at:2.25,line:'XX##XX#XXXXT'}]},
    {name:'Thick orange cracks',color:6,line:'##btC##b#t##',depth:1.05},
    {name:'Green climb',color:4,line:'oo..........',depth:1.05,follow:[
      {at:.72,line:'..##........',depth:1.05},{at:1.44,line:'....##......',depth:1.05},
      {at:2.16,line:'XXTXXXTXXXXX'}]},
    {name:'Shifting gates',color:4,line:'..S#S..S#S..',follow:[{at:1.45,line:'#S..S##S..S#'}]},
    // 11-50-33 at 26–32 s and 57–64 s
    chambers('Green chambers',4,gates,ribs),
    chambers('Blue chambers',0,gates,ribs),
    steps('Purple stairs',3)
  ];
  for (const entry of courses) for (const {line} of [entry,...(entry.follow||[])])
    if (line.length!==lanes || !/^[.o#XKDucbtTsSgC_^]+$/.test(line)) throw Error('Ongeldig blokpatroon');
  const standard=courses.length;
  function geometry(line,rods=[],depth=.525) {
    const list=[];
    for (let i=0;i<lanes;i++) {
      const ch=line[i];
      if(ch==='.')continue;
      if(ch==='^'||ch==='_'){
        let j=i;
        while(line[j+1]===ch) j++;
        const y=ch==='_'?.65:1.92;
        list.push({x:(laneCenter(i)+laneCenter(j))/2, half:(j-i+1)*laneWidth/2+.03, bottom:y-rodRadius,h:y+rodRadius,depth:rodRadius,bar:true});
        i=j;
        continue;
      }
      const n='ocsu'.includes(ch)?1:'XTK'.includes(ch)?3:2;
      for(let j=0;j<n;j++){
        const level=j+(ch==='u'?1:0);
        list.push({x:laneCenter(i),half:laneWidth/2-.012,bottom:level*1.28,h:(level+1)*1.28,depth:ch==='D'?1.05:depth,
          cracked:ch==='C'||('cbK'.includes(ch)&&j===0)||(ch==='t'&&j===1)||(ch==='T'&&j===2),
          steel:'sS'.includes(ch)||ch==='g'&&j===1,spike:'sSg'.includes(ch)&&j===n-1});
      }
    }
    // Side spikes face an opening or breakable neighbour. Its part index
    // determines when that spike becomes exposed on each side of the gate.
    for(const q of list) if(q.steel){
      q.flanks=[];
      for(const sign of [-1,1]){
        const x=q.x+sign*laneWidth;
        if(Math.abs(x)>9)continue;
        const i=list.findIndex(r=>Math.abs(r.x-x)<.01 && r.bottom===q.bottom);
        if(i<0 || list[i].cracked)q.flanks.push({sign,neighbour:i});
      }
    }
    for(const [lo,hi] of rods){
      // A rod mounted on two stacked tiles.
      const center=3.18;
      list.push({bar:true,mounted:true,x:(laneCenter(lo)+laneCenter(hi))/2,
        half:(hi-lo+1)*laneWidth/2, bottom:center-rodRadius,h:center+rodRadius,depth:rodRadius});
    }
    return list;
  }
  // Shorter push to account for player radius and solid falling tiles. References from 11-39-41 at 35.3,
  // 11-50-33 at 30.75 and 11-52-37 at 79.3. Rows fall independently.
  const faceRun=.54,holdPastRear=faceRun-.525/speed,fallTime=.18;
  const life=(rear-start)/speed+holdPastRear+fallTime;
  function wallHeight(age){
    const t=Math.max(0,Math.min(1,(age-life+fallTime)/fallTime));
    return -11*t*t;
  }
  const layouts=courses.map((row,i)=>[row,...(row.follow||[])].map((r,j)=>({
    i, color:r.color??row.color, parts:geometry(r.line,r.rods,r.depth), offset:j?r.at:0
  })));
  const plan=(spec,duration)=>({duration,rows:spec.flatMap(([i,at])=>
    layouts[i].map(r=>({...r,at:at+r.offset}))).sort((a,b)=>a.at-b.at)});
  // Leave room to switch sides after a long formation. Deriving its end
  // from its last row keeps the schedule identical in every room.
  function sequence(ids) {
    const spec=[];
    let t=0;
    for(const id of ids) {
      spec.push([id,t]);
      const rows=layouts[id];
      t+=rows[rows.length-1].offset+(courses[id].maze?4.25:3.55);
    }
    return plan(spec,t);
  }
  const opening=plan(Array.from({length:10},(_,i)=>[i,i*5]),50);
  const mid=sequence([10,11,12,13,14,15,16,17]);
  const hard=sequence([18,19,20,21,22,23,24,25,26,27,28,29,30]);
  const expert=sequence([15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30]);
  const drills=layouts.map((rows,i)=>plan([[i,0]],Math.max(4.6,rows[rows.length-1].offset+(courses[i].maze?4.25:3.1))));
  // Recharge independently for every actor. No jump lockout.
  const recovery=1.9;
  function divePower(remaining=0){
    // Use completed tenths. The epsilon absorbs substep rounding at exact boundaries.
    const ticks=Math.floor((recovery-Math.max(0,remaining))*10+1e-8);
    return Math.max(1,Math.min(20,1+ticks))/20;
  }
  function active(t,practice=-1){
    if (!Number.isFinite(t) || t<0) return [];
    const min=t-life, result=[];
    function add(p,offset,base){
      for (let j=0;j<p.rows.length;j++){
        const row=p.rows[j], born=offset+row.at;
        if(born>t)break;
        if(born<=min)continue;
        const age=t-born;
        result.push({id:base+j,born,course:row.i,color:row.color,parts:row.parts,
          z:start+speed*age,y:wallHeight(age)});
      }
    }
    const pick=drills[practice];
    let offset=0,base=0;
    for(const p of pick?[]:[opening,mid,hard]){
      if(t>=offset && min<offset+p.duration)add(p,offset,base);
      offset+=p.duration;base+=p.rows.length;
    }
    const forever=pick||expert;
    for(let k=Math.max(0,Math.floor((min-offset)/forever.duration));offset+k*forever.duration<=t;k++)
      add(forever,offset+k*forever.duration,base+k*forever.rows.length);
    return result;
  }
  // Estimate elapsed arena time from server round trips (milliseconds).
  // Lowest latency samples reduce queueing bias; small clock corrections slew,
  // large deviations snap so resuming a sleeping tab never replays old walls.
  function roomClock() {
    let samples=[], offset=null, goal=null, last=null;
    return {
      reset(){samples=[];offset=goal=last=null;},
      observe(elapsed,sent,received){
        if(![elapsed,sent,received].every(Number.isFinite)||elapsed<0||received<sent||(received-sent>3000&&offset!==null))return false;
        const rtt=received-sent, value=elapsed-(sent+received)/2;
        samples=samples.filter(q=>received-q.at<=12000);
        samples.push({rtt,value,at:received});
        if(samples.length>12)samples.shift();
        const best=samples.reduce((a,b)=>b.rtt<=a.rtt?b:a);
        goal=best.value;
        if(offset===null || Math.abs(goal-offset)>180)offset=goal;
        return true;
      },
      read(local){
        if(offset===null||!Number.isFinite(local))return 0;
        const dt=last===null?0:Math.max(0,local-last);
        last=Math.max(last??local,local);
        const max=dt*.12;
        offset+=Math.max(-max,Math.min(max,goal-offset));
        return Math.max(0,(local+offset)/1000);
      }
    };
  }
  const abilityRange=Object.freeze({slap:18,shutdown:26});
  const shutdownTime=2.5;
  // Values are tuned in arena units. The slide is a low, steerable kick.
  // Its cooldown and the combo use the same clock locally and in a room.
  const slide={speed:8.55,boost:.16,maxSpeed:9.55,drag:1.04,turn:1.82,
    cancel:.17, slip:.28, stun:.44, force:6.25};
  const hazard={spike:.44,bar:.36};
  // Separate clutch-only settings; do not make standard running, jumping or punching harder.
  const clutch=Object.freeze({
    freeReach:1.72, minDepth:-1.55, pushedReach:2.90, releaseReach:3.45,
    returnReach:5.72, returnTime:.53, returnMinAim:.64,
    underLead:.038, underMinY:-1.06, underStartY:-.73, underMinAim:.90,
    underBuffer:.040, underGrace:.42, releaseBuffer:.060, waitBuffer:.12,
    wallHopMinAim:.90, wallHopMaxVy:.64, wallHopContact:.035,
    wallHopMinGap:.25, wallHopMaxGap:.79, wallHopUp:6.65,
    returnPower:.60
  });
  const cooldown={punch:4,slide:9,hug:8,banana:7};
  // Wind-up, end of contact, end of pose. The two sides use the same contact dimensions.
  const timing={punch:[.065,.205,.33],hug:[.055,.33,.42],banana:[.09,.12,.36],slide:[.045,.425,.48]};
  // Project tuning, not official engine constants. Dive punch is a narrow
  // early, directed contact, not a buff for every jump or slide.
  const superContactEnd=.135;
  function superWindow(age,speed,tolerance=0) {
    return speed >= 6.7 && age >= Math.max(0,.025-tolerance) && age <= .170+tolerance;
  }
  function contact(a,b,kind='punch',superPunch=false) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),dy=Math.abs(a.y-b.y);
    if(b.fall||a.fall||b.y< -1.65||d<.001)return false;
    if(kind==='hug')return d<1.38 && dy<.78 && (dx*Math.sin(a.dir)+dz*Math.cos(a.dir))>.55*d;
    if(kind==='shutdown')return d<=abilityRange.shutdown; // arena-wide electromagnetic effect
    if(kind==='spin'||kind==='shield')return d<=(kind==='spin'?1.85:1.6)&&dy<1.1;
    if(kind==='slide'){
      // Foot path, with a round toe. A jump well above the legs clears it.
      const along=dx*Math.sin(a.dir)+dz*Math.cos(a.dir);
      const across=dx*Math.cos(a.dir)-dz*Math.sin(a.dir);
      return along>0 && b.y-a.y<.56 && a.y-b.y<.72 &&
        across**2+Math.max(0,along-.99)**2 <= .57**2;
    }
    // Enlarge punch-only hurtbox; preserve the precise Superpunch aim and timing.
    const punch=kind==='punch';
    const reach=kind==='slap'?abilityRange.slap:(superPunch?2.3:2.15)*(punch?1.5:1);
    const arc=kind==='slap'?85:superPunch?20:punch?55:42;
    const height=punch?1.575:kind==='slap'?3.2:1.05;
    return d<=reach&&dy<height&&(dx*Math.sin(a.dir)+dz*Math.cos(a.dir))/d>=Math.cos(arc*Math.PI/180);
  }
  // Exact segment vs solid volume. Four sample points could miss a
  // thin high rail entirely, particularly at the end of punch reach.
  function blocksStrike(a,b,q,wz,wy) {
    let enter=.015, exit=.985;
    function axis(from,to,lo,hi) {
      const delta=to-from;
      if(Math.abs(delta)<1e-8) return from>lo && from<hi;
      let low=(lo-from)/delta, high=(hi-from)/delta;
      if(low>high) [low,high]=[high,low];
      enter=Math.max(enter,low); exit=Math.min(exit,high);
      return enter<exit;
    }
    const e=.006;
    return axis(a.z,b.z,wz-q.depth+e,wz+q.depth-e) &&
      axis(a.x,b.x,q.x-q.half+e,q.x+q.half-e) &&
      axis(a.y+.7,b.y+.7,wy+q.bottom+e,wy+q.h-e);
  }
  // One definition drives both visible side beams and contact checks.
  const rail={x:9.55, heights:[.65,1.79], end:13.175, radius:.13};
  const cone={height:.42, radius:.22, side:.30};
  function hitsRail(a,ox,oy,oz,height,body) {
    // Limit time to the moving player's vertical overlap with each rail.
    // Within that interval, find the closest point on the finite beam in
    // horizontal space. This catches diagonal/fast traversals without a
    // phantom beam beyond the cap. Visual glow isn't part of the hurtbox.
    const reach=rail.radius+body;
    if((Math.max(ox,a.x)<rail.x-reach && Math.min(ox,a.x)>-rail.x+reach) ||
       Math.min(oz,a.z)>rail.end+reach || Math.max(oz,a.z)<-rail.end-reach) return false;
    const dx=a.x-ox, dy=a.y-oy, dz=a.z-oz, r=reach**2;
    for(const y of rail.heights) {
      const bottom=y-rail.radius-height, top=y+rail.radius;
      let lo=0, hi=1;
      if(Math.abs(dy)<1e-8) {
        if(oy<bottom || oy>top) continue;
      } else {
        const a=(bottom-oy)/dy,b=(top-oy)/dy;
        lo=Math.max(0,Math.min(a,b)); hi=Math.min(1,Math.max(a,b));
        if(lo>hi)continue;
      }
      const cuts=[lo,hi];
      if(Math.abs(dz)>1e-8)for(const edge of [-rail.end,rail.end]) {
        const t=(edge-oz)/dz;
        if(t>lo && t<hi)cuts.push(t);
      }
      cuts.sort((a,b)=>a-b);
      for(const x of [-rail.x,rail.x])for(let i=1;i<cuts.length;i++){
        const min=cuts[i-1],max=cuts[i];
        const z=oz+dz*(min+max)*.5;
        const cross=Math.abs(z)>rail.end, end=Math.sign(z)*rail.end;
        const ax=ox-x,az=cross?oz-end:0,vz=cross?dz:0;
        const vv=dx*dx+vz*vz;
        const t=vv>1e-10?Math.max(min,Math.min(max,-(ax*dx+az*vz)/vv)):min;
        if((ax+dx*t)**2+(az+vz*t)**2<=r)return true;
      }
    }
    return false;
  }
  // Normal punch, dive punch and precision superpunch remain distinct.
  const punchDownTime=.74, punchSpeed=7.1, slideMultiplier=6;
  const divePunchForce=78, superPunchForce=104, slapStun=1;
  function physicsSteps(dt,vx=0,vz=0){
    // Fast launches must not tunnel through thin wall or laser colliders.
    return Math.max(1,Math.ceil(dt*120),Math.ceil(dt*Math.hypot(vx,vz)/.16));
  }
  function isDiveStrike(a){
    return !a.fall && !(a.down>0) && !a.slide && !a.ball &&
      ((!a.ground && (a.diveAir || a.dive>0)) || a.groundGlide>0);
  }
  function impact(a,b,kind,superPunch=false,high=false,slidePunch=false,divePunch=false) {
    if (kind==='punch' && !superPunch) {
      return {dx:Math.sin(a.dir), dz:Math.cos(a.dir),
        force:slidePunch?punchSpeed*slideMultiplier:divePunch?divePunchForce:punchSpeed,
        up:slidePunch?5.4:divePunch?4.1:1.55,
        stun:divePunch&&!slidePunch?.95:punchDownTime, knockdown:true, hardLaunch:divePunch&&!slidePunch, slidePunch, divePunch, superPunch:false};
    }
    if(kind==='slide'){
      const aim=Math.atan2(b.x-a.x,b.z-a.z);
      const delta=Math.atan2(Math.sin(aim-a.dir),Math.cos(aim-a.dir));
      const angle=a.dir+delta*.32;
      return {dx:Math.sin(angle),dz:Math.cos(angle),force:slide.force,up:1.68,
        stun:slide.stun,knockdown:true,slip:slide.slip};
    }
    const angle=['spin','shield','slap'].includes(kind)&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Number.isFinite(b.x)&&Number.isFinite(b.z)?Math.atan2(b.x-a.x,b.z-a.z):a.dir;
    const [force,up,stun]=kind==='shield'?[5,2,.22]:kind==='spin'?[8,4,.46]:kind==='slap'?[.55,.10,slapStun]:[superPunchForce,high?7.5:4.4,1.10];
    return {dx:Math.sin(angle),dz:Math.cos(angle),force,up,stun,superPunch,knockdown:kind==='slap'||superPunch,hardLaunch:superPunch};
  }
  function canRebound(a){
    const age=hazard.spike-a.hazard;
    return !!a.spikeReady && age>=0 && age<=.19 && a.down>0 &&
      !a.fall && !a.hardLaunch && !a.disabled && !(a.cd.punch>0);
  }
  function peel(a,owner){
    const dx=Math.sin(a.dir),dz=Math.cos(a.dir);
    return {owner,x:a.x,y:a.y+.96,z:a.z,dx,dz,vy:4,age:0,rest:false};
  }
  // Integrate in short steps on both the solo client and party server.
  function advancePeel(q,dt,walls,players){
    while(dt>0){
      const h=Math.min(dt,.009);dt-=h;q.age+=h;
      if(q.age>6)return true;
      if(!q.rest){
        q.x+=q.dx*10*h;q.z+=q.dz*10*h;q.vy-=20*h;q.y+=q.vy*h;
        if(Math.abs(q.x)>9||Math.abs(q.z)>rear)return true;
        if(q.y<=.1){q.rest=true;q.y=.1;}
      }
      for(const w of walls)for(const b of w.parts){
        if(!b.broken && Math.abs(q.z-w.z)<b.depth+.09 && Math.abs(q.x-b.x)<b.half+.09 &&
          q.y>w.y+b.bottom-.09 && q.y<w.y+b.h+.09)return true;
      }
      for(const a of players){
        if(a.fall||a.down>0||(a===q.owner||a.id===q.owner)&&q.age<.75)continue;
        if(q.y>=a.y-.12 && q.y<=a.y+((a.prone||a.slide) ? .5:1.42) && Math.hypot(a.x-q.x,a.z-q.z)<.47)return a;
      }
    }
    return false;
  }
  function slipHit(q,b){
    const angle=q.rest?b.dir:Math.atan2(q.dx,q.dz);
    return {dx:Math.sin(angle),dz:Math.cos(angle),force:6.7,up:2.1,stun:.83,knockdown:true,slip:1.04};
  }
  return {avatar,rodRadius,tauntDuration:1.35,peel,advancePeel,slipHit,canRebound,physicsSteps,isDiveStrike,divePunchForce,superPunchForce,slapStun,roomClock,abilityRange,shutdownTime,slide,hazard,clutch,recovery,divePower,build,courses,standard,lanes,laneCenter,active,cooldown,timing,contact,blocksStrike,impact,punchDownTime,superWindow,superContactEnd,hitsRail,rail,cone,speed,life,rear,holdPastRear,fallTime};
});
