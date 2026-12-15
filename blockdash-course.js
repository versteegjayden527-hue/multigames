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
  const build='classic-precision-2', speed=4.35, rear=13.175, start=-15, lanes=12;
  const laneWidth=18/lanes, laneCenter=i=>(i+.5-lanes*.5)*laneWidth;
  const courses=[
    {name:'Blauw 1', line:'###oo..oo##t', color:0, at:0},
    {name:'Blauw 2', line:'##..####..tt', color:0, at:1.35},
    {name:'Geel 1', line:'###oo..oot##', color:1, at:6.01},
    {name:'Geel 2', line:'##..####..t#', color:1, at:7.33},
    {name:'Roze', line:'##.t.bb.#.##', color:2, at:11.95}
  ];
  for (const {line} of courses) if (line.length!==lanes || !/^[.o#XDucbtTsS_^]+$/.test(line)) throw Error('Ongeldig videopatroon');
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
  // Release the block shortly after it passes the rear edge so a normal
  // inward dive can use the space. The shrinking face stays synchronized.
  const holdPastRear=.31, fallTime=.18, life=(rear-start)/speed+holdPastRear+fallTime;
  const layouts=courses.map((row,i)=>({...row,i,parts:geometry(row.line)}));
  // Keep the five recorded rows intact. Precompute the ramp so late joins
  // reconstruct the same events without iterating through the whole round.
  const rounds=[];
  let end=0;
  for(let n=0;n<=10;n++){
    const f=n/10, offsets=[0];
    for(let i=1;i<layouts.length;i++){
      const gap=layouts[i].at-layouts[i-1].at;
      offsets.push(offsets[i-1]+gap*(1-f)+(gap<2?1.18:1.75)*f);
    }
    const length=offsets[4]+5.70-3.85*f;
    rounds.push({start:end,offsets,length});
    end+=length;
  }
  const last=rounds[10];
  function active(t,practice=-1){
    if (!Number.isFinite(t) || t<0) return [];
    const result=[], min=t-life;
    function add(row,born,id){
      if(born>t||born<=min)return;
      const age=t-born;
      result.push({id,born,course:row.i,color:row.color,parts:row.parts,
        z:start+speed*age,y:-10*Math.min(1,Math.max(0,(age-life+fallTime)/fallTime))**2});
    }
    if(layouts[practice]){
      for(let k=Math.max(0,Math.floor(min/4.6));k*4.6<=t;k++) add(layouts[practice],k*4.6,k);
    }else{
      const k0=min<last.start?0:10+Math.floor((min-last.start)/last.length);
      for(let k=k0;;k++){
        const r=rounds[k]||last, at=r.start+Math.max(0,k-10)*last.length;
        if(at>t)break;
        if(at+r.length>min)layouts.forEach((row,i)=>add(row,at+r.offsets[i],k*layouts.length+i));
      }
    }
    return result;
  }
  function preciseHit(a,b){
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);
    return d>.05 && d<=1.55 && Math.abs(a.y-b.y)<.86 &&
      dx*Math.sin(a.dir)+dz*Math.cos(a.dir)>=d*Math.cos(Math.PI/12);
  }
  function divePunch(elapsed,speed,alignment){
    return elapsed>=.075-1e-6 && elapsed<.135 && speed>=7 && alignment>=.965;
  }
  const cooldown={punch:7,slide:9,shield:12,power:10,slap:8,ball:11,rewind:15,boost:10,invis:12,spin:9,shutdown:13};
  // Wind-up, end of contact, end of pose. The two sides use the same contact dimensions.
  const timing={punch:[.083,.215,.33],slap:[.042,.155,.25],slide:[.045,.425,.48],spin:[.065,.305,.44],shutdown:[.04,.17,.34]};
  function contact(a,b,kind='punch',superPunch=false) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),dy=Math.abs(a.y-b.y);
    if(b.fall||a.fall||b.y< -1.65||d<.001)return false;
    if(kind==='spin'||kind==='shutdown'||kind==='shield')return d<=(kind==='spin'?1.85:kind==='shield'?1.6:2.4)&&dy<1.1;
    const reach=kind==='slap'?1.65:kind==='slide'?1.6:1.70;
    const arc=kind==='slap'?65:kind==='slide'?45:32;
    return d<=reach&&dy<(kind==='slide'?.65:1.05)&&(dx*Math.sin(a.dir)+dz*Math.cos(a.dir))/d>=Math.cos(arc*Math.PI/180);
  }
  function impact(a,b,kind,superPunch=false,high=false) {
    const angle=['spin','shield'].includes(kind)?Math.atan2(b.x-a.x,b.z-a.z):a.dir;
    const [force,up,stun]=kind==='shield'?[5,2,.22]:kind==='spin'?[8,4,.46]:kind==='slide'?[8,2.4,.51]:kind==='slap'?[8.5,3.8,.4]:superPunch?[14.5,high?7.2:3.4,.72]:[9.5,4.7,.46];
    return {dx:Math.sin(angle),dz:Math.cos(angle),force,up,stun,superPunch};
  }
  return {preciseHit,divePunch,build,courses,standard,lanes,laneCenter,active,cooldown,timing,contact,impact,speed,life,rear};
});
