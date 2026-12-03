// The sprite, threshold lines and depth counter share one world coordinate in metres.
function createDiveScene(canvas, counter, tierName) {
  const ctx = canvas.getContext('2d');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const SETTLE_MS = 1650;
  const bands = [[10,'#e1edf4'],[30,'#80e8c6'],[60,'#83caff'],[85,'#d7adff'],[100,'#ffda79']];
  const sprite = document.createElement('canvas');
  sprite.width = 19; sprite.height = 16;
  const ink = sprite.getContext('2d');
  const rows = ['..............pp..p','.............p...p','...........pp..pp','......rrrrppppp','....rppphhhpppr','...rpphhhpppwbr','...rpppppppppr','....rrppprrrr','......rpppr','.......rppr','......rpppr','....rrpppr','...rppprr','..prrr'];
  const colors = {p:'#fa5793',r:'#ab315f',h:'#ff99bb',w:'#fff4f7',b:'#17283c'};
  rows.forEach((row,y)=>[...row].forEach((pixel,x)=>{
    if(colors[pixel]) { ink.fillStyle=colors[pixel]; ink.fillRect(x,y,1,1); }
  }));
  let from=0, target=0, shown=0, start=0, score=null, answer="", active=false, last=-1;
  let w=1,h=1,frame=0,position=.16,origin=.16,destination=.16,turn=0;
  function schedule(){ if(!frame && !document.hidden) frame=requestAnimationFrame(draw); }
  function resize(){
    w=canvas.clientWidth; h=canvas.clientHeight;
    const dpr=Math.min(devicePixelRatio || 1,1.75);
    canvas.width=Math.max(1,Math.round(w*dpr)); canvas.height=Math.max(1,Math.round(h*dpr));
    ctx.setTransform(canvas.width/(w||1),0,0,canvas.height/(h||1),0,0);
    schedule();
  }
  new ResizeObserver(resize).observe(canvas);
  function draw(now){
    frame=0;
    const p=motion.matches?1:Math.min(1,Math.max(0,(now-start)/SETTLE_MS));
    const eased=p*p*p*(p*(p*6-15)+10);
    shown=from+(target-from)*eased;
    if(Math.round(shown)!==last){ last=Math.round(shown); counter.textContent=last+' m'; }
    const t=motion.matches?0:now/1000;
    const anchor=h*.5, spacing=Math.max(.48,Math.min(1.05,h/660));
    const surface=h*.47-shown*spacing;
    const shade=Math.min(.76,shown/3400);
    const blue=ctx.createLinearGradient(0,0,0,h);
    blue.addColorStop(0,'rgb('+[25,65,91].map(v=>Math.round(v*(1-shade))).join(',')+')');
    blue.addColorStop(1,'rgb('+[13,38,64].map(v=>Math.round(v*(1-shade))).join(',')+')');
    ctx.fillStyle=blue;ctx.fillRect(0,0,w,h);
    if(surface>-5){
      ctx.fillStyle='#cee6ee';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w,0);
      for(let x=w;x>=-8;x-=8)ctx.lineTo(x,surface+2*Math.sin(x/47+t*.7));
      ctx.closePath();ctx.fill();
      ctx.save();ctx.translate(w*.26,surface+Math.sin(t*.8));ctx.fillStyle='#1a3043';
      ctx.beginPath();ctx.moveTo(-33,-7);ctx.lineTo(34,-7);ctx.lineTo(24,1);ctx.lineTo(-23,1);ctx.fill();
      ctx.fillRect(-14,-18,24,11);ctx.fillRect(2,-37,2,20);ctx.fillStyle='#ed6e9a';ctx.fillRect(4,-36,12,6);
      ctx.fillStyle='#8baab9';ctx.fillRect(-10,-16,6,5);ctx.fillRect(0,-16,6,5);ctx.restore();
    }
    const wrap=(v,m)=>((v%m)+m)%m;
    for(let n=0;n<9;n++){
      const x=wrap(n*173+t*(4+n%3),w+20)-10;
      const y=wrap(n*137-shown*spacing*.36,h+60)-30;
      if(y<surface+16)continue;
      ctx.fillStyle='rgba(4,17,30,.32)';
      ctx.beginPath();ctx.ellipse(x,y,5,1.8,0,0,2*Math.PI);ctx.fill();
      ctx.beginPath();ctx.moveTo(x-3,y);ctx.lineTo(x-8,y-2.7);ctx.lineTo(x-8,y+2.7);ctx.fill();
    }
    for(let n=0;n<36;n++){
      const y=wrap(n*97-t*(3+n%4)-shown*spacing*.7,h+20)-10;
      if(y<surface+8)continue;
      const x=wrap(n*181+Math.sin(t*.4+n)*6,w+12);
      ctx.fillStyle='#b9e8ef52';ctx.fillRect(x,y,1.6,1.6);
      if(n%7===0){ctx.strokeStyle='#bddfea38';ctx.beginPath();ctx.arc(x+5,y+4,2,0,2*Math.PI);ctx.stroke();}
    }
    if(active){
      if(score!==null){
        const left=Math.max(12,(w-830)/2),right=w-left;
        ctx.font='600 12px monospace';ctx.textAlign='right';
        for(const [points,color] of bands){
          const y=anchor+(target-score*10+points*10-shown)*spacing;
          if(y<16||y>h-8)continue;
          const reached=points===score && p>.86;
          ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=reached?2.5:1;
          ctx.globalAlpha=reached?1:.52;
          ctx.setLineDash(reached?[]:[4,6]);ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(right,y);ctx.stroke();
          ctx.globalAlpha=reached?1:.85;
          ctx.fillText(tierName(points)+'  +'+points+' pt',right-6,y-(reached && w<480 ? 23 : 8),Math.min(w*.38,190));
          ctx.globalAlpha=1;
        }
        ctx.setLineDash([]);
      }
      const phase=motion.matches?1:Math.min(1,Math.max(0,(now-turn)/720));
      position=origin+(destination-origin)*phase*phase*(3-2*phase);
      const x=w*position, y=anchor+(score===null?Math.sin(t*1.7)*2:0);
      // Tier colour, a restrained wake, and a single expanding ring on arrival.
      if(score>0 && !motion.matches && p<1){
        const color=bands.find(band=>band[0]===score)?.[1] || '#e1edf4';
        const strength=score/100, travel=Math.sin(Math.PI*p);
        ctx.save();ctx.globalCompositeOperation='screen';
        const halo=ctx.createRadialGradient(x,y,0,x,y,45+strength*35);
        halo.addColorStop(0,color+'40');halo.addColorStop(1,color+'00');
        ctx.globalAlpha=travel;ctx.fillStyle=halo;ctx.fillRect(x-85,y-85,170,170);
        const wake=ctx.createLinearGradient(x,y-100,x,y+12);
        wake.addColorStop(0,color+'00');wake.addColorStop(1,color+'95');
        ctx.strokeStyle=wake;ctx.lineWidth=1+strength*2;ctx.globalAlpha=travel*.75;
        for(let lane=-1;lane<=1;lane++){
          ctx.beginPath();ctx.moveTo(x+lane*11,y-8);ctx.quadraticCurveTo(x+lane*24,y-35,x+lane*32,y-70-strength*30);ctx.stroke();
        }
        const count=8+Math.round(strength*20);
        for(let n=0;n<count;n++){
          const age=(p*2.1+n/count)%1,dx=Math.sin(n*2.399)*age*(28+strength*38);
          ctx.globalAlpha=Math.sin(age*Math.PI)*travel*.8;
          ctx.strokeStyle=color;ctx.lineWidth=1;ctx.beginPath();ctx.arc(x+dx,y-12-age*(60+strength*65),1+age*2,0,Math.PI*2);ctx.stroke();
          if(score>=60 && n%4===0){ctx.fillStyle=color;ctx.fillRect(x-dx,y-8-age*85,2,2);}
        }
        if(p>.64){
          const a=(p-.64)/.36,rad=12+a*(40+strength*65);
          ctx.globalAlpha=(1-a)*(.35+strength*.5);ctx.strokeStyle=color;ctx.lineWidth=2;
          ctx.beginPath();ctx.ellipse(x,y,rad,rad*.66,0,0,2*Math.PI);ctx.stroke();
          if(score>=85){ctx.globalAlpha=(1-a)*.55;for(let n=0;n<12;n++){
            const theta=n*Math.PI/6,dist=rad*(.8+((n%3)*.1));
            ctx.fillStyle=color;ctx.fillRect(x+Math.cos(theta)*dist,y+Math.sin(theta)*dist*.7,2.5,2.5);
          }}
        }
        ctx.restore();
      }
      ctx.save();ctx.translate(x,y);ctx.rotate(score && !motion.matches ? .16*Math.sin(Math.PI*p):0);
      ctx.imageSmoothingEnabled=false;ctx.drawImage(sprite,-20,-17,40,34);ctx.restore();
    }
    if(!motion.matches && (active || p<1))schedule();
  }
  motion.addEventListener('change',schedule);document.addEventListener('visibilitychange',schedule);
  return {
    reset(value=0){position=origin=destination=.16;from=target=shown=value;score=null;start=0;active=false;schedule();},
    question(){origin=position;destination=.16;turn=performance.now();from=shown=target;score=null;active=true;schedule();},
    dive(value,points,label){answer=label;origin=position;destination=.5;turn=performance.now();from=shown;target=value;score=points;start=performance.now();active=true;schedule();},
    end(){from=shown=target;score=null;active=false;schedule();}
  };
}
