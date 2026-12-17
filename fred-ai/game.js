'use strict';
function startGame(canvas,cfg,art){
 const c=canvas.getContext('2d'), W=504,H=270;
 canvas.width=W;canvas.height=H;c.imageSmoothingEnabled=false;
 const sky=new Image(),hero=new Image();sky.src=art.sky;hero.src=art.fred;
 const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),w,h)};
 function caption(t,x,y,size,center=false){
   c.fillStyle='#fff';c.font='bold '+size+'px monospace';c.textAlign=center?'center':'left';c.fillText(t,x,y)
 }
 let seed=5;
 function rand(n){seed=(seed*16807)%2147483647;return Math.floor(seed/2147483647*n)}
 const tracks=[
  [[-12,211,138],[159,178,75],[266,199,82],[379,160,63],[476,193,108],[617,153,80],[731,184,100],[861,146,69],[958,178,128]],
  [[-8,207,110],[132,168,85],[252,131,69],[356,163,91],[480,204,82],[599,168,100],[733,134,85],[844,174,90],[971,146,115]],
  [[-8,208,112],[143,168,65],[243,188,119],[398,147,66],[501,110,70],[601,149,126],[761,181,93],[889,143,68],[994,171,120],[1147,129,113]]
 ];
 let endX=1080,tick=0,cam=0,level=0,terrain,stars,traps,player,hp,coins,won,particles=[],last=0,paused=false,freeze=0;
 const down=new Set(), held=k=>down.has(k);
 let buffer=0,dashRequest=0;
 function init(){
  terrain=tracks[level];endX=terrain.at(-1)[0]+terrain.at(-1)[2];stars=terrain.slice(1,-1).map(([x,y,w],i)=>({x:x+w/2,y:y-26-(i%3)*3,got:false}));
  traps=[[],[4],[2,5,8]][level].map(i=>[terrain[i][0]+terrain[i][2]-18,terrain[i][1]]);
  hp=cfg.lives;won=false;coins=0;cam=0;spawn()
 }
 function spawn(){
  player={x:47,y:terrain[0][1],vx:0,vy:0,face:1,floor:true,coyote:.09,jumps:0,boost:0,cool:0};
  cam=0;freeze=0;buffer=0;dashRequest=0;particles=[]
 }
 function reset(){level=0;init()}
 function action(k,state){
  if(!state){down.delete(k);return}
  if(down.has(k)||paused)return;
  down.add(k);
  if(won&&(k==='jump'||k==='dash')){level=(level+1)%tracks.length;init();return}
  if(k==='jump')buffer=.14;
  if(k==='dash')dashRequest=.13
 }
 function burst(x,y,n,col){
  for(let i=0;i<n;i++)particles.push({x,y,vx:Math.random()*100-50,vy:-Math.random()*80,ttl:Math.random()*.32+.10,col})
 }
 function die(){
  if(freeze||cfg.shield){if(cfg.shield)spawn();return}
  hp--;freeze=.48;burst(player.x,Math.min(player.y,264),25,'#ff746f')
 }
 function step(dt){
  tick+=dt;
  for(let d of particles){d.x+=dt*d.vx;d.y+=dt*d.vy;d.vy+=dt*180;d.ttl-=dt}
  particles=particles.filter(d=>d.ttl>0);
  if(won)return;
  if(freeze){freeze=Math.max(0,freeze-dt);if(!freeze)hp<=0?init():spawn();return}
  const p=player,axis=Number(held('right'))-Number(held('left'));
  p.coyote=p.floor?.09:Math.max(0,p.coyote-dt);
  if(axis)p.face=axis;
  if(buffer>0&&(p.coyote>0||p.jumps<cfg.jumps&&p.jumps>0||p.coyote<=0&&p.jumps===0&&cfg.jumps>1)){
   p.jumps=p.coyote>0?1:Math.max(1,p.jumps)+1;p.coyote=0;p.floor=false;p.vy=-cfg.jump;buffer=0;p.boost=0;burst(p.x,p.y,8,'#fff5b4')
  }
  if(dashRequest>0&&p.cool<=0&&cfg.dash>0){
   p.boost=.145;p.cool=.68;p.vy=0;dashRequest=0
  }
  buffer-=dt;dashRequest-=dt;p.cool-=dt;
  if(p.boost>0){p.vx=p.face*cfg.dash;p.boost-=dt;burst(p.x,p.y-10,1,'#62f9ff')}
  else{p.vx+=(axis*cfg.speed-p.vx)*Math.min(1,dt*(p.floor?31:17));p.vy+=cfg.gravity*dt}
  const prev=p.y;p.x=Math.max(10,Math.min(endX-12,p.x+p.vx*dt));p.y+=p.vy*dt;
  p.floor=false;
  for(const [x,y,w] of terrain){
   if(p.x+7>x&&p.x-7<x+w&&prev<=y+.01&&p.y>=y&&p.vy>=0){
    if(p.vy>125)burst(p.x,y,5,'#c6f594');
    p.y=y;p.floor=true;p.vy=0;p.jumps=0;break
   }
  }
  if(p.y<30){p.y=30;p.vy=Math.max(0,p.vy)}
  if(p.y>286||(!cfg.shield&&traps.some(([x,y])=>Math.abs(p.x-x)<9&&p.y<=y+2&&p.y>y-11))){die();return}
  cam=Math.round(Math.max(0,Math.min(endX-W,p.x-157)));
  stars.forEach(s=>{if(!s.got&&Math.hypot(s.x-p.x,s.y-(p.y-14))<23){s.got=true;coins++;burst(s.x,s.y,15,'#ffdf45')}});
  if(p.x>=endX-52&&p.floor){won=true;burst(p.x,p.y-34,50,'#ffe34b')}
 }
 const scenery=tracks.map((track,index)=>{
   const a=document.createElement('canvas');a.width=track.at(-1)[0]+track.at(-1)[2];a.height=H;
   const g=a.getContext('2d'),r=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
   seed=210+index;
   for(const [x,y,w] of track){
    g.save();g.beginPath();g.rect(x,y,w,H-y);g.clip();
    r(x,y,w,200,'#12122f');
    for(let j=0;j<12;j++)for(let i=-1;i<w/15+1;i++){
      const left=x+i*15+(j%2)*7,top=y+7+j*10;
      let col=['#28204b','#322451','#211c44','#392958','#241b41'][rand(5)];
      r(left,top,14,9,col);r(left+1,top,12,1,'#493264');r(left+1,top+1,2+rand(5),1,'#624078');
      if(rand(4)===1)r(left+rand(9)+1,top+rand(5)+2,2,2,'#19152f')
    }
    r(x,y+3,w,6,'#06434b');
    for(let i=0;i<w;i+=3){
      const h=rand(7)+3;
      r(x+i,y+4,3,h,'#085254');r(x+i,y+3,3,h-2,'#0e8e70');
      r(x+i,y+1,3,rand(6)+2,'#24c785');r(x+i,y,3,2,'#9bff83')
    }
    g.restore();
    for(let i=4;i<w-3;i+=6+rand(9)){
      const h=rand(6)+2;r(x+i,y-h,2,h,'#23bb74');r(x+i-2,y-h+1,2,2,'#75e978');r(x+i+2,y-3,2,2,'#a4fe87');
      if(rand(3)===0){r(x+i-1,y-h-3,4,4,rand(2)?'#ff799b':'#f7ce43');r(x+i,y-h-2,2,2,'#fff7b4')}
    }
    for(let i=0;i<3;i++){
     let left=x+rand(w-6)+3,len=rand(28)+9;r(left,y+4,1,len,'#169574');
     for(let j=5;j<len;j+=5){r(left+(j%2?1:-2),y+j,2,3,'#25b477');r(left+(j%2?2:-3),y+j,1,1,'#a3ee73')}
    }
   }
   return a
 });
 const heart=['0110110','1111111','1111111','0111110','0011100','0001000'];
 function gold(x,y,scale=1){
  c.save();c.translate(Math.round(x),Math.round(y));c.scale(scale,scale);
  rect(-4,-7,8,14,'#984516');rect(-6,-5,12,10,'#b35912');rect(-4,-6,8,12,'#ffc01b');rect(-5,-4,10,8,'#ffe64f');
  rect(-3,-4,6,8,'#ee9219');rect(-2,-3,5,7,'#ffc324');rect(-1,-3,2,6,'#fff378');rect(-3,-6,5,2,'#ffffb3');rect(-5,-4,2,3,'#fff9b4');c.restore()
 }
 function draw(){
  if(!sky.naturalWidth||!hero.naturalWidth)return;
  c.save();c.filter=['none','hue-rotate(35deg)','hue-rotate(312deg)'][level];
  c.drawImage(sky,0,0,W,H);c.restore();
  for(let i=0;i<40;i++){const x=((i*137+tick*6)%510),y=(i*67)%260;c.globalAlpha=.38+.32*Math.sin(i+tick*2);rect(x,y,1,1,'#fff6b8')}c.globalAlpha=1;
  c.save();c.translate(-cam,0);c.drawImage(scenery[level],0,0);
  for(const [x,y] of traps){
    for(let j=0;j<11;j++){rect(x-5+Math.floor(j/2),y-j-1,11-2*Math.floor(j/2),1,'#ff547d');rect(x-5+Math.floor(j/2),y-j-1,2,1,'#fff')}
  }
  const fy=terrain.at(-1)[1];
  rect(endX-37,fy-68,3,68,'#deeefe');rect(endX-39,fy-70,7,5,'#ffc638');
  for(let j=0;j<6;j++)rect(endX-34,fy-65+j*3,23+Math.round(Math.sin(tick*4+j)*2),3,j%2?'#ff5362':'#ff7770');
  stars.forEach((s,i)=>{if(!s.got){
   const y=s.y+Math.sin(3*tick+i)*2;
   gold(s.x,y);let len=Math.sin(tick*3+i*8)>0?2:1;
   rect(s.x+8-len,y-7,len*2+1,1,'#fffbab');rect(s.x+8,y-7-len,1,len*2+1,'#fff')
  }});
  const p=player,running=p.floor&&Math.abs(p.vx)>15;
  if(!freeze){
   c.save();c.translate(Math.round(p.x),Math.round(p.y));c.scale(-p.face,1);
   if(p.boost>0){c.translate(0,-12);c.rotate(-.8);c.translate(0,12)}
   if(cfg.shield){c.strokeStyle='#8cffff';c.beginPath();c.arc(0,-16,20,0,Math.PI*2);c.stroke()}
   c.drawImage(hero,-12,-32-(running?Math.round(Math.abs(Math.sin(tick*17))*3):Math.round(.5+.5*Math.sin(tick*3))));
   c.restore()
  }
  for(const d of particles)rect(d.x,d.y,2,2,d.col);
  c.restore();
  rect(10,10,33+cfg.lives*17+38,22,'#171735df');
  for(let i=0;i<cfg.lives;i++)heart.forEach((row,j)=>[...row].forEach((v,k)=>{if(+v)rect(17+i*17+k*2,15+j*2,2,2,i<hp?j===1&&k===1?'#fff':'#ff5466':'#65435d')}));
  gold(31+cfg.lives*17,21,.85);caption(coins+'/'+stars.length,40+cfg.lives*17,25,11);
  rect(428,10,66,22,'#171735df');caption('LEVEL '+(level+1),461,25,12,true);
  if(won||paused){
   rect(0,0,W,H,'#0d0e25b5');caption(paused?'Pauze':level===2?'Uitgespeeld!':'Level gehaald!',W/2,126,22,true);
   caption(paused?'Tik om verder te spelen':coins+'/'+stars.length+' munten  ·  Tik of druk op spatie',W/2,151,12,true)
  }
 }
 function frame(now){
  const elapsed=Math.min(.07,(now-last)/1000);last=now;
  if(!paused){const n=Math.max(1,Math.ceil(elapsed*120));for(let i=0;i<n;i++)step(elapsed/n)}
  draw();requestAnimationFrame(frame)
 }
 const keys={KeyA:'left',KeyD:'right',KeyW:'jump',ArrowLeft:'left',ArrowRight:'right',Space:'jump',ArrowUp:'jump',ShiftLeft:'dash',ShiftRight:'dash',KeyX:'dash'};
 function release(){down.clear();buffer=0;dashRequest=0}
 function pause(b){paused=b;release();canvas.dispatchEvent(new Event('playstate'))}
 addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey||!canvas.offsetWidth||document.querySelector('dialog[open]')||e.target.closest?.('input,textarea,select,button,a,[contenteditable]'))return;
  if(keys[e.code]){e.preventDefault();if(!e.repeat){if(paused)pause(false);action(keys[e.code],true)}}
 });
 addEventListener('keyup',e=>{if(keys[e.code])action(keys[e.code],false)});
 addEventListener('blur',release);
 document.querySelectorAll('[data-key]').forEach(btn=>{
  const k=btn.dataset.key;
  btn.onpointerdown=e=>{e.preventDefault();btn.setPointerCapture(e.pointerId);if(paused)pause(false);action(k,true)};
  btn.onlostpointercapture=btn.onpointerup=btn.onpointercancel=()=>action(k,false);
  btn.onclick=e=>{if(!e.detail){action(k,true);setTimeout(()=>action(k,false),135)}}
 });
 canvas.onpointerdown=()=>{canvas.focus({preventScroll:true});if(paused)pause(false);else if(won){action('jump',true);action('jump',false)}};
 reset();requestAnimationFrame(frame);
 return {reset,pause,get paused(){return paused},update(old){hp=Math.max(1,Math.min(cfg.lives,hp+cfg.lives-old.lives))}}
}
