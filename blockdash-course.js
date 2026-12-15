/* Blockblast • arena data and contact rules shared by the browser and the party host. */
(function(root, build) {
  'use strict';
  const api = build();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Blockblast = api;
})(globalThis, function() {
  'use strict';
  // Each line spans nine lanes. Underscore and caret denote low and high beams.
  // . = gap, o = step, # = double, X = triple, D = deep, u = canopy,
  // c/b/t = cracked low/bottom/top, T = cracked third tier, s/S = spikes.
  const speed=4.35, rear=13.175, start=-15;
  const courses = [];
  function track(name, ...lines) {
    const rows = [];
    let at = 0;
    for (const spec of lines) {
      if (typeof spec === 'number') { at += spec === .25 ? 1.05 / speed : spec; continue; }
      if (!/^[.o#XDucbtTsS_^]{9}$/.test(spec)) throw Error('Blockblast ' + name + ' ' + spec);
      rows.push({line:spec, at});
    }
    courses.push({name,rows});
  }
  // Fundamentals. Lanes line up across consecutive formations.
  track('Stapstenen', 'oo.oo.o..');
  track('Dubbele poort', '##..##..#');
  track('Drempel', 'ooooooooo');
  track('Zijpad', 'o..####.o');
  track('Breuklijn', '#cb###bc#');
  track('Horden', '##_____##');
  track('Onderdoor', '#^^^.^^^#');
  track('Wisselstrook', '#..#oo#..', 1.9, 'oo#..#..o');
  track('Traptreden', 'X#oo.o##X');
  track('Sluis', '##c###c##', 1.75, 'o..o#o..o');
  // Alternating jump and dive lines.
  track('Tunnel', '##uu#uu##');
  track('Tweesprong', 'DD..DDD.D', 1.65, '#oo##.oo#');
  track('Hoge breuk', 'X#t#o#t#X');
  track('Binnenbocht', 'oo.##.ooo', .25,'...##....', .25,'...##....', .25,'...##....');
  track('Dubbel ritme', 's__o#o__s', 1.55, '#.##o##.#');
  track('Sluiproute', 'SSb#u#bSS');
  track('Kruispunt', '.##...##.', 1.45, 'oo..#..oo', 1.45, '#..oo#..#');
  track('Schuine trap', 'o.##XX###', .65,'...o.###.', .7,'.....oo#.');
  track('Buitenom', 'oSS#t#SSo', 1.8, '.^^#.#^^.');
  track('Tandwielen', 's#o#s#o#s');
  // Groups with straight continuous arms have 1.05 units between tile centres.
  track('Haak links', '##.##o###', .25,'##.......', .25,'##.......', .25,'#b.......', 1.25,'SS#..#oSS');
  track('Vork', '##.###.##', .25,'...#.#...', .25,'...#.#...', .25,'...b.b...', 1.5,'o__#.#__o');
  track('Hangbrug', 'Xuub#buuX', 1.25,'#..oso..#');
  track('Zigzag', '##.##o###', 1.15,'#oo#.###o', 1.15,'###o##.##');
  track('Hoge vensters', 'XTXToTXTX', 1.8, '#b#..#b##');
  track('Breekpunt', 'S#b#S#b#S', 1.6,'oo##.##oo');
  track('Dubbele balk', '##^^#^^##', 1.6,'#___o___#');
  track('Kantelen', 'DD.DDD.DD', 1.55,'So#o.o#oS');
  track('Schaar', '##.###.##', .25,'##.....##', .25,'.#.....#.', .25,'.b.....b.', 1.2,'##oo#oo##');
  track('Snelle lijn', '##b#o#b##', 1.15,'#.###o#.#', 1.15,'s__#.#__s');
  // Expert variations. The sequence repeats mirrored after the last group.
  track('Drietand','SSo#.#oSS',.25,'.#..#..#.',.25,'.#..#..#.',.25,'.b..b..b.',1.3,'##.ooo.##');
  track('Afslag rechts','###o##.##',.25,'.......##',.25,'.......##',.25,'.......b#',1.25,'SSo#..#SS');
  track('Hoge golven','X#tXX#o#X',1.45,'#o#SS#..#',1.22,'#.__o__.#');
  track('Rits','##.##.###',1.05,'###..##.#',1.05,'##o##.###',1.1,'#..##oo##');
  track('Spleet','SbS#u#SbS',1.4,'DoDo.oDoD');
  track('Lage doorgang','X^^XbX^^X',1.4,'#oo###oo#',1.15,'##.###.##');
  track('Buitenbocht','o##XXX##o',.25,'..#...#..',.25,'..#...#..',.25,'..b...b..',1.25,'#o#o#o#o#');
  track('Pieken','S#s#o#s#S',1.3,'###.#.###',1.1,'s__#b#__s');
  track('Splitsing','DD.D#D.DD',1.45,'#..XX#oo#',1.12,'ooo##b#.#');
  track('Finale','X#o###o#X',1.1,'#..#b#..#',1.25,'S#__o__#S',1.35,'##b#.#b##');
  const standard = courses.length;
  track('Randclutch', '##.XXX.##');
  track('Wallhop', 'XXTTTTTXX');
  track('Lage duik', '##bbbbb##');
  track('Spike-sprong', 'oosssssoo');
  track('Hoge randduik', '###XtX###');
  track('Lage randduik', '###XbX###');
  track('Om de hoek', '##..X..##');
  function geometry(line) {
    const list=[];
    for (let i=0;i<9;i++) {
      const ch=line[i];
      if(ch==='.')continue;
      if(ch==='^'||ch==='_'){
        let j=i;
        while(line[j+1]===ch) j++;
        const y=ch==='_'?.63:1.55;
        list.push({x:-8+i+j, half:j-i+1+.03, bottom:y-.23,h:y+.23,depth:.23,bar:true});
        i=j;
        continue;
      }
      const n='ocsu'.includes(ch)?1:'XT'.includes(ch)?3:2;
      for(let j=0;j<n;j++){
        const level=j+(ch==='u'?1:0);
        list.push({x:-8+2*i,half:.98,bottom:level*1.28,h:(level+1)*1.28,depth:ch==='D'?1.05:.525,
          cracked:('cb'.includes(ch)&&j===0)||(ch==='t'&&j===1)||(ch==='T'&&j===2),
          steel:'sS'.includes(ch),spike:'sS'.includes(ch)&&j===n-1});
      }
    }
    return list;
  }
  const life=(rear-start)/speed+.49;
  function schedule(indices,practice=false){
    const events=[];
    let duration=0;
    for(const i of indices){
      const rows=courses[i].rows;
      for(const row of rows){
        events.push({course:i,at:duration+row.at,parts:geometry(row.line),reverse:geometry([...row.line].reverse().join(''))});
      }
      duration+=rows[rows.length-1].at + (practice?4.6:i<10?4.6:i<20?4.15:i<30?3.7:3.25);
    }
    return {duration,events};
  }
  const opening=schedule(Array.from({length:standard},(_,i)=>i));
  const endless=schedule([33,23,31,34,21,36,26,38,28,30,35,27,32,37,29,39]);
  const drills=courses.map((_,i)=>schedule([i],true));
  // Only enumerate the live interval, including on late joins and background-tab resumes.
  function active(t,practice=-1){
    const result=[];
    const first=drills[practice]||opening, cycle=drills[practice]||endless;
    const min=t-life;
    const add=(plan,offset,base,mirror)=>{
      for(let i=0;i<plan.events.length;i++){
        const e=plan.events[i],born=offset+e.at;
        if(born>t)break;
        if(born<=min)continue;
        const age=t-born;
        result.push({id:base+i,born,course:e.course,parts:mirror?e.reverse:e.parts,
          z:start+speed*age,y:-10*Math.min(1,Math.max(0,(age-life+.18)/.18))**2});
      }
    };
    if(min<first.duration)add(first,0,0,false);
    for(let i=Math.max(0,Math.floor((min-first.duration)/cycle.duration));first.duration+i*cycle.duration<=t;i++){
      add(cycle,first.duration+i*cycle.duration,first.events.length+i*cycle.events.length,!drills[practice]&&i%2===0);
    }
    return result;
  }
  const cooldown={punch:7,slide:9,shield:12,power:10,slap:8,ball:11,rewind:15,boost:10,invis:12,spin:9,shutdown:13};
  // Wind-up, end of contact, end of pose. The two sides use the same contact dimensions.
  const timing={punch:[.083,.215,.33],slap:[.042,.155,.25],slide:[.045,.425,.48],spin:[.065,.305,.44],shutdown:[.04,.17,.34]};
  function contact(a,b,kind='punch',superPunch=false) {
    const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),dy=Math.abs(a.y-b.y);
    if(b.fall||a.fall||b.y< -1.65||d<.001)return false;
    if(kind==='spin'||kind==='shutdown'||kind==='shield')return d<=(kind==='spin'?1.85:kind==='shield'?1.6:2.4)&&dy<1.1;
    const reach=kind==='slap'?1.65:kind==='slide'?1.6:superPunch?2.05:1.70;
    const arc=kind==='slap'?65:kind==='slide'?45:superPunch?34:32;
    return d<=reach&&dy<(kind==='slide'?.65:1.05)&&(dx*Math.sin(a.dir)+dz*Math.cos(a.dir))/d>=Math.cos(arc*Math.PI/180);
  }
  function impact(a,b,kind,superPunch=false,high=false) {
    const angle=['spin','shield'].includes(kind)?Math.atan2(b.x-a.x,b.z-a.z):a.dir;
    const [force,up,stun]=kind==='shield'?[5,2,.22]:kind==='spin'?[8,4,.46]:kind==='slide'?[8,2.4,.51]:kind==='slap'?[8.5,3.8,.4]:superPunch?[14.5,high?7.2:3.4,.72]:[9.5,4.7,.46];
    return {dx:Math.sin(angle),dz:Math.cos(angle),force,up,stun,superPunch};
  }
  return {courses,standard,active,cooldown,timing,contact,impact,speed,life,rear};
});
