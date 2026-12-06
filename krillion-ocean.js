// The sprite, threshold lines and depth counter share one world coordinate in metres.
function createDiveScene(canvas, counter, tierName) {
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const bands = [[10,'#e1edf4'],[30,'#80e8c6'],[60,'#83caff'],[85,'#d7adff'],[100,'#ffda79']];
  const rows = ['..............pp..p','.............p...p','...........pp..pp','......rrrrppppp','....rppphhhpppr','...rpphhhpppwbr','...rpppppppppr','....rrppprrrr','......rpppr','.......rppr','......rpppr','....rrpppr','...rppprr','..prrr'];
  function makeSprite(colors, pixels=rows){const sprite=document.createElement('canvas');sprite.width=19;sprite.height=16;const ink=sprite.getContext('2d');pixels.forEach((row,y)=>[...row].forEach((pixel,x)=>{if(colors[pixel]){ink.fillStyle=colors[pixel];ink.fillRect(x,y,1,1);}}));return sprite;}
  const sprite=makeSprite({p:'#fa5793',r:'#ab315f',h:'#ff99bb',w:'#fff4f7',b:'#17283c'});
  const goldSprite=makeSprite({p:'#ffcc37',r:'#a66a15',h:'#fff1a0',w:'#fffdf0',b:'#39280a'});
  // A deliberately non-anatomical, novelty silicone-toy silhouette for the adult pack.
  const toyRows=['.......rrr','......rpppr','.....rphhppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rphpppr','.....rpppppr','....rpppppppr','...rrrrrrrrrrr'];
  const toySprite=makeSprite({p:'#ba66de',r:'#69378c',h:'#e6b5fb'},toyRows);
  const goldToySprite=makeSprite({p:'#ffcc37',r:'#a66a15',h:'#fff1a0'},toyRows);
  let adult=false, golden=false, mystery=false;
  function duration(points){return ({0:600,10:3000,30:3150,60:3300,85:3500,100:3750}[points]??3000);}
  function drawRush(raw,points){
    const strength=Math.sin(Math.PI*clamp(raw,0,1))*(points===100?.93:.72);
    if(strength<=0)return;
    const radius=Math.max(w,h)*.79;
    const veil=ctx.createRadialGradient(w*.5,h*.49,Math.min(w,h)*.14,w*.5,h*.49,radius);
    veil.addColorStop(0,'rgba(0,4,18,0)');veil.addColorStop(.45,'rgba(0,4,18,'+(strength*.14)+')');veil.addColorStop(1,'rgba(0,4,18,'+(strength*.91)+')');
    ctx.fillStyle=veil;ctx.fillRect(0,0,w,h);
    ctx.save();ctx.globalAlpha=strength*.48;ctx.fillStyle=points===100?'#ffda79':'#c6adff';
    const nMax=points===100?42:27;
    for(let n=0;n<nMax;n++){
      const x=wrap(n*173.7,w), edge=Math.abs(x-w*.5)/(w*.5);
      if(edge<.37)continue;
      const length=(12+n%7*7)*strength*(.55+edge);
      const y=wrap(n*83-raw*(points===100?2400:1850),h+length)-length;
      ctx.fillRect(Math.round(x),Math.round(y),n%6===0?2:1,Math.max(1,length));
    }
    ctx.restore();
  }
  function setGolden(value){golden=value;document.documentElement.classList.toggle('golden-krill',golden);}
  let from=0,target=0,shown=0,start=0,score=null,answer="",active=false,last=-1,ready=false;
  let w=1,h=1,frame=0,position=.045,origin=.045,destination=.045,turn=0;
  let onLanded=null;
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const ease=n=>n*n*(3-2*n);
  const wrap=(v,m)=>((v%m)+m)%m;
  const mix=(a,b,t)=>a+(b-a)*t;
  const oceanPalettes={classic:[[92,166,196],[54,122,161],[25,78,112],[14,48,73]],arctic:[[150,202,218],[88,155,181],[37,93,125],[16,52,80]],tropical:[[73,196,171],[32,144,142],[18,82,100],[9,44,66]],volcanic:[[111,127,164],[74,79,130],[42,50,91],[23,28,58]]};
  let oceanTheme='classic';
  const mixColor=(from,to,t)=>'rgb('+from.map((v,i)=>Math.round(mix(v,to[i],t))).join(',')+')';
  function schedule(){if(!frame&&!document.hidden)frame=requestAnimationFrame(draw);}
  function resize(){
    w=Math.max(1,canvas.clientWidth);h=Math.max(1,canvas.clientHeight);
    const dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=Math.round(w*dpr);canvas.height=Math.round(h*dpr);
    ctx.setTransform(canvas.width/w,0,0,canvas.height/h,0,0);schedule();
  }
  new ResizeObserver(resize).observe(canvas);
  function fish(x,y,s,dir){
    ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.scale(dir,1);
    ctx.fillRect(-s*2,-s,s*4,s*2);ctx.fillRect(-s,-s*2,s*2,s*4);
    ctx.fillRect(-s*3,-s*2,s,s*4);ctx.restore();
  }
  function bubble(x,y,r,alpha){
    ctx.globalAlpha=alpha;ctx.strokeStyle='#a2d0e0';ctx.lineWidth=1;
    ctx.beginPath();ctx.arc(Math.round(x),Math.round(y),r,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;
  }
  // Deep-water haze grows beyond the twilight zone and keeps increasing in the abyss.
  function drawDeepMist(surface,depth,t){
    const strength=ease(clamp((depth-450)/6550,0,1));
    if(strength<=0)return;
    const top=clamp(surface,0,h);
    if(top>=h)return;
    ctx.save();ctx.beginPath();ctx.rect(0,top,w,h-top);ctx.clip();
    const haze=ctx.createLinearGradient(0,top,0,h);
    haze.addColorStop(0,'rgba(9,24,39,'+(strength*.08)+')');
    haze.addColorStop(.55,'rgba(13,30,46,'+(strength*.22)+')');
    haze.addColorStop(1,'rgba(3,12,25,'+(strength*.58)+')');
    ctx.fillStyle=haze;ctx.fillRect(0,top,w,h-top);
    // Soft drifting banks: low contrast, no flashing, no expensive canvas filters.
    for(let n=0;n<4;n++){
      const x=w*(.12+n*.26)+Math.sin(t*.12+n*2.4)*w*.12;
      const y=top+(h-top)*(.24+n*.19)+Math.sin(t*.09+n)*h*.06;
      const r=Math.max(w*.42,h*.32);
      const cloud=ctx.createRadialGradient(x,y,0,x,y,r);
      cloud.addColorStop(0,'rgba(29,48,66,'+(strength*.16)+')');
      cloud.addColorStop(.52,'rgba(17,35,53,'+(strength*.08)+')');
      cloud.addColorStop(1,'rgba(17,35,53,0)');
      ctx.fillStyle=cloud;ctx.fillRect(0,top,w,h-top);
    }
    ctx.restore();
  }
  function rarityGlow(x,y,r,points,depth,raw){
    if(points<60)return;
    const rgb=points===100?'255,205,64':points===85?'184,117,255':'79,179,255';
    const intensity=(points===100?.43:points===85?.34:.24)*(.65+.35*ease(clamp(depth/2600,0,1)));
    const appear=ease(clamp(raw/.24,0,1));
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,'rgba('+rgb+','+(intensity*appear)+')');
    glow.addColorStop(.35,'rgba('+rgb+','+(intensity*appear*.62)+')');
    glow.addColorStop(1,'rgba('+rgb+',0)');
    ctx.save();ctx.fillStyle=glow;ctx.fillRect(x-r,y-r,r*2,r*2);ctx.restore();
  }
  function draw(now){
    frame=0;const still=motion.matches;
    const raw=score===null?1:still?1:clamp((now-start)/duration(score),0,1);
    // Answer card leaves first; the camera then accelerates and gently brakes.
    const u=clamp((raw-.075)/.87,0,1);
    const progress=score>=85 ? (u<.36? .36*Math.pow(u/.36,1.8):.36+.64*(1-Math.pow(1-(u-.36)/.64,2))) : ease(u);
    shown=from+(target-from)*progress;
    if(Math.round(shown)!==last){last=Math.round(shown);counter.textContent=last+' m';}
    const t=still?0:now/1000, anchor=h*.49;
    const scale=clamp(h/260,1.15,3.8);
    const surface=h*.17-shown*scale;
    const concealed=mystery&&score!==null&&!ready&&raw<1;
    if(score===100&&raw>=1&&!golden)setGolden(true);
    const depthShade=clamp(shown/2600,0,1);
    const abyssShade=Math.pow(depthShade,1.45);
    const palette=oceanPalettes[oceanTheme];
    const bg=ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,mixColor(palette[0],[4,10,18],abyssShade*.92));
    bg.addColorStop(.28,mixColor(palette[1],[3,11,22],abyssShade*.96));
    bg.addColorStop(.7,mixColor(palette[2],[2,9,20],abyssShade));
    bg.addColorStop(1,mixColor(palette[3],[1,6,14],Math.min(1,abyssShade*1.1)));
    ctx.fillStyle=bg;ctx.fillRect(0,0,w,h);
    const waterShadow=ctx.createLinearGradient(0,0,0,h);
    waterShadow.addColorStop(0,'rgba(0,10,24,'+(0.06+abyssShade*0.24)+')');
    waterShadow.addColorStop(.55,'rgba(0,8,22,'+(0.14+abyssShade*0.34)+')');
    waterShadow.addColorStop(1,'rgba(0,4,16,'+(0.26+abyssShade*0.50)+')');
    ctx.fillStyle=waterShadow;ctx.fillRect(0,0,w,h);
    // Two subdued horizontal bands, like the footage, with stronger darkness at depth.
    for(let n=0;n<3;n++){
      ctx.fillStyle=n%2
        ? 'rgba(4,18,34,'+(0.12+abyssShade*0.14)+')'
        : 'rgba(146,210,222,'+(0.05*(1-depthShade))+')';
      ctx.fillRect(0,wrap(n*h*.32-shown*scale*.3,h),w,h*.13);
    }
    if(surface>-5){
      const sky=ctx.createLinearGradient(0,0,0,Math.max(1,surface));
      sky.addColorStop(0,mixColor([225,239,241],[35,55,70],abyssShade*.78));
      sky.addColorStop(1,mixColor([184,213,223],[16,31,44],abyssShade*.88));
      ctx.fillStyle=sky;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);
      for(let x=w;x>=-8;x-=8)ctx.lineTo(x,surface+2.3*Math.sin(x/90+t*.65));
      ctx.closePath();ctx.fill();
      ctx.save();ctx.translate(Math.round(w*.29),Math.round(surface+Math.sin(t*1.4)*2));ctx.rotate(Math.sin(t*.8)*.025);
      const s=clamp(w/1000,.65,1.25);ctx.scale(s,s);
      ctx.fillStyle='#192d40';ctx.fillRect(-33,-9,65,5);ctx.fillRect(-26,-4,52,5);ctx.fillRect(-17,1,34,4);
      ctx.fillRect(-14,-18,23,9);ctx.fillRect(2,-40,2,23);
      ctx.fillStyle='#dd4c83';ctx.fillRect(-12,-39,14,7);
      ctx.fillStyle='#86a8b7';ctx.fillRect(-11,-15,6,4);ctx.fillRect(-1,-15,6,4);
      if(adult){ctx.strokeStyle='#c2a581';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-21,-10);ctx.lineTo(0,-23);ctx.stroke();}
      ctx.restore();
    }
    for(let n=0;n<22;n++){
      const dir=n%2?1:-1,s=n%5===0?1.8:1;
      const x=wrap(n*173+dir*t*(5+n%4),w+40)-20;
      const y=wrap(n*127-shown*scale*.27,h+60)-30;
      if(y<surface+14)continue;
      ctx.fillStyle=n%3
        ? 'rgba(7,31,52,'+(0.20+abyssShade*0.36)+')'
        : 'rgba(16,43,67,'+(0.32+abyssShade*0.38)+')';
      fish(x,y,s,dir);
    }
    for(let n=0;n<55;n++){
      const x=wrap(n*181+Math.sin(t*.4+n)*6,w+12);
      const y=wrap(n*97-t*(3+n%4)-shown*scale*.5,h+20)-10;
      if(y<surface+8)continue;
      ctx.fillStyle='rgba(185,232,239,'+(0.14*(1-depthShade)+0.04)+')';ctx.fillRect(Math.round(x),Math.round(y),1.5,1.5);
      if(n%9===0)bubble(x,y,1.5,0.10*(1-depthShade)+0.04);
    }
    // Depth-specific marine life silhouettes, softly drifting in the background.
    if(!adult){
      const zone=shown<200?0:shown<1000?1:shown<4000?2:shown<6000?3:4;
      for(let n=0;n<3;n++){
        const x=wrap(n*w*.34+t*(zone===0?17:7),w+130)-65,y=h*(.25+n*.23)+Math.sin(t*.7+n)*12;
        if(y<surface+22)continue;
        ctx.save();ctx.translate(x,y);ctx.globalAlpha=.22;ctx.fillStyle=zone>=2?'#638fa9':'#092d46';ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=1.5;
        if(zone===0){ctx.beginPath();ctx.ellipse(0,0,27,7,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(-20,0);ctx.lineTo(-38,-12);ctx.lineTo(-38,12);ctx.closePath();ctx.fill();ctx.beginPath();ctx.moveTo(-4,-5);ctx.lineTo(3,-18);ctx.lineTo(12,-5);ctx.fill();}
        else if(zone===1||zone===3){ctx.beginPath();ctx.ellipse(0,0,13,9,0,Math.PI,0);ctx.fill();for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(j*5,0);ctx.quadraticCurveTo(j*5+Math.sin(t+j)*8,13,j*5,26);ctx.stroke();}}
        else{fish(0,0,3,1);ctx.beginPath();ctx.moveTo(6,-6);ctx.quadraticCurveTo(10,-21,20,-16);ctx.stroke();ctx.fillStyle='#a1d8df';ctx.fillRect(18,-18,3,3);}
        ctx.restore();
      }
      if(shown>=1000){ctx.save();ctx.fillStyle='rgba(6,15,28,.32)';ctx.beginPath();ctx.moveTo(0,h);for(let n=0;n<=12;n++)ctx.lineTo(w*n/12,h*(.92-.07*Math.sin(n*2.7+zone)));ctx.lineTo(w,h);ctx.fill();ctx.restore();}
    }
    if(shown>4000){ctx.save();ctx.globalAlpha=.12+.05*Math.sin(t*.5);ctx.translate(w*.5+Math.sin(t*.2)*w*.15,h*.68);ctx.fillStyle='#7792ae';ctx.beginPath();ctx.ellipse(0,0,w*.26,h*.10,0,0,Math.PI*2);ctx.fill();ctx.beginPath();ctx.moveTo(-w*.22,0);ctx.lineTo(-w*.39,-h*.13);ctx.lineTo(-w*.36,h*.13);ctx.closePath();ctx.fill();ctx.fillStyle='#a1c9e8';ctx.fillRect(w*.17,-h*.028,3,3);ctx.restore();}drawDeepMist(surface,shown,t);
    const abyssVignette=ctx.createRadialGradient(w*.5,h*.43,Math.min(w,h)*.16,w*.5,h*.55,Math.max(w,h)*.82);
    abyssVignette.addColorStop(0,'rgba(0,0,0,0)');
    abyssVignette.addColorStop(.66,'rgba(0,0,0,'+(abyssShade*0.16)+')');
    abyssVignette.addColorStop(1,'rgba(0,0,0,'+(0.12+abyssShade*0.46)+')');
    ctx.fillStyle=abyssVignette;ctx.fillRect(0,0,w,h);
    if(active){
      if(score>=85&&!ready&&!still&&!concealed)drawRush(raw,score);
      const phase=still?1:ease(clamp((now-turn)/680,0,1));
      position=origin+(destination-origin)*phase;
      let x=w*position,y=anchor+(score===null?Math.sin(t*1.7)*3:0);
      const color=bands.find(b=>b[0]===score)?.[1]||'#dce7ed';
      if(score!==null&&score>0&&!ready){
        // Position of each boundary corresponds to the actual points earned.
        ctx.font='600 11px monospace';ctx.textAlign='right';
        const left=Math.max(12,w*.15),right=w-left;
        for(const [points,c] of (concealed?[]:bands)){
          const yy=anchor+(from+points*10-shown)*scale;
          if(yy<12||yy>h-8)continue;
          const reached=points<=score&&shown>=from+points*10-1;
          ctx.globalAlpha=reached?.86:.22;ctx.strokeStyle=c;ctx.fillStyle=c;
          ctx.setLineDash(reached?[]:[2,4]);ctx.beginPath();ctx.moveTo(left,yy);ctx.lineTo(right,yy);ctx.stroke();
          ctx.fillText(tierName(points).toUpperCase()+' · '+points+' PTS',right-6,yy-7,Math.max(100,w*.38));
        }
        ctx.setLineDash([]);ctx.globalAlpha=1;
        // The small dark answer tag travels through the water with the krill.
        const enter=ease(clamp(raw/.22,0,1));
        const tagX=w*.5,tagY=anchor+(h*.30-anchor)*(1-enter)+Math.sin(raw*Math.PI*4)*6;
        if(!concealed)rarityGlow(tagX,tagY,clamp(w*.24,74,210),score,shown,raw);
        ctx.save();ctx.translate(tagX,tagY);ctx.rotate(still?0:Math.sin(raw*Math.PI*4)*.19);
        ctx.font='bold '+clamp(w/65,11,16)+'px monospace';ctx.textAlign='center';
        const text=String(answer||'').toUpperCase();
        const tw=Math.min(w*.72,Math.max(94,ctx.measureText(text).width+26));
        if(score>=60&&!concealed){ctx.save();ctx.shadowColor=color;ctx.shadowBlur=still?0:score===100?18:score===85?12:7;ctx.strokeStyle=color;ctx.lineWidth=1;ctx.strokeRect(-tw/2-1,-14,tw+2,28);ctx.restore();}
        ctx.fillStyle='#0c2036';ctx.fillRect(-tw/2,-13,tw,26);
        ctx.fillStyle='#152e47';ctx.fillRect(-tw/2+3,-16,tw-6,3);ctx.fillRect(-tw/2+3,13,tw-6,3);
        ctx.fillStyle='#d9e8f2';ctx.fillText('“'+text+'”',0,4,tw-12);
        ctx.restore();
        x=tagX+tw*.49+3;y=tagY-13;
        const count=concealed?14:score===100?46:score===85?34:score===60?26:score===30?20:14;
        for(let n=0;n<count;n++){
          const age=wrap(raw*2.7+n/count,1);
          const bx=tagX+Math.sin(n*2.4+age*2)*(14+age*45);
          const by=tagY-5-age*(40+score*.35);
          bubble(bx,by,1+age*2.5,Math.sin(age*Math.PI)*.52);
          if(!concealed&&score>=60&&n%4===0){ctx.globalAlpha=Math.sin(age*Math.PI)*.65;ctx.fillStyle=color;ctx.fillRect(bx,by,2,2);ctx.globalAlpha=1;}
        }
        if(!concealed&&score>=85&&raw>.70){const p=clamp((raw-.70)/.30,0,1);ctx.globalAlpha=(1-p)*.45;ctx.strokeStyle=color;ctx.beginPath();ctx.arc(tagX,tagY,12+p*75,0,Math.PI*2);ctx.stroke();ctx.globalAlpha=1;}
      }
      if(ready){x=w*.28;y=h*.31+Math.sin(t*1.7)*3;}
      const size=clamp(w/45,19,30);
      const angle=still?0:score!==null&&!ready?.18*Math.sin(raw*Math.PI*4):.08*Math.sin(t*2);
      if(adult){
        // The fishing line enters from above the viewport as the boat moves out of view.
        const attachX=x-size*.04+Math.sin(angle)*size*.38,attachY=y-size*.38;
        ctx.save();ctx.strokeStyle=golden?'#ffda7990':'#b3c9d5a0';ctx.lineWidth=1;
        ctx.beginPath();ctx.moveTo(surface>-5?w*.29:Math.max(10,w*.18),Math.max(-8,surface-23));
        ctx.quadraticCurveTo(attachX-18,(Math.max(-8,surface-23)+attachY)/2,attachX,attachY);ctx.stroke();
        ctx.restore();
      }
      if(shown>1800&&!adult){const r=Math.min(w*.30,140),lamp=ctx.createRadialGradient(x,y,0,x,y,r);lamp.addColorStop(0,'rgba(151,216,230,.23)');lamp.addColorStop(1,'rgba(151,216,230,0)');ctx.fillStyle=lamp;ctx.fillRect(x-r,y-r,r*2,r*2);}
      const glowPoints=golden?100:concealed?0:score??0;
      rarityGlow(x,y,size*(glowPoints===100?3.5:glowPoints===85?2.9:2.4),glowPoints,shown,golden?1:raw);
      ctx.save();ctx.translate(Math.round(x),Math.round(y));ctx.rotate(angle);
      ctx.imageSmoothingEnabled=false;
      if(golden){
        // A small permanent golden shimmer, plus a one-time transformation burst.
        ctx.shadowColor='#ffd15a';ctx.shadowBlur=still?0:10;
        ctx.drawImage(adult?goldToySprite:goldSprite,-size/2,-size*.42,size,size*.84);ctx.shadowBlur=0;
        for(let n=0;n<7;n++){const a=n*2.4+t*.6,r=size*(.55+.12*Math.sin(t*2+n));ctx.globalAlpha=.35+.55*(.5+.5*Math.sin(t*3+n));ctx.fillStyle=n%2?'#fff5b2':'#ffce3b';ctx.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r*.75),2,2);}
        ctx.globalAlpha=1;
        if(score===100&&!ready&&!still){const burst=clamp((raw-.35)/.50,0,1);if(raw>.35&&burst<1){for(let n=0;n<48;n++){const a=n*2.39996,r=burst*(45+n%9*7);ctx.globalAlpha=(1-burst)*.9;ctx.fillStyle=n%3?'#ffd24a':'#fff6bd';ctx.fillRect(Math.round(Math.cos(a)*r),Math.round(Math.sin(a)*r),n%4===0?4:2,n%4===0?4:2);}ctx.globalAlpha=1;}}
      }else ctx.drawImage(adult?toySprite:sprite,-size/2,-size*.42,size,size*.84);
      ctx.restore();
      if(score!==null&&raw>=1&&!ready){ready=true;const cb=onLanded;onLanded=null;if(cb)cb();}
    }
    if(!still&&(active||raw<1))schedule();
  }
  motion.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
  return {
    setOcean(value){oceanTheme=Object.hasOwn(oceanPalettes,value)?value:'classic';schedule();},
    setMode(mode){adult=mode==='18+';schedule();},setMystery(value){mystery=!!value;},
    reset(value=0){adult=false;setGolden(false);position=origin=destination=.045;from=target=shown=value;score=null;active=false;ready=false;onLanded=null;schedule();},
    question(){origin=position;destination=.045;turn=performance.now();from=shown=target;score=null;active=true;ready=false;onLanded=null;schedule();},
    dive(value,points,label,landed){if(points===100&&!mystery)setGolden(true);answer=label;origin=position;destination=.5;turn=performance.now();from=shown;target=value;score=points;start=performance.now();active=true;ready=false;onLanded=landed;schedule();},
    end(){from=shown=target;score=null;active=false;ready=false;onLanded=null;schedule();}
  };
}
