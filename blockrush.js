(()=>{'use strict';
const $=id=>document.getElementById(id),T=window.THREE,C=window.BlockRushCore,A=window.BlockRushAvatar;
if(!T||!C||!A){$('menuError').textContent='Block Rush kan niet laden. Controleer of alle bestanden zijn geüpload.';return;}
const colors=[0xff8a50,0x55dec6,0xb38bff,0xffff79,0x71a4ff,0xff75a8,0x65e97c,0x69d7f0];
const scene=new T.Scene();scene.background=new T.Color(0x171d3d);scene.fog=new T.FogExp2(0x1e2851,.017);
let renderer;
try{renderer=new T.WebGLRenderer({antialias:devicePixelRatio<2,alpha:false,powerPreference:'high-performance'});}
catch(e){$('menuError').textContent='Je browser kan dit 3D-spel niet openen. Probeer WebGL in een andere browser.';return;}
renderer.setPixelRatio(Math.min(1.45,devicePixelRatio||1));renderer.outputEncoding=T.sRGBEncoding;
renderer.shadowMap.enabled=false;renderer.domElement.setAttribute('aria-label','3D-arena');$('stage').append(renderer.domElement);
const camera=new T.PerspectiveCamera(45,1,.12,190);
const sky=new T.HemisphereLight(0xe4eeff,0x5c638d,1.14);scene.add(sky);
const light=new T.DirectionalLight(0xffe6bc,1.36);light.position.set(-6,13,8);scene.add(light);
function resize(){camera.aspect=innerWidth/innerHeight;camera.fov=innerWidth/innerHeight<.73?56:45;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight,false);}
addEventListener('resize',resize);resize();
const std=(color,emissive=0,emissiveIntensity=0)=>new T.MeshStandardMaterial({color,emissive,emissiveIntensity,roughness:.72});
const basic=color=>new T.MeshBasicMaterial({color});
const box=new T.BoxGeometry(1,1,1);
function cube(parent,x,y,z,w,h,d,m){
 const o=new T.Mesh(box,m);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o;
}
const floor=std(0x263957),floor2=std(0x2d4566),under=std(0x101932),railMat=basic(0x63efd6),edgeMat=basic(0xf6af64),panel=std(0x394869);
cube(scene,0,-.52,0,16.3,1,18.3,under);cube(scene,0,-1.06,0,15.2,.3,17.2,panel);
for(let x=0;x<8;x++)for(let z=0;z<9;z++)cube(scene,-7+x*2,-.08,-8+z*2,1.984,.16,1.984,(x+z)%2?floor:floor2);
for(const x of [-8.08,8.08])cube(scene,x,.015,0,.12,.08,18.12,edgeMat);
for(const z of [-9.09,9.09])cube(scene,0,-.11,z,16.1,.15,.08,z<0?railMat:edgeMat);
for(const x of [-7.65,7.65])for(let i=0;i<9;i++)cube(scene,x,.008,-8+2*i,.28,.016,.68,edgeMat);
for(let i=0;i<9;i++)cube(scene,-6.8+1.7*i,.013,-8.69,.75,.026,.13,railMat);
const ring=new T.Mesh(new T.RingGeometry(10.3,10.43,64),new T.MeshBasicMaterial({color:0x5466a6,side:T.DoubleSide,transparent:true,opacity:.43}));ring.rotation.x=-Math.PI/2;ring.position.y=-1.85;scene.add(ring);
const haze=new T.Mesh(new T.PlaneGeometry(140,140),std(0x232e60));haze.rotation.x=-Math.PI/2;haze.position.y=-11;scene.add(haze);
const skyline=new T.Group();scene.add(skyline);
const facades=[std(0x293d66),std(0x263257),std(0x3c3b66),std(0x303a68)],windows=[basic(0x86b6e0),basic(0x9b85cf),basic(0x71eedd)];
let rnd=2919;function random(){rnd=(Math.imul(rnd,1664525)+1013904223)>>>0;return rnd/4294967296;}
for(let i=0;i<49;i++){
 const a=i/49*Math.PI*2,d=25+random()*32,x=Math.sin(a)*d,z=Math.cos(a)*d,h=3+random()*14,w=2+random()*4;
 const y=-15+h*.5;cube(skyline,x,y,z,w,h,w*.7,facades[i%4]);
 if(i%3!==0){for(let j=0;j<3;j++)cube(skyline,x,y+h*.32-j*.9,z+w*.351,w*.54,.15,.03,windows[i%3]);}
 if(i%6===0)cube(skyline,x,y+h*.5+.58,z,.08,1.2,.08,windows[i%3]);
}
// Merge repeated floor/skyline boxes into a few instanced draws for phone GPUs.
function batchBoxes(parent){
 const buckets=new Map();
 for(const o of [...parent.children])if(o.isMesh&&o.geometry===box){
  if(!buckets.has(o.material))buckets.set(o.material,[]);
  buckets.get(o.material).push(o);
 }
 for(const [material,objects] of buckets){
  if(objects.length<2)continue;
  const mesh=new T.InstancedMesh(box,material,objects.length);
  for(const [i,o] of objects.entries()){o.updateMatrix();mesh.setMatrixAt(i,o.matrix);parent.remove(o);}
  mesh.instanceMatrix.needsUpdate=true;parent.add(mesh);
 }
}
batchBoxes(scene);batchBoxes(skyline);
const marker=new T.Mesh(new T.ConeGeometry(.15,.26,3),basic(0xffda73));
marker.rotation.z=Math.PI;marker.visible=false;scene.add(marker);
const intro=new T.Group();scene.add(intro);const introGuy=A.create(T,colors[0],true);intro.add(introGuy.group);introGuy.group.position.set(1.7,0,2.4);
let seed=Date.now();const roster=()=>[{id:'solo',name:'Jij',color:colors[0]},...['Pixel','Fizz','Bolt','Nova','Pip','Dot','Jinx'].map((name,i)=>({id:'bot'+i,name,color:colors[i+1],bot:true}))];
const mats={solid:std(0x6859df,0x3e27a9,.24),low:std(0x43b4db,0x196181,.24),cracked:std(0xe0a44c,0xad6d24,.23),spike:std(0xd9537a,0x9d153f,.4)};
const edges={solid:basic(0xa58cff),low:basic(0x9ef8ff),cracked:basic(0xffdb94),spike:basic(0xffa0bd)};
const spikes=new T.ConeGeometry(.18,.37,4),shards=[];
const blockViews=new Map(),people=new Map(),shadowGeo=new T.CircleGeometry(.51,22);
const shadowMat=new T.MeshBasicMaterial({color:0x080d23,transparent:true,opacity:.37,depthWrite:false});
function makeBlock(b){
 const group=new T.Group(),kind=b.kind in mats?b.kind:'solid';
 cube(group,0,b.h/2,0,b.w,b.h,b.d,mats[kind]);
 const edge=.065;cube(group,0,b.h-edge/2,b.d/2+.011,b.w*.97,edge,.035,edges[kind]);cube(group,0,edge/2,b.d/2+.011,b.w*.97,edge,.035,edges[kind]);
 for(const x of [-.5,.5])cube(group,x*(b.w-edge),b.h*.5,b.d/2+.012,edge,b.h*.96,.035,edges[kind]);
 if(kind==='cracked'){const mark=new T.Group();mark.position.set(.03,b.h*.59,b.d/2+.029);group.add(mark);
  cube(mark,-.13,.14,0,.056,.44,.028,under).rotation.z=.62;
  cube(mark,-.05,-.10,0,.055,.38,.028,under).rotation.z=-.66;
  cube(mark,.12,-.33,0,.049,.35,.028,under).rotation.z=.62;
 }
 if(kind==='spike')for(let x=-b.w/2+.21;x<b.w/2-.07;x+=.41){const p=new T.Mesh(spikes,edges.spike);p.position.set(x,b.h+.16,0);group.add(p);}
 scene.add(group);return group;
}
function makePerson(p){
 const avatar=A.create(T,p.color??colors[0],p.id===myId);scene.add(avatar.group);
 const shadow=new T.Mesh(shadowGeo,shadowMat);shadow.rotation.x=-Math.PI/2;scene.add(shadow);
 return {avatar,shadow,yaw:p.yaw||0,p:{...p},y:p.y};
}
function burst(b){
 for(let i=0;i<9;i++){
  const o=cube(scene,b.x+(random()-.5)*b.w,b.y+b.h*.4+random()*.65,b.z+(random()-.5)*b.d,.16+random()*.18,.18,.17,mats.cracked);
  shards.push({o,x:(random()-.5)*6,y:1+random()*5,z:random()*5,a:.55+random()*.22});
 }
}
function deletePerson(v){v.avatar.group.traverse(o=>{if(o.isMesh)o.geometry.dispose();});scene.remove(v.avatar.group,v.shadow);}
function clear(){
 for(const v of blockViews.values())scene.remove(v.g);
 for(const v of people.values())deletePerson(v);
 for(const d of shards)scene.remove(d.o);
 blockViews.clear();people.clear();shards.length=0;
}
const keys=new Set();let jump=false,dive=false,tapAt=0,joy={x:0,z:0},touchId=null;
let world=null,room=null,socket=null,mode='menu',myId='solo',lag=0,lastSent=0,busy=false,lastTick=performance.now();
const mobile=matchMedia('(pointer:coarse)');
function controlsOn(){return mode==='play'||mode==='countdown';}
function input(){let x=(+keys.has('KeyD') + +keys.has('ArrowRight'))-(+keys.has('KeyA') + +keys.has('ArrowLeft')),z=(+keys.has('KeyS')+ +keys.has('ArrowDown'))-(+keys.has('KeyW')+ +keys.has('ArrowUp'));
 x+=joy.x;z+=joy.z;const len=Math.hypot(x,z)||1;return {x:x/Math.max(1,len),z:z/Math.max(1,len),jump,dive};}
function thrust(){const now=performance.now();if(now-tapAt<335&&tapAt>0)dive=true;else jump=true;tapAt=now;}
const bind=new Set(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD','Space','ShiftLeft','ShiftRight','KeyE']);
addEventListener('keydown',e=>{if(!controlsOn()||e.target.matches?.('input,select,textarea')||!bind.has(e.code))return;e.preventDefault();keys.add(e.code);if(!e.repeat){if(e.code==='Space')thrust();if(/^(Shift|KeyE)/.test(e.code))dive=true;}});
addEventListener('keyup',e=>keys.delete(e.code));
function cleanInput(){keys.clear();joy={x:0,z:0};jump=dive=false;tapAt=0;touchId=null;$('stick').firstElementChild.style.transform='';}
addEventListener('blur',cleanInput);document.addEventListener('visibilitychange',()=>{if(document.hidden)cleanInput();});
const stick=$('stick');
function moveStick(e){
 if(e.pointerId!==touchId)return;const b=stick.getBoundingClientRect(),r=Math.max(24,b.width*.31);
 let x=(e.clientX-b.x-b.width/2)/r,z=(e.clientY-b.y-b.height/2)/r;
 const l=Math.max(1,Math.hypot(x,z));x/=l;z/=l;joy={x:Math.abs(x)<.065?0:x,z:Math.abs(z)<.065?0:z};
 stick.firstElementChild.style.transform='translate('+x*r+'px,'+z*r+'px)';
}
stick.onpointerdown=e=>{if(touchId!==null)return;e.preventDefault();touchId=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);};
stick.onpointermove=moveStick;
for(const ev of ['pointerup','pointercancel','lostpointercapture'])stick.addEventListener(ev,e=>{if(e.pointerId===touchId){touchId=null;joy={x:0,z:0};stick.firstElementChild.style.transform='';}});
$('jump').onpointerdown=e=>{e.preventDefault();thrust();};
$('dive').onpointerdown=e=>{e.preventDefault();dive=true;};
function display(newMode){
 mode=newMode;marker.visible=false;
 for(const id of ['menu','lobby','result'])$(id).hidden=newMode!==id;
 $('dash').hidden=!['play','countdown','result'].includes(newMode);
 $('leave').hidden=!['play','countdown'].includes(newMode);
 $('touch').hidden=!controlsOn();intro.visible=mode==='menu'||mode==='lobby';
 if(mode!=='play'&&mode!=='countdown')$('callout').hidden=true;
}
function resetVisual(){
 clear();world=null;lag=0;lastSent=0;cleanInput();
}
function score(){
 try{const b=Number(localStorage.getItem('fred-blockrush-best')||0);$('best').textContent=b?'Beste solo-run: '+b.toFixed(1)+' s':'';}catch{}
}
score();display('menu');
function startSolo(){room=null;myId='solo';resetVisual();world=C.create((++seed)>>>0,roster());room=null;display('play');}
$('solo').onclick=startSolo;
const menuError=t=>$('menuError').textContent=t;
const error=t=>$('lobbyError').textContent=t;
function connect(){
 if(!socket){
  if(typeof io!=='function')return Promise.reject(Error('Online is niet beschikbaar. Solo spelen kan wel.'));
  socket=io('/blockrush',{autoConnect:false,reconnection:false,timeout:6500});
  socket.on('lobby',r=>{if(!room||room.code!==r.code)return;applyRoom(r);});
  socket.on('world',s=>{if(!room)return;world=s;if(s.phase==='ended'&&mode!=='result')finish(s);});
  socket.on('disconnect',()=>{if(!room)return;room=null;resetVisual();display('lobby');drawRoom();error('Verbinding weg. Maak een nieuwe kamer of speel solo.');});
 }
 if(socket.connected)return Promise.resolve();
 return new Promise((ok,no)=>{
  const finish=f=>x=>{clearTimeout(timer);socket.off('connect',ready);socket.off('connect_error',failed);f(x);};
  const ready=finish(ok),failed=finish(()=>no(Error('Online server reageert niet.')));
  const timer=setTimeout(()=>failed(),7500);
  socket.once('connect',ready);socket.once('connect_error',failed);socket.connect();
 });
}
async function request(event,data){
 await connect();return new Promise((ok,no)=>socket.timeout(6500).emit(event,data,(e,r)=>e?no(Error('Geen antwoord van de server.')):r?.ok?ok(r):no(Error(r?.error||'Actie mislukt.'))));
}
function action(fn){return async e=>{
 e?.preventDefault();if(busy)return;busy=true;error('');
 try{await fn();}catch(e){error(e.message);}
 finally{busy=false;}
};}
function drawRoom(){
 $('setup').hidden=!!room;$('memberView').hidden=!room;
 $('roomTitle').textContent=room?'Jullie kamer.':'Speel met vrienden.';
 if(!room)return;
 $('roomCode').textContent=room.code;$('members').replaceChildren(...room.players.map(p=>{
  const li=document.createElement('li');li.textContent=p.name+(p.id===room.host?' · host':'')+(p.id===myId?' · jij':'');return li;
 }));
 $('start').hidden=room.host!==myId;
 $('start').disabled=room.players.length<2;
 $('waiting').textContent=room.players.length<2?'Wacht op minstens één andere speler.':room.host!==myId?'De host start de wedstrijd.':room.players.length+' spelers klaar.';
}
function applyRoom(r){
 const prev=room?.phase;room=r;drawRoom();
 if(r.phase==='lobby'){if(prev&&prev!=='lobby')resetVisual();display('lobby');}
 else if(r.phase==='countdown'){if(prev!=='countdown')resetVisual();display('countdown');}
 else if(r.phase==='playing')display('play');
}
$('online').onclick=()=>{display('lobby');drawRoom();error('');};
async function enter(event,data){const r=await request(event,{...data,name:$('name').value});myId=socket.id;resetVisual();applyRoom(r);}
$('create').onclick=action(()=>enter('create',{visibility:$('visibility').value}));
$('joinForm').onsubmit=action(()=>enter('join',{code:$('code').value}));
$('start').onclick=action(()=>request('start',{}));
$('list').onclick=action(async()=>{const r=await request('list',{});$('roomList').replaceChildren(...r.rooms.map(x=>{
 const b=document.createElement('button');b.className='secondary';b.textContent=x.host+' · '+x.count+'/8';b.onclick=action(()=>enter('join',{code:x.code}));return b;
 }));if(!r.rooms.length)error('Geen openbare kamers. Maak er zelf een.');});
$('copy').onclick=async()=>{if(!room)return;try{await navigator.clipboard.writeText(room.code);error('Kamercode gekopieerd.');}catch{error('Deel deze code: '+room.code);}};
function exitRoom(){
 if(room&&socket?.connected)socket.emit('leave',{});
 room=null;resetVisual();display('menu');
}
$('back').onclick=exitRoom;$('resultBack').onclick=exitRoom;$('leave').onclick=exitRoom;
$('again').onclick=action(async()=>{if(room)await request('rematch',{});else startSolo();});
function finish(s){
 display('result');
 const winner=s.players.find(p=>p.id===s.winner);
 $('resultTitle').textContent=winner?.id===myId?'Jij wint!':winner?winner.name+' wint!':!room&&!s.players.find(p=>p.id===myId)?.alive?'Uitgeschakeld!':'Gelijkspel!';
 $('resultText').textContent='Tijd '+s.time.toFixed(1)+' s · golf '+s.wave;
 $('again').hidden=!!room&&room.host!==myId;$('again').textContent=room?'Terug naar de lobby':'Nog een ronde';
 if(!room){try{const best=Math.max(Number(localStorage.getItem('fred-blockrush-best')||0),s.players.find(p=>p.id===myId)?.eliminatedAt??s.time);localStorage.setItem('fred-blockrush-best',String(best));}catch{}score();}
}
function draw(s,dt,now){
 const shownP=new Set(),shownB=new Set();
 for(const p of s.players){
  let v=people.get(p.id);if(!v){v=makePerson(p);people.set(p.id,v);}shownP.add(p.id);
  const a=room?1-Math.exp(-dt*23):1, g=v.avatar.group;
  if(!v.set){g.position.set(p.x,p.y,p.z);v.set=true;}
  else{g.position.x+=(p.x-g.position.x)*a;g.position.y+=(p.y-g.position.y)*a;g.position.z+=(p.z-g.position.z)*a;}
  v.yaw+=Math.atan2(Math.sin((p.yaw||0)-v.yaw),Math.cos((p.yaw||0)-v.yaw))*(1-Math.exp(-dt*17));g.rotation.y=v.yaw;
  A.animate(v.avatar,p,dt,now/1000);g.visible=p.y>-7;
  v.shadow.visible=p.alive&&Math.abs(p.x)<8&&Math.abs(p.z)<9;
  v.shadow.position.set(g.position.x,.019,g.position.z);
  const shadowScale=1/(1+Math.max(0,p.y)*.45);v.shadow.scale.setScalar(shadowScale);
  if(p.id===myId){marker.visible=(mode==='play'||mode==='countdown')&&p.alive;marker.position.set(g.position.x,g.position.y+1.62+Math.sin(now*.006)*.08,g.position.z);}
 }
 for(const [id,v] of people)if(!shownP.has(id)){deletePerson(v);people.delete(id);}
 for(const b of s.blocks){
  let v=blockViews.get(b.id);if(!v){v={g:makeBlock(b),broken:false};blockViews.set(b.id,v);v.g.position.set(b.x,b.y,b.z);}
  shownB.add(b.id);
  const k=room?1-Math.exp(-dt*21):1;
  v.g.position.z+=(b.z-v.g.position.z)*k;v.g.position.x=b.x;v.g.position.y=b.y;
  if(b.broken&&!v.broken)burst(b);v.broken=b.broken;v.g.visible=!b.broken;
 }
 for(const [id,v] of blockViews)if(!shownB.has(id)){scene.remove(v.g);blockViews.delete(id);}
 const t=Math.floor(s.time);$('time').textContent=String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
 $('wave').textContent=s.wave;$('alive').textContent=s.players.filter(p=>p.alive).length+' / '+s.players.length;
 if(mode==='play'){
  const p=s.players.find(p=>p.id===myId);const txt=p&&!p.alive?'Uitgeschakeld · je kijkt mee':s.time<1.6?'GO!':'';
  $('callout').hidden=!txt;$('callout').textContent=txt;
 }
}
let camX=0,camZ=0;
function frame(now){
 const dt=Math.max(.001,Math.min(.075,(now-lastTick)/1000));lastTick=now;
 if(mode==='countdown'){const n=Math.max(1,Math.ceil(((room?.startAt||Date.now())-Date.now())/1000));$('callout').hidden=false;$('callout').textContent=n;}
 if(mode==='play'&&world){
  if(room){
   if(now-lastSent>32){lastSent=now;if(socket?.connected){if(jump||dive)socket.emit('input',input());else socket.volatile.emit('input',input());}jump=dive=false;}
  }else{
   lag=Math.min(.14,lag+dt);
   while(lag>=1/60){C.step(world,{solo:input()});jump=dive=false;lag-=1/60;}
   if(world.phase==='ended'||world.players.find(p=>p.id===myId)?.alive===false)finish(world);
  }
 }
 if(world)draw(world,dt,now);
 else{introGuy.group.rotation.y=1.6+Math.sin(now*.001)*.32;A.animate(introGuy,{alive:true,grounded:true,x:1.7,y:0,z:2.4},dt,now/1000);}
 const subject=world?.players.find(p=>p.id===myId&&p.alive)??world?.players.find(p=>p.alive);
 camX+=((subject?.x||0)*.44-camX)*(1-Math.exp(-dt*5));camZ+=((subject?.z||0)*.50-camZ)*(1-Math.exp(-dt*5));
 const portrait=camera.aspect<.73;
 camera.position.set(camX,portrait?16.8:11.5,(portrait?22:16.3)+camZ);
 camera.lookAt(camX*.38,0,-2.3+camZ);
 for(let i=shards.length-1;i>=0;i--){const d=shards[i];d.a-=dt;if(d.a<0){scene.remove(d.o);shards.splice(i,1);continue;}d.y-=10*dt;d.o.position.x+=d.x*dt;d.o.position.y+=d.y*dt;d.o.position.z+=d.z*dt;d.o.rotation.x+=dt*6;d.o.rotation.z+=dt*3;}
 renderer.render(scene,camera);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
})();
