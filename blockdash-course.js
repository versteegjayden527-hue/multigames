/* Blockblast • arena data and contact rules shared by the browser and the party host. */
(function(root, build) {
  'use strict';
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Blockblast = api;
})(globalThis, function() {
  'use strict';
  // Classic only; layouts transcribed left-to-right from Jay's Classic recording.
  // Match timestamps and source stills are listed in the delivery notes.
  const build='classic-tricks-6', speed=4.35, rear=13.175, start=-15, lanes=12;
  const laneWidth=18/lanes, laneCenter=i=>(i+.5-lanes*.5)*laneWidth;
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
    ]}
  ];
  for (const entry of courses) for (const {line} of [entry,...(entry.follow||[])])
    if (line.length!==lanes || !/^[.o#XDucbtTsS_^]+$/.test(line)) throw Error('Ongeldig videopatroon');
  const standard=courses.length;
  function geometry(line) {
    const list=[];
    for (let i=0;i<lanes;i++) {
      const ch=line[i];
      if(ch==='.')continue;
      if(ch==='^'||ch==='_'){
        let j=i;
        while(line[j+1]===ch) j++;
        const y=ch==='_'?.63:1.55;
        list.push({x:(laneCenter(i)+laneCenter(j))/2, half:(j-i+1)*laneWidth/2+.03, bottom:y-.23,h:y+.23,depth:.23,bar:true});
        i=j;
        continue;
      }
      const n='ocsu'.includes(ch)?1:'XT'.includes(ch)?3:2;
      for(let j=0;j<n;j++){
        const level=j+(ch==='u'?1:0);
        list.push({x:laneCenter(i),half:laneWidth/2-.012,bottom:level*1.28,h:(level+1)*1.28,depth:ch==='D'?1.05:.525,
          cracked:('cb'.includes(ch)&&j===0)||(ch==='t'&&j===1)||(ch==='T'&&j===2),
          steel:'sS'.includes(ch),spike:'sS'.includes(ch)&&j===n-1});
      }
    }
    return list;
  }
  // Keep the return path clear during the last part of a backward jump.
  // The face is ~.12 s ahead of the center; schedule from the center.
  const holdPastRear=.40, fallTime=.17, life=(rear-start)/speed+holdPastRear+fallTime;
  const layouts=courses.map((row,i)=>[row,...(row.follow||[])].map((r,j)=>({
    i, color:row.color, parts:geometry(r.line), offset:j?r.at:0
  })));
  const openingSpec=courses.slice(0,5).map((r,i)=>[i,r.at]);
  // Timings after the observed opening are a difficulty progression for
  // Fred's Madness, not a reconstruction of the hidden in-game sequence.
  // Always keep the measured horizontal speed and observed geometry.
  const plan=(spec,duration)=>({duration,rows:spec.flatMap(([i,at])=>
    layouts[i].map(r=>({...r,at:at+r.offset}))).sort((a,b)=>a.at-b.at)});
  const opening=plan(openingSpec,17.65);
  const mid=plan([[1,0],[5,4.2],[4,8.1]],12.35);
  const hard=plan([[5,0],[6,4.05],[4,8.1]],12);
  const expert=plan([[6,0],[5,3.8],[4,7.15],[5,10.38]],13.50);
  const drills=layouts.map((_,i)=>plan([[i,0]],4.6));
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
  const cooldown={punch:7,slide:9,shield:12,power:10,slap:8,ball:11,rewind:15,boost:10,invis:12,spin:9,shutdown:13};
  // Wind-up, end of contact, end of pose. The two sides use the same contact dimensions.
  const timing={punch:[.083,.215,.33],slap:[.042,.155,.25],slide:[.045,.425,.48],spin:[.065,.305,.44],shutdown:[.04,.17,.34]};
  // Project tuning, not official engine constants. Dive punch is a narrow
  // early, directed contact, not a buff for every jump or slide.
  const superContactEnd=.135;
  function superWindow(age,speed,tolerance=0) {
    return speed >= 6.7 && age >= Math.max(0,.025-tolerance) && age <= .170+tolerance;
  }
  function contact(a,b,kind='punch',superPunch=false) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),dy=Math.abs(a.y-b.y);
    if(b.fall||a.fall||b.y< -1.65||d<.001)return false;
    if(kind==='spin'||kind==='shutdown'||kind==='shield')return d<=(kind==='spin'?1.85:kind==='shield'?1.6:2.4)&&dy<1.1;
    const reach=kind==='slap'?1.65:kind==='slide'?1.6:superPunch?1.55:1.65;
    const arc=kind==='slap'?65:kind==='slide'?45:superPunch?20:32;
    return d<=reach&&dy<(kind==='slide'?.65:superPunch?.76:1.05)&&(dx*Math.sin(a.dir)+dz*Math.cos(a.dir))/d>=Math.cos(arc*Math.PI/180);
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
  function impact(a,b,kind,superPunch=false,high=false) {
    const angle=['spin','shield'].includes(kind)?Math.atan2(b.x-a.x,b.z-a.z):a.dir;
    const [force,up,stun]=kind==='shield'?[5,2,.22]:kind==='spin'?[8,4,.46]:kind==='slide'?[8,2.4,.51]:kind==='slap'?[8.5,3.8,.4]:superPunch?[14.5,high?7.2:3.4,.72]:[9.5,4.7,.46];
    return {dx:Math.sin(angle),dz:Math.cos(angle),force,up,stun,superPunch};
  }
  return {build,courses,standard,lanes,laneCenter,active,cooldown,timing,contact,blocksStrike,impact,superWindow,superContactEnd,speed,life,rear,holdPastRear,fallTime};
});
