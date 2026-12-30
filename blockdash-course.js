/* Blockblast • arena data and contact rules shared by the browser and the party host. */
(function(root, build) {
  'use strict';
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Blockblast = api;
})(globalThis, function() {
  'use strict';
  // Existing formations plus original Fred's Madness challenge courses.
  const build='fred-rebound-22', speed=4.35, rear=13.175, start=-15, lanes=12;
  const laneWidth=18/lanes, laneCenter=i=>(i+.5-lanes*.5)*laneWidth;
  // Three cross-walls, joined at their faces by separately breakable tiles.
  // The right-hand run and the mirrored left-hand run are
  // visible in 18.54.32. The off-camera sections use the opposite chamber.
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
  const courses=[
    {name:'Blauw 1', line:'###oo..oo##t', color:0, at:0},
    {name:'Blauw 2', line:'##..####..tt', color:0, at:1.35},
    {name:'Geel 1', line:'###oo..oot##', color:1, at:6.01},
    {name:'Geel 2', line:'##..####..t#', color:1, at:7.33},
    {name:'Roze', line:'##.t.bb.#.##', color:2, at:11.95},
    // JP is OP, actual Classic gameplay at 00:58–01:00 and 01:18–01:22.
    // The following two observed layouts are held back until later rounds.
    {name:'Gouden stekels', line:'t#S.Sb#S.S#t', color:1},
    {name:'Drie opstappen en muur', line:'oo...oo...oo', color:1, follow:[
      {line:'oo...oo...oo', at:1.05/speed},
      {line:'DDDDDDDDDDDD', at:1.05/speed+.84}
    ]},
    // Both rows are visible at 02:20 in Zoetje357's Classic recording.
    // 05:50 explicitly identifies the mode; 06:00 repeats the mixed-height row.
    {name:'Dubbele lage staven', line:'oo___oo___oo', color:2},
    {name:'Hoge en lage staaf', line:'##^^^##___##', color:2},
    // JP is OP, two full Classic formations at 01:24 and 01:34.
    // The positions of gaps and steel are visible; smaller surface cracks
    // are not transcribed where the public frames do not resolve them.
    {name:'Paarse poort links', line:'#.##########', color:3},
    {name:'Versprongen stekelpoort', line:'..S#S..S#S..', color:2, follow:[
      {line:'#S..S##S..S#',at:1.26}
    ]},
    // Full Classic rows at 01:14 and 03:18 in JP is OP's video.
    // The broken blue openings are corroborated at 02:40 in Zoetje357's round.
    {name:'Blauwe afwisselende stekelmuur',line:'S#SbS#tStS#S',color:0},
    {name:'Paarse breekpoort tussen stekels',line:'#######SCCS#',color:3},
    // The two visible entrances in the supplied clip 18.54.32.
    // Tile spacing and obscured faces are estimates for this arena.
    chambers('Geel · ingang rechts',1,gates,ribs),
    chambers('Geel · ingang links',1,gates,ribs,true),
    // Original challenge formations. Gaps shift laterally by achievable distances;
    // colours also distinguish successive rows of the multi-stage challenges.
    {name:'Mint · verspringende poorten',color:5,line:'##S..S####oo',follow:[
      {line:'###oS..S####',at:1.55,color:4},
      {line:'####S..S#oo#',at:3.05,color:6}
    ]},
    {name:'Koraal · dubbele sprong',color:6,line:'##oo..oo##S#',follow:[
      {line:'##o#..#o##o#',at:1.35,color:7},
      {line:'##S#..#S####',at:2.80,color:6}
    ]},
    {name:'Indigo · wisselgang',color:7,line:'###S..S#####',follow:[
      {line:'#####S..S###',at:1.45,color:8},
      {line:'###S..S#####',at:2.90,color:7}
    ]},
    {name:'Limoen · staafslalom',color:4,line:'##^^..___###',follow:[
      {line:'##___..^^###',at:1.55,color:5},
      {line:'###^^..__###',at:3.05,color:4}
    ]},
    {name:'Vuur · breekpoort',color:8,line:'###SCCS..###',follow:[
      {line:'###S..SCC###',at:1.45,color:6},
      {line:'##SCC..S####',at:2.90,color:8}
    ]},
    {name:'Lavendel · hoge richel',color:9,line:'XXoo..#ttXXX',follow:[
      {line:'####..####oo',at:1.65,color:7}
    ]},
    {name:'Turkoois · smalle tunnel',color:5,line:'###SuuS..###',follow:[
      {line:'###S..Suu###',at:1.45,color:9}
    ]},
    {name:'Robijn · stekelzigzag',color:8,line:'##S..S######',follow:[
      {line:'####S..S####',at:1.35,color:2},
      {line:'######S..S##',at:2.85,color:8}
    ]},
    {name:'Indigo · randproef',color:7,line:'..S######S..',follow:[
      {line:'..S#C##C#S..',at:1.45,color:5}
    ]},
    {name:'Finale · kleurenwissel',color:6,line:'##S..S##oo##',follow:[
      {line:'###S..S##___',at:1.3,color:9},
      {line:'#####S..S###',at:2.7,color:8},
      {line:'####S..S####',at:4.15,color:4}
    ]},
    {name:'Oranje · dubbele wisselrichel',color:6,line:'##ooS..SXX##',follow:[
      {line:'###S..Soo###',at:1.55,color:1},
      {line:'####S..S##tt',at:3.05,color:6}
    ]},
    {name:'Cyaan · laserdans',color:5,line:'##^^..S__###',follow:[
      {line:'###^^..__###',at:1.45,color:7},
      {line:'###__..^^###',at:2.90,color:5}
    ]},
    {name:'Roze · breekbare vork',color:2,line:'###SCC..S###',follow:[
      {line:'###S..CCS###',at:1.55,color:3},
      {line:'####S..CCS##',at:3.10,color:2}
    ]},
    {name:'Nacht · zigzagfinale',color:7,line:'##S..S##XX##',follow:[
      {line:'###S..S##___',at:1.35,color:8},
      {line:'#####S..S###',at:2.80,color:9},
      {line:'####S..S####',at:4.15,color:5}
    ]}
,
    {"name": "Split current", "color": 0, "line": "##..S##S..##", "follow": [{"line": "###..__..###", "at": 1.55, "color": 1}, {"line": "####S..S####", "at": 3.1, "color": 2}]},
    {"name": "Switchback", "color": 1, "line": "###..S###CC#", "follow": [{"line": "#CC#S..S####", "at": 1.55, "color": 2}, {"line": "######..S###", "at": 3.1, "color": 3}, {"line": "####..S#####", "at": 4.65, "color": 4}]},
    {"name": "Needle pass", "color": 2, "line": "##s..s##..##", "follow": [{"line": "###s..s..###", "at": 1.55, "color": 3}, {"line": "####s..s####", "at": 3.1, "color": 4}]},
    {"name": "Low tide", "color": 3, "line": "##uu..##__##", "follow": [{"line": "###__..uu###", "at": 1.55, "color": 4}, {"line": "######..oo##", "at": 3.1, "color": 5}]},
    {"name": "Broken ladder", "color": 4, "line": "##..CC##oo##", "follow": [{"line": "####..CC####", "at": 1.32, "color": 5}, {"line": "####CC..####", "at": 2.64, "color": 6}, {"line": "##oo##CC..##", "at": 3.96, "color": 7}]},
    {"name": "Sidewinder", "color": 5, "line": "####S..S####", "follow": [{"line": "###..S##..##", "at": 1.32, "color": 6}, {"line": "#..S#CC##..#", "at": 2.64, "color": 7}, {"line": "###..S##..##", "at": 3.96, "color": 8}]},
    {"name": "Crosswind", "color": 6, "line": "##..^^##..##", "follow": [{"line": "###__..__###", "at": 1.32, "color": 7}, {"line": "####S..S####", "at": 2.64, "color": 8}, {"line": "###..^^..###", "at": 3.96, "color": 9}]},
    {"name": "Last exit", "color": 7, "line": "##S..S##CC##", "follow": [{"line": "####S..S####", "at": 1.32, "color": 8}, {"line": "##CC##..S###", "at": 2.64, "color": 9}, {"line": "####S..S####", "at": 3.96, "color": 0}, {"line": "###..S######", "at": 5.28, "color": 1}]}
  ];
  for (const entry of courses) for (const {line} of [entry,...(entry.follow||[])])
    if (line.length!==lanes || !/^[.o#XKDucbtTsSC_^]+$/.test(line)) throw Error('Ongeldig blokpatroon');
  const standard=courses.length;
  function geometry(line,rods=[],depth=.525) {
    const list=[];
    for (let i=0;i<lanes;i++) {
      const ch=line[i];
      if(ch==='.')continue;
      if(ch==='^'||ch==='_'){
        let j=i;
        while(line[j+1]===ch) j++;
        const y=ch==='_'?.70:1.84;
        list.push({x:(laneCenter(i)+laneCenter(j))/2, half:(j-i+1)*laneWidth/2+.03, bottom:y-.23,h:y+.23,depth:.23,bar:true});
        i=j;
        continue;
      }
      const n='ocsu'.includes(ch)?1:'XTK'.includes(ch)?3:2;
      for(let j=0;j<n;j++){
        const level=j+(ch==='u'?1:0);
        list.push({x:laneCenter(i),half:laneWidth/2-.012,bottom:level*1.28,h:(level+1)*1.28,depth:ch==='D'?1.05:depth,
          cracked:ch==='C'||('cbK'.includes(ch)&&j===0)||(ch==='t'&&j===1)||(ch==='T'&&j===2),
          steel:'sS'.includes(ch),spike:'sS'.includes(ch)&&j===n-1});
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
        half:(hi-lo+1)*laneWidth/2, bottom:center-.23,h:center+.23,depth:.23});
    }
    return list;
  }
  // Keep the return path clear during the last part of a backward jump.
  // The face is ~.12 s ahead of the center; schedule from the center.
  const holdPastRear=.40, fallTime=.17, life=(rear-start)/speed+holdPastRear+fallTime;
  const layouts=courses.map((row,i)=>[row,...(row.follow||[])].map((r,j)=>({
    i, color:r.color??row.color, parts:geometry(r.line,r.rods,r.depth), offset:j?r.at:0
  })));
  const openingSpec=courses.slice(0,5).map((r,i)=>[i,r.at]);
  // Timings after the observed opening are a difficulty progression for
  // Fred's Madness, not a reconstruction of the hidden in-game sequence.
  // Always keep the measured horizontal speed and observed geometry.
  const plan=(spec,duration)=>({duration,rows:spec.flatMap(([i,at])=>
    layouts[i].map(r=>({...r,at:at+r.offset}))).sort((a,b)=>a.at-b.at)});
  const opening=plan(openingSpec,17.65);
  // The two rods in the documented clip arrive as a pair.
  const mid=plan([[9,0],[7,3.7],[8,5.01],[5,8.35],[6,12.1]],16.9);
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
  const hard=sequence([10,11,15,12,17,13,18,5,9,14,16,29,25,30,26,31,32]);
  const expert=sequence([19,11,20,6,21,7,22,12,23,13,10,15,14,24,17,16,18,33,27,34,30,35,28,36,31,32,29]);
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
          z:start+speed*age,y:-10*Math.min(1,Math.max(0,(age-life+fallTime)/fallTime))});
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
    returnReach:3.85, returnTime:.44, returnMinAim:.64,
    underLead:.038, underMinY:-1.06, underStartY:-.73, underMinAim:.90,
    underBuffer:.040, underGrace:.42, releaseBuffer:.060, waitBuffer:.105,
    wallHopMinAim:.90, wallHopMaxVy:.64, wallHopContact:.035,
    wallHopMinGap:.25, wallHopMaxGap:.79, wallHopUp:6.65,
    returnPower:.60
  });
  const cooldown={punch:4,slide:9,shield:12,power:10,slap:8,ball:11,rewind:15,boost:10,invis:12,spin:9,shutdown:13};
  // Wind-up, end of contact, end of pose. The two sides use the same contact dimensions.
  const timing={punch:[.065,.205,.33],slap:[.042,.155,.25],slide:[.045,.425,.48],spin:[.065,.305,.44],shutdown:[.04,.17,.34]};
  // Project tuning, not official engine constants. Dive punch is a narrow
  // early, directed contact, not a buff for every jump or slide.
  const superContactEnd=.135;
  function superWindow(age,speed,tolerance=0) {
    return speed >= 6.7 && age >= Math.max(0,.025-tolerance) && age <= .170+tolerance;
  }
  function contact(a,b,kind='punch',superPunch=false) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),dy=Math.abs(a.y-b.y);
    if(b.fall||a.fall||b.y< -1.65||d<.001)return false;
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
  const rail={x:9.55, heights:[.65,1.6], end:11.55, radius:.13};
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
    return !!a.spikeReady && age>=.045 && age<=.19 && a.down>0 &&
      !a.fall && !a.hardLaunch && !a.disabled && !(a.cd.punch>0);
  }
  return {canRebound,physicsSteps,isDiveStrike,divePunchForce,superPunchForce,slapStun,roomClock,abilityRange,shutdownTime,slide,hazard,clutch,recovery,divePower,build,courses,standard,lanes,laneCenter,active,cooldown,timing,contact,blocksStrike,impact,punchDownTime,superWindow,superContactEnd,hitsRail,rail,cone,speed,life,rear,holdPastRear,fallTime};
});
