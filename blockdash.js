(()=>{'use strict';const $=id=>document.getElementById(id);if(!window.THREE){$('msg').textContent='3D-engine ontbreekt';$('status').textContent='3D-engine ontbreekt. Controleer de serverupdate.';return}const T=THREE,s=new T.Scene();s.background=new T.Color(0x160921);const c=new T.PerspectiveCamera(49,innerWidth/innerHeight,.1,180),r=new T.WebGLRenderer({antialias:true});r.outputEncoding=T.sRGBEncoding;r.setPixelRatio(Math.min(devicePixelRatio,2));r.setSize(innerWidth,innerHeight);document.body.prepend(r.domElement);s.add(new T.HemisphereLight(0xd3ebff,0x34304e,.82));const light=new T.DirectionalLight(0xffedcf,1.12);light.position.set(-5,12,8);s.add(light);const rimLight=new T.DirectionalLight(0x82e0ec,.52);rimLight.position.set(6,5,-8);s.add(rimLight);const mat=(color,emissive=0)=>new T.MeshStandardMaterial({color,emissive,roughness:.72});const boxGeo=new T.BoxGeometry(1,1,1);const box=(w,h,d,m,x,y,z,parent=s)=>{const a=new T.Mesh(boxGeo,m);a.scale.set(w,h,d);a.position.set(x,y,z);parent.add(a);return a};
// Original procedural artwork: one tiled floor texture, one skyline texture, rounded platform and tubes.
function tex(w,h,draw){const cv=document.createElement('canvas');cv.width=w;cv.height=h;draw(cv.getContext('2d'),w,h);const t=new T.CanvasTexture(cv);t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,r.capabilities.getMaxAnisotropy());return t;}
const floorTex=tex(1024,1024,(g,w,h)=>{
 g.fillStyle='#100c3d';g.fillRect(0,0,w,h);
 for(let row=0;row<13;row++)for(let col=0;col<9;col++){
  const l=col*w/9,t=row*h/13,cw=w/9,ch=h/13;
  g.fillStyle=(row+col)%2?'#17104b':'#120e43';g.fillRect(l+1,t+1,cw-2,ch-2);
  g.strokeStyle='#8a2ffc';g.lineWidth=3.0;g.strokeRect(l+1,t+1,cw-2,ch-2);
  g.fillStyle='#4a1ea9';g.fillRect(l+4,t+4,6,2);g.fillRect(l+4,t+4,2,6);
 }
 // Short markings along the lip give the player a fixed reference for a jump back.
 g.fillStyle='#f13afc';
 for(let i=0;i<36;i++){const x=i*w/36;g.fillRect(x+4,3,13,4);g.fillRect(x+4,h-7,13,4);}
});
const tileMat=new T.MeshBasicMaterial({map:floorTex}),baseMat=mat(0x30216e),rimMat=new T.MeshBasicMaterial({color:0xff4cf1}),rimOuter=new T.MeshBasicMaterial({color:0xe500e2});
function outline(w,d,rad){const sh=new T.Shape(),x=-w/2,y=-d/2;sh.moveTo(x+rad,y);sh.lineTo(x+w-rad,y);sh.quadraticCurveTo(x+w,y,x+w,y+rad);sh.lineTo(x+w,y+d-rad);sh.quadraticCurveTo(x+w,y+d,x+w-rad,y+d);sh.lineTo(x+rad,y+d);sh.quadraticCurveTo(x,y+d,x,y+d-rad);sh.lineTo(x,y+rad);sh.quadraticCurveTo(x,y,x+rad,y);return sh;}
function deck(w,d,depth,y,m){const geo=new T.ExtrudeGeometry(outline(w,d,.55),{depth,bevelEnabled:false,curveSegments:5}),a=new T.Mesh(geo,m);a.rotation.x=-Math.PI/2;a.position.y=y;s.add(a);return a;}
deck(18.35,26.35,.43,-.46,baseMat);deck(18.27,26.27,.065,-.045,rimOuter);deck(18.12,26.12,.025,.02,rimMat);const tileGeo=new T.ShapeGeometry(outline(17.91,25.91,.43),6);const pos=tileGeo.attributes.position,uv=tileGeo.attributes.uv;for(let i=0;i<pos.count;i++)uv.setXY(i,pos.getX(i)/17.91+.5,pos.getY(i)/25.91+.5);const tiles=new T.Mesh(tileGeo,tileMat);tiles.rotation.x=-Math.PI/2;tiles.position.y=.049;s.add(tiles);
const railGeo=new T.CylinderGeometry(.13,.13,26.7,10),railCore=new T.CylinderGeometry(.075,.075,26.85,10),railMat=new T.MeshBasicMaterial({color:0x55ff55}),railLight=new T.MeshBasicMaterial({color:0xe2ffce}),railEndGeo=new T.SphereGeometry(.43,14,9),railEndMat=mat(0xc855db,0x43004c);for(const x of [-9.55,9.55])for(const y of [.65,1.6]){const rail=new T.Mesh(railGeo,railMat);rail.rotation.x=Math.PI/2;rail.position.set(x,y,0);s.add(rail);const core=new T.Mesh(railCore,railLight);core.rotation.x=Math.PI/2;core.position.set(x,y+.045,0);s.add(core);for(const z of [-13.48,13.48]){const end=new T.Mesh(railEndGeo,railEndMat);end.scale.y=.7;end.position.set(x,y,z);s.add(end);}}
let seed=31415;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
const skyTex=tex(1024,512,(g,w,h)=>{const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,'#1b092b');grad.addColorStop(.32,'#a0187f');grad.addColorStop(.53,'#4f125f');grad.addColorStop(1,'#170828');g.fillStyle=grad;g.fillRect(0,0,w,h);for(let y=95;y<260;y+=15){g.fillStyle='rgba(255,24,164,.36)';g.fillRect(0,y,w,5);}for(let i=0;i<420;i++){const x=rnd()*w,y=rnd()*h;g.fillStyle='rgba(255,218,250,'+(.10+rnd()*.45)+')';g.fillRect(x,y,1+rnd()*1.8,1+rnd()*1.8);}});const sky=new T.Mesh(new T.CylinderGeometry(82,82,125,48,1,true),new T.MeshBasicMaterial({map:skyTex,side:T.BackSide,depthWrite:false}));sky.position.y=-13;sky.renderOrder=-10;s.add(sky);
const cityTex=tex(64,128,(g,w,h)=>{g.fillStyle='#130d25';g.fillRect(0,0,w,h);for(let y=6;y<124;y+=8)for(let x=5;x<60;x+=8){g.fillStyle=rnd()>.55?'#48266b':'#211633';g.fillRect(x,y,2,4);}}),cityMat=new T.MeshBasicMaterial({map:cityTex,color:0x9b80b1});const skyline=new T.InstancedMesh(boxGeo,cityMat,64),tower=new T.Object3D();
for(let i=0;i<64;i++){
 const a=i*Math.PI/32,rad=38+rnd()*12,h=5+rnd()*20,w=1.4+rnd()*2.9;
 tower.position.set(Math.cos(a)*rad,h/2-9,Math.sin(a)*rad);tower.scale.set(w,h,w);
 tower.updateMatrix();skyline.setMatrixAt(i,tower.matrix);
}
skyline.instanceMatrix.needsUpdate=true;s.add(skyline);
const starPos=[];for(let i=0;i<300;i++)starPos.push((rnd()-.5)*140,-3-rnd()*30,(rnd()-.5)*140);const starGeo=new T.BufferGeometry();starGeo.setAttribute('position',new T.Float32BufferAttribute(starPos,3));s.add(new T.Points(starGeo,new T.PointsMaterial({color:0xf0c6ef,size:.105,transparent:true,opacity:.65}))); 
// Shared low-poly avatar geometry, with a hooded grey outfit inspired by the reference.
const avatarGeo=new T.SphereGeometry(1,32,24),avatarMats={skin:mat(0xffcb98),dark:mat(0x32383f),grey:mat(0x66757c),light:mat(0x87969d),white:mat(0xe5e8e5),eyes:mat(0x20282d),peach:mat(0xffa66e)};
function sphere(p,m,x,y,z,sx,sy,sz){let o=new T.Mesh(avatarGeo,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);p.add(o);return o}
const gloveMat=mat(0xe83e40),shieldMat=new T.MeshStandardMaterial({color:0x56dfff,transparent:true,opacity:.22,roughness:.5});
const contactMap=tex(64,64,(g,w,h)=>{
 const shade=g.createRadialGradient(w/2,h/2,1,w/2,h/2,w/2);
 shade.addColorStop(0,'rgba(9,19,29,.84)');shade.addColorStop(.5,'rgba(9,19,29,.56)');
 shade.addColorStop(1,'rgba(9,19,29,0)');g.fillStyle=shade;g.fillRect(0,0,w,h);
});
const shadowGeo=new T.PlaneGeometry(1.25,1.25);const punchIcon=tex(128,128,(g,w,h)=>{g.fillStyle='white';g.beginPath();g.roundRect(6,7,116,94,15);g.fill();g.beginPath();g.moveTo(48,96);g.lineTo(63,118);g.lineTo(79,96);g.fill();g.font='74px sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('🥊',64,55);});
function person(shirt,hat){const g=new T.Group(),body=new T.Group();s.add(g);g.add(body);const own=shirt===0xf77a20,cloth=mat(shirt),hood=mat(hat),skin=avatarMats.skin,boot=avatarMats.dark;
 const head=new T.Group();head.position.y=.99;body.add(head);
 // One continuous rounded head, with small ears, curved cap and inset facial details.
 sphere(head,skin,0,.20,.015,.365,.365,.345);
 for(const x of [-1,1])sphere(head,skin,x*.336,.155,.006,.071,.105,.068);
 sphere(head,hood,0,.405,-.025,.385,.186,.353);
 sphere(head,hood,0,.322,.232,.327,.055,.244);
 sphere(head,hood,0,.55,-.03,.057,.032,.057);
 for(const x of [-.112,.112]){sphere(head,avatarMats.eyes,x,.195,.329,.032,.054,.022);}
 sphere(head,skin,0,.119,.351,.059,.047,.049);
 const smile=mat(0x924c36);sphere(head,smile,0,.051,.327,.066,.013,.012);
 // Rounded tapered shirt, short chunky legs and mitten-like hands.
 const pants=mat(0x2858c9);sphere(body,pants,0,.425,-.012,.259,.175,.207);
 sphere(body,cloth,0,.695,-.015,.285,.315,.225);sphere(body,cloth,0,.87,-.022,.24,.14,.208);
 sphere(body,skin,0,.978,0,.125,.09,.13);
 const legs=[],arms=[];for(const x of [-1,1]){
  const l=new T.Group();l.position.set(x*.13,.43,0);body.add(l);
  sphere(l,pants,0,-.116,0,.124,.199,.126);sphere(l,boot,0,-.314,.062,.141,.113,.191);
  sphere(l,own?avatarMats.white:avatarMats.grey,0,-.382,.069,.141,.042,.177);legs.push(l);
  const a=new T.Group();a.position.set(x*.24,.80,-.006);body.add(a);
  sphere(a,cloth,x*.048,-.062,0,.129,.15,.128);
  sphere(a,skin,x*.081,-.196,.012,.102,.136,.105);
  sphere(a,skin,x*.087,-.30,.025,.113,.105,.108);sphere(a,skin,x*.03,-.264,.079,.049,.062,.059);arms.push(a);
 }
 const ballMesh=sphere(g,mat(0x43c9ea,0x123752),0,.46,0,.46,.46,.46);ballMesh.visible=false;const shadow=new T.Mesh(shadowGeo,new T.MeshBasicMaterial({map:contactMap,transparent:true,opacity:.72,depthWrite:false}));shadow.rotation.x=-Math.PI/2;shadow.position.y=.056;g.add(shadow);const glove=sphere(arms[1],gloveMat,.08,-.30,.025,.15,.15,.15);glove.visible=false;const bubble=sphere(g,shieldMat,0,.76,0,.68,.91,.68);bubble.visible=false;const icon=new T.Sprite(new T.SpriteMaterial({map:punchIcon,depthTest:false}));icon.position.set(0,2.13,0);icon.scale.set(.84,.84,1);icon.visible=false;g.add(icon);
 const floorMeshes=[];if(typeof body.traverse==='function')body.traverse(o=>{if(o.isMesh&&o.geometry===avatarGeo)floorMeshes.push(o);});
 return {g,icon,body,head,legs,arms,glove,bubble,ballMesh,shadow,floorMeshes,x:0,z:0,y:0,vy:0,vx:0,vz:0,fall:false,dir:0,ground:true,support:null,dive:0,usedDive:false,recover:0,phase:0,pose:0,tilt:0,stumble:0,cd:{},attack:null,shield:0,impulse:0,slide:0,clutch:0,rearReturn:false,rearDiveReturn:false,spikeGrace:0,jumpBuffer:0,coyote:0,powerLanding:false,ball:0,boost:0,invis:0,disabled:0};}
const lobbyScene=new T.Scene();lobbyScene.background=new T.Color(0x238fe3);lobbyScene.add(new T.HemisphereLight(0xffffff,0x4f80ac,1.1));const lobbyLight=new T.DirectionalLight(0xffefd7,1.15);lobbyLight.position.set(-3,6,4);lobbyScene.add(lobbyLight);const lobbyCamera=new T.PerspectiveCamera(36,innerWidth/innerHeight,.1,30),preview=person(0xf77a20,0x65d32f);s.remove(preview.g);lobbyScene.add(preview.g);preview.g.position.set(0,0,0);preview.g.rotation.y=0;const p=person(0xf77a20,0x65d32f),bot=person(0xffaf68,0xf6c0a1);p.body.scale.setScalar(1.02);bot.body.scale.setScalar(1.02);const botPool=[bot,...Array.from({length:23},(_,i)=>person([0xff395c,0x446aff,0x58e3a8,0xb86afd,0xffd24b,0xeeeeee][i%6],[0xf5c13b,0x344c95,0xee5685,0xa7dd37][i%4]))];let bots=botPool.slice(0,12),botCount=12,partyHost=false,partyOwner=null;for(const b of botPool)b.g.visible=false;let mode="classic",party=null,epoch=0,peers=new Map(),brokenOnline=new Set(),deaths=0;let drill=-1;let walls=[],keys={},joy={x:0,y:0},running=false,time=0,next=0,count=0,ended=false,clock=0;
// 0=open, 1=low, 2=tall, 3=cracked bottom cube + solid top, 4=cracked low cube, -1=low bar, -2=high bar.
const patterns=[[1,0,1,0,1,0,1,0,1],[0,1,1,0,1,1,0,1,1],[1,1,1,1,1,1,1,1,1],[2,2,2,0,0,2,2,2,2],[3,2,0,2,2,2,0,2,3],[2,2,2,2,2,2,2,2,2],[6,2,2,6,0,6,2,2,6],[6,2,2,2,6,2,2,2,6],[2,2,-2,-2,2,-2,-2,2,2],[2,0,2,0,2,0,2,0,2],[0,2,0,2,2,2,0,2,0],[6,3,2,6,0,6,2,3,6],[2,2,2,2,12,2,2,2,2],[6,2,2,6,2,2,6,2,6],[9,9,0,9,9,9,0,9,9],[2,2,2,2,2,2,2,2,2]];
const phasePools=[[0,1,2,3],[4,3,5,6,9],[8,10,7,11,12],[13,14,12,6,15,8,11]];function patternAt(id){const phase=Math.min(3,Math.floor(id/8)),pool=phasePools[phase],k=id-phase*8;return patterns[pool[k%pool.length]];}
// A single beveled tile texture per colour: soft bright borders, no individual edge draw call.
const wallGeo=new T.BoxGeometry(1.96,1.28,1.05,3,3,3),wp=wallGeo.attributes.position,wn=wallGeo.attributes.normal;for(let i=0;i<wp.count;i++){const x=wp.getX(i),y=wp.getY(i),z=wp.getZ(i),cx=Math.max(-.935,Math.min(.935,x)),cy=Math.max(-.595,Math.min(.595,y)),cz=Math.max(-.48,Math.min(.48,z)),dx=x-cx,dy=y-cy,dz=z-cz,n=Math.hypot(dx,dy,dz)||1;wp.setXYZ(i,cx+.045*dx/n,cy+.045*dy/n,cz+.045*dz/n);if(dx||dy||dz)wn.setXYZ(i,dx/n,dy/n,dz/n);}wp.needsUpdate=wn.needsUpdate=true;
const wallMats=[0x1688ff,0xffd21c,0xff167c,0xa42bff,0x7bee16,0x1688ff,0xffd21c,0xff167c].map(color=>{const rgb=[(color>>16)&255,(color>>8)&255,color&255],shade=k=>'rgb('+rgb.map(n=>Math.round(n*k)).join(',')+')',bright='rgb('+rgb.map(n=>Math.round(n+(255-n)*.58)).join(',')+')';const map=tex(128,128,(g,w,h)=>{g.fillStyle=bright;g.fillRect(0,0,w,h);const grad=g.createLinearGradient(0,0,0,h);grad.addColorStop(0,shade(1));grad.addColorStop(1,shade(.78));g.fillStyle=grad;g.fillRect(4,4,w-8,h-8);g.strokeStyle=shade(.91);g.lineWidth=1;g.strokeRect(5,5,w-10,h-10);});return new T.MeshStandardMaterial({color:0xffffff,map,emissive:0xffffff,emissiveMap:map,emissiveIntensity:.08,roughness:.7});});const crackMat=mat(0x572c21),barMat=mat(0x63ff35,0x246900),barGeo=new T.CylinderGeometry(.23,.23,1,12),crackGeo=new T.BoxGeometry(.068,.40,.03);
const brittleMat=mat(0xffb351,0x382009),steelMat=mat(0x252731),boltGeo=new T.SphereGeometry(.115,10,8),boltMat=mat(0xe4e9f4);
const spikeMat=mat(0xd8dce6),spikeGeo=new T.CylinderGeometry(0,.15,.42,5),wallPool=[];
function newWall(){const group=new T.Group(),parts=[],bars=[];for(let i=0;i<27;i++){const b=new T.Mesh(wallGeo,wallMats[0]);const cracks=new T.Group();for(const sign of [-1,1])for(let j=0;j<3;j++){const q=new T.Mesh(crackGeo,crackMat);q.position.set(-.12+j*.12,.34-j*.26,sign*.535);q.rotation.z=j%2?-.7:.55;cracks.add(q)}b.add(cracks);b.userData.cracks=cracks;const spikes=new T.Group();for(let j=0;j<4;j++){const sp=new T.Mesh(spikeGeo,spikeMat);sp.position.set(-.72+j*.48,.85,0);spikes.add(sp)}for(const sign of [-1,1]){const bolt=new T.Mesh(boltGeo,boltMat);bolt.position.set(0,0,sign*.535);bolt.scale.z=.35;spikes.add(bolt);}spikes.visible=false;b.add(spikes);b.userData.spikes=spikes;group.add(b);b.visible=false;parts.push(b)}for(let i=0;i<4;i++){const b=new T.Mesh(barGeo,barMat);b.rotation.z=Math.PI/2;b.visible=false;group.add(b);bars.push(b)}group.visible=false;s.add(group);return {group,parts,bars,blocks:[],born:0,prevZ:-15}}
function release(w){for(const a of [p,...bots])if(a.support?.w===w)a.support=null;w.group.visible=false;if(Number.isInteger(w.id))for(let i=0;i<w.blocks.length;i++)brokenOnline.delete(w.id+':'+i);wallPool.push(w)}
for(let i=0;i<6;i++)wallPool.push(newWall());
function wave(born){let w=wallPool.pop()||newWall(),pattern=(!party&&mode==='practice'&&drill>=0?patterns[drill]:patternAt(count)),color=wallMats[pattern.some(v=>v<0)?3:Math.floor(count/2)%wallMats.length],k=0,nbar=0;count++;w.blocks=[];w.born=born;w.id=count-1;for(let i=0;i<pattern.length;i++){const h=pattern[i];if(h<0){let end=i;while(end+1<pattern.length&&pattern[end+1]===h)end++;const width=2*(end-i+1)+.06,x=-8+(i+end),y=h===-1?.63:1.55,b=w.bars[nbar++];b.position.set(x,y,0);b.scale.y=width;b.visible=true;w.blocks.push({x,half:width/2,bottom:y-.23,h:y+.23,depth:.23,bar:true,mesh:b,broken:false});i=end;continue}for(let j=0;j<(h===3||h===6||h===9||h===10||h===11?2:h===4||h===5||h===8?1:h===7||h===12?3:h);j++){const b=w.parts[k++],cracked=((h===3||h===4)&&j===0)||(h===11&&j===1)||(h===12&&j===2);b.material=color;const row=j+(h===8?1:0);b.position.set(-8+i*2,.64+row*1.28,0);b.userData.cracks.visible=cracked;const spike=(h===5||h===6)&&j===(h===6?1:0);b.userData.spikes.visible=spike;if(h===5||h===6)b.material=steelMat;b.scale.z=h===9?2.0:1;b.visible=true;w.blocks.push({x:-8+i*2,half:.98,bottom:row*1.28,h:(row+1)*1.28,depth:.525*b.scale.z,cracked,spike,mesh:b,broken:false})}}for(;k<w.parts.length;k++)w.parts[k].visible=false;for(;nbar<w.bars.length;nbar++)w.bars[nbar].visible=false;w.group.position.set(0,0,-15);w.prevZ=-15;w.prevY=0;w.group.visible=true;for(let i=0;i<w.blocks.length;i++){const b=w.blocks[i];if(b.cracked&&brokenOnline.has(w.id+':'+i)){b.broken=true;b.mesh.visible=false}}walls.push(w)}
function resetActor(a,x,z){Object.assign(a,{x,z,y:0,vy:0,vx:0,vz:0,fall:false,ground:true,support:null,playerSupport:null,spawnVersion:(a.spawnVersion||0)+1,dive:0,usedDive:false,recover:0,phase:0,pose:0,tilt:0,stumble:0,dir:Math.PI,cd:{},attack:null,shield:0,impulse:0,slide:0,clutch:0,rearReturn:false,rearDiveReturn:false,spikeGrace:0,jumpBuffer:0,coyote:0,powerLanding:false,inputX:0,inputZ:0,wallRide:0,wallHopped:false,tucked:false,landing:0,wasGround:true,diveStop:0,diveAir:false,diveVisual:0,diveBlend:0,landingDive:0,groundGlide:0,edgePush:0,ball:0,boost:0,invis:0,disabled:0,history:[],historyTick:0,underGrace:0,underWall:null,ballHit:false});a.g.position.set(x,0,z);a.g.rotation.set(0,a.dir,0);a.body.rotation.set(0,0,0);a.body.position.set(0,0,0);a.body.scale.setScalar(1.02);a.head.rotation.set(0,0,0);for(const limb of [...a.arms,...a.legs])limb.rotation.set(0,0,0);a.glove.visible=a.bubble.visible=a.ballMesh.visible=a.icon.visible=false;a.body.visible=true;}
function normalizeCount(n){const k=Number(n);return Number.isFinite(k)?Math.max(0,Math.min(24,Math.round(k))):12;}
function spawnBot(b,i){const spots=[-7,-4.7,-2.35,0,2.35,4.7,7];const x=spots[i%7],z=2.2-Math.floor(i/7)*2.1;resetActor(b,x,z);b.homeX=x;b.homeZ=z;b.g.visible=true;}
function applyBotCount(n, fresh=false){botCount=normalizeCount(n);const old=bots.length;bots=botPool.slice(0,botCount);for(let i=0;i<botPool.length;i++){const b=botPool[i];if(i>=botCount||party&&!partyHost){b.g.visible=false;continue;}if(fresh||i>=old)spawnBot(b,i);}
 $('botCount').value=String(botCount);$('liveBotCount').value=String(botCount);$('liveBotCount').disabled=!!party&&!partyHost;$('botSettings').hidden=!running;$('botHint').textContent=party&&!partyHost?'Partyhost bepaalt het aantal bots.':'';
}
function refreshPartySettings(q){if(!party||!q)return;const was=partyHost;partyOwner=q.host;partyHost=!!sock&&q.host===sock.id;applyBotCount(q.botCount,partyHost&&!was);if(partyHost&&!was){for(const [i,b] of bots.entries()){const a=peers.get('bot:'+i),pose=a?.target;if(pose){Object.assign(b,{x:pose.x,y:pose.y,z:pose.z,dir:pose.dir,ground:pose.ground,fall:pose.y< -3.4});b.g.visible=pose.y> -5;s.remove(a.g);peers.delete('bot:'+i);}}}}
$('liveBotCount').onchange=()=>{const n=normalizeCount($('liveBotCount').value);if(party){if(partyHost)sock.emit('bd:botCount',n);else $('liveBotCount').value=String(botCount);}else applyBotCount(n);};
$('botCount').onchange=()=>{const n=normalizeCount($('botCount').value);if(party&&partyHost)sock.emit('bd:botCount',n);else if(!party)botCount=n;};
function reset(){for(let w of walls)release(w);walls=[];resetActor(p,0,5);applyBotCount(botCount,true);time=0;next=0;count=0;deaths=0;clock=3;go=0;ended=false;running=true;keys={};joy={x:0,y:0};camX=p.x;camZ=p.z;$('score').textContent=mode==='classic'?(botCount?'0/'+botCount:'Solo'):'0×';$('timer').textContent='00:00:00';$('status').textContent='';$('abilityStatus').textContent='';abilityNotice=0;pendingBreaks=[];$('menu').hidden=true;$('msg').textContent='3';syncWaves(0)}
const MOVE_SPEED=5.45,DIVE_SPEED=7.10,DIVE_TIME=.36,GROUND_GLIDE_TIME=.38,GLIDE_RISE_TIME=.18,SLIDE_SPEED=7.9,GRAVITY=21,EDGE_REACH=1.45,EDGE_DEPTH=-1.65;
function outside(a){
 // The actual outer deck is 18.35 by 26.35. Include its visible rim.
 const dx=Math.abs(a.x)-9.175,dz=Math.abs(a.z)-13.175;
 if(dx>0||dz>0)return Math.hypot(Math.max(0,dx),Math.max(0,dz));
 // Same quadratic corner shape as outline(); no square invisible corner.
 if(dx>-.55&&dz>-.55){const corner=1-Math.sqrt(Math.max(0,-dx/.55))-Math.sqrt(Math.max(0,-dz/.55));if(corner>1e-8)return corner*.55;}
 return 0;
}
function onDeck(a){return outside(a)===0;}
// Absolute final floor constraint. Apply before movement and after ALL collision
// resolution, including early-return paths. Never resurrect a genuine outside fall.
function recoverDeck(a){
 if(!onDeck(a))return;
 if(a.fall||a.y<0){const rising=!a.fall&&a.vy>0;a.y=0;a.fall=false;a.support=null;a.playerSupport=null;
  if(!rising){a.vy=0;a.ground=true;a.coyote=0;a.wallHopped=false;a.clutch=0;a.rearReturn=false;a.rearDiveReturn=false;}
 }
}
function ejectLaser(a,oldX){
 // Eliminate towards the side, rather than letting an eliminated avatar sink
 // vertically through the visible rim. Do not recover a laser elimination.
 const sign=Math.sign(a.x)||Math.sign(oldX)||1;
 a.x=sign*Math.max(Math.abs(a.x),9.175+.012);a.vx=sign*Math.max(1.4,Math.abs(a.vx));
 a.fall=true;a.dive=a.slide=a.groundGlide=0;a.diveAir=false;a.tucked=false;a.support=a.playerSupport=null;a.vy=-6;a.impulse=0;a.ground=false;
}
function inward(a,ix,iz){let x=Math.abs(a.x)>9.175?-Math.sign(a.x):0,z=Math.abs(a.z)>13.175?-Math.sign(a.z):0;return x*ix+z*iz>.12;}
function inputDirection(a){const ix=a.inputX||0,iz=a.inputZ||0;return Math.hypot(ix,iz)>.12?Math.atan2(ix,iz):a.dir;}
function beginDive(a){
 a.groundGlide=0;a.tucked=true;a.usedDive=true;a.dive=DIVE_TIME;a.diveAir=true;a.diveVisual=0;a.landingDive=0;
 // Retain a little of the take-off arc. A late dive arrests part of the fall.
 if(!(a.clutch&&a.vy>0)&&!(a.ball>0&&a.vy>0)){
  a.vy=a.vy>0?Math.min(2.5,a.vy*.42):Math.max(-2.8,a.vy*.65);a.lastDiveAt=time;
 }
 a.dir=inputDirection(a);
 if(a.z>13.175&&Math.cos(a.dir)<-.18){a.rearReturn=true;a.rearDiveReturn=true;}
 const forward=Math.sin(a.dir)*a.vx+Math.cos(a.dir)*a.vz;
 const speed=DIVE_SPEED+Math.min(.45,Math.max(0,forward-MOVE_SPEED)*.25);
 a.vx=Math.sin(a.dir)*speed;a.vz=Math.cos(a.dir)*speed;
}
function jumpActor(a){if(a.fall)return;if(a.z>13.175)a.rearReturn=true;a.jumpBuffer=.18;const edge=outside(a),ix=a.inputX||0,iz=a.inputZ||0;const towards=inward(a,ix,iz)||inward(a,a.vx,a.vz)||inward(a,Math.sin(a.dir),Math.cos(a.dir));
 // The recovery is one timed jump per excursion; no invisible floor, no repeat rescue in midair.
 if(edge>0&&edge<=EDGE_REACH&&a.y<=.1&&a.y>=EDGE_DEPTH&&!a.clutch&&(towards||a.edgePush>0)){a.clutch=1;a.ground=false;a.support=null;a.playerSupport=null;a.vy=8.5;a.usedDive=false;a.dive=0;a.diveAir=false;a.tucked=false;a.slide=a.groundGlide=0;a.tucked=false;a.diveAir=false;a.diveStop=0;a.recover=0;a.stumble=0;a.impulse=0;a.jumpBuffer=0;a.coyote=0;if(Math.hypot(ix,iz)>.1){a.vx+=(ix*MOVE_SPEED-a.vx)*.72;a.vz+=(iz*MOVE_SPEED-a.vz)*.72;}return;}
 if(a.impulse>.15)return;a.jumpBuffer=.18;if(!a.ground&&!a.wallHopped&&a.vy<2.6){const contact=walls.some(w=>w.blocks.some(b=>!b.broken&&!b.spike&&Math.abs(a.x-b.x)<=b.half+BODY_RADIUS+.09&&Math.abs(a.z-w.group.position.z)<=b.depth+BODY_RADIUS+.11&&a.y>=b.h+w.group.position.y-.75&&a.y<b.h+w.group.position.y+.10));if(contact){a.wallHopped=true;a.wallRide=.3;a.vy=6.9;a.dive=0;a.diveAir=false;a.tucked=false;a.recover=0;a.usedDive=false;a.jumpBuffer=0;return;}}if(a.ball>0&&!a.ground&&a.vy<0&&a.y>=0&&a.y<.85)return;if(!a.ground&&a.vy<0&&walls.some(w=>w.blocks.some(b=>b.spike&&!b.broken&&solidOverlap(a,b,w.group.position.z)&&a.y>=b.h+(w.group.position.y||0)-.03&&a.y-b.h-(w.group.position.y||0)<.65)))return;if(a.recover>0||a.stumble>.12)return;if(a.ground||a.coyote>0){a.jumpBuffer=0;a.coyote=0;a.groundGlide=0;a.diveStop=0;a.tucked=false;a.ground=false;a.support=null;a.playerSupport=null;a.vy=a.ball>0?12.4:8.85;a.usedDive=false;}else if(!a.usedDive&&a.y>EDGE_DEPTH){a.jumpBuffer=0;beginDive(a);}}
let cameraYaw=0,cameraPitch=.62,cameraDrag=null;function worldInput(x,z){const co=Math.cos(cameraYaw),si=Math.sin(cameraYaw);return [x*co+z*si,-x*si+z*co];}function readInput(){let x=joy.x+(isHeld('right')?1:0)-(isHeld('left')?1:0),z=joy.y+(isHeld('backward')?1:0)-(isHeld('forward')?1:0),n=Math.max(1,Math.hypot(x,z));return worldInput(x/n,z/n);}function jump(){if(!running||clock>0||ended||!$('settingsPanel').hidden)return;[p.inputX,p.inputZ]=readInput();jumpActor(p)}
const ABILITIES={punch:7,slide:9,shield:12,power:10,slap:8,ball:11,rewind:15,boost:10,invis:12,spin:9,shutdown:13};const abilityNames={power:"Power Jump",ball:"Ball",invis:"Invisibility",shutdown:"Shutdown"};let abilityNotice=0,pendingBreaks=[];
function notice(text){$('abilityStatus').textContent=text;abilityNotice=1.6;}
function opponent(a){if(a!==p)return p;return bots.filter(b=>b.g.visible&&!b.fall).sort((b,c)=>Math.hypot(b.x-a.x,b.z-a.z)-Math.hypot(c.x-a.x,c.z-a.z))[0]||null;}function punchInfo(a,b,kind='punch',superPunch=false){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz),fx=Math.sin(a.dir),fz=Math.cos(a.dir),dot=d>.001?(dx*fx+dz*fz)/d:1;if(kind==='spin'||kind==='shutdown')return d<= (kind==='spin'?1.85:2.4)&&Math.abs(a.y-b.y)<1.1;const range=kind==='slap'?1.65:kind==='slide'?1.6:superPunch?2.05:1.70;return d<=range&&Math.abs(a.y-b.y)<(kind==='slide'?.65:1.05)&&dot>=Math.cos((kind==='slap'?65:kind==='slide'?45:superPunch?34:32)*Math.PI/180);}
function clearShot(a,b){for(const w of walls)for(const q of w.blocks){if(q.broken)continue;for(let i=1;i<5;i++){const t=i/5,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,y=a.y+(b.y-a.y)*t+.7;if(Math.abs(x-q.x)<q.half&&Math.abs(z-w.group.position.z)<q.depth&&y>q.bottom+w.group.position.y&&y<q.h+w.group.position.y)return false;}}return true;}
function knock(a,dx,dz,force,up,stun){if(a.shield>0||a.fall)return false;a.vx=dx*force;a.vz=dz*force;a.vy=up;a.ground=false;a.support=null;a.playerSupport=null;a.dive=a.slide=a.groundGlide=0;a.diveAir=false;a.tucked=false;a.diveStop=0;a.recover=0;a.impulse=stun;a.stumble=stun;a.usedDive=false;return true;}
const fragments=[],fragmentGeo=new T.BoxGeometry(.19,.19,.19);function scatter(w,b){for(let i=0;i<11&&fragments.length<160;i++){const m=new T.Mesh(fragmentGeo,b.mesh.material);m.position.set(b.x+(rnd()-.5)*1.3,(b.bottom+b.h)/2+w.group.position.y+(rnd()-.5)*.8,w.group.position.z+(rnd()-.5)*.8);s.add(m);fragments.push({m,x:(rnd()-.5)*5,y:2+rnd()*3,z:(rnd()-.5)*5,t:.55+rnd()*.3});}}function animateFragments(dt){for(let i=fragments.length-1;i>=0;i--){const f=fragments[i];f.t-=dt;f.y-=14*dt;f.m.position.x+=f.x*dt;f.m.position.y+=f.y*dt;f.m.position.z+=f.z*dt;f.m.rotation.x+=dt*6;f.m.rotation.z+=dt*3;if(f.t<=0){s.remove(f.m);fragments.splice(i,1);}}}function breakBlock(w,b,actor=p){if(b.broken)return;scatter(w,b);b.broken=true;b.mesh.visible=false;if(actor===p&&party&&sock?.connected&&Number.isInteger(w.id)){const q={wave:w.id,part:w.blocks.indexOf(b)};if(p.attack?.kind==='slide'&&!p.attack.hit)pendingBreaks.push(q);else{sock.emit('bd:pose',{x:p.x,y:p.y,z:p.z,dir:p.dir,dive:p.dive>0,prone:p.diveAir||p.tucked||p.diveStop>0,glide:p.groundGlide>0,slide:p.slide>0,ground:p.ground});sock.emit('bd:break',q);}}}
function performAbility(a,kind){if(!Object.hasOwn(ABILITIES,kind)||a.fall||a.impulse>.15||a.disabled>0||a.cd[kind]>0||a.attack&&!(kind==='punch'&&a.attack.kind==='slide'&&a.attack.t<.37))return false;const superPunch=kind==='punch'&&(((a.dive>0||a.groundGlide>0||a.slide>0)&&Math.hypot(a.vx,a.vz)>3.6)||(!a.ground&&Math.abs(a.vy)>1.4&&Math.hypot(a.vx,a.vz)>3.2));const highPunch=superPunch&&a.y>.48;if(kind==='punch')a.dir=inputDirection(a);a.cd[kind]=ABILITIES[kind];
 if(['ball','rewind','boost','invis'].includes(kind)){
 if(kind==='rewind'){if(a.rearReturn||a.z>13.175){a.cd[kind]=0;return false;}const hist=a.history||[];const old=hist.find(q=>q.safe&&time-q.t>=1.0&&time-q.t<=2.5&&walls.every(w=>w.blocks.every(b=>b.broken||Math.abs(q.x-b.x)>b.half+.5||Math.abs(q.z-w.group.position.z)>b.depth+.5||q.y>=b.h+w.group.position.y)));if(!old){a.cd[kind]=0;return false;}Object.assign(a,{x:old.x,y:old.y,z:old.z,vx:0,vz:0,vy:0,ground:true,support:null,playerSupport:null,dive:0,diveAir:false,tucked:false,diveStop:0,slide:0,usedDive:false,clutch:0,rearReturn:false,rearDiveReturn:false,impulse:0,recover:0,stumble:0,underWall:null,underGrace:0});}
 if(kind==='ball'){a.ballHit=false;a.ball=2.8;a.vy=Math.max(a.vy,7.8);a.ground=false;a.support=null;a.playerSupport=null;a.usedDive=false;}
 if(kind==='boost')a.boost=1.65;
 if(kind==='invis')a.invis=2.4;
 if(a===p&&party)sock.emit('bd:ability',{kind});if(a===p)notice(abilityNames[kind]||kind.toUpperCase());return true;
 }
 if(kind==='shield'){a.shield=2;if(a===p&&party)sock.emit('bd:ability',{kind});else if(!party){const b=opponent(a);if(!b)return true;const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>0&&d<1.6&&Math.abs(a.y-b.y)<1&&clearShot(a,b))knock(b,dx/d,dz/d,5,2,.22);}return true;}
 if(kind==='power'){if(a.y<EDGE_DEPTH||outside(a)>EDGE_REACH+1){a.cd[kind]=0;return false;}a.powerLanding=true;a.vy=Math.max(a.vy,12.6);a.ground=false;a.support=null;a.playerSupport=null;a.usedDive=false;a.dive=0;a.diveAir=false;a.tucked=false;if(a===p&&party)sock.emit('bd:ability',{kind});return true;}
 if(kind==='slide'){a.tucked=true;a.slide=.48;a.groundGlide=0;a.dive=0;a.diveAir=false;a.diveVisual=0;a.dir=inputDirection(a);a.vx=Math.sin(a.dir)*SLIDE_SPEED;a.vz=Math.cos(a.dir)*SLIDE_SPEED;a.attack={kind,t:.48,hit:false,superPunch:false};}
 else {a.attack={kind,t:.32,hit:false,superPunch,highPunch};if(!superPunch){a.vx*=.65;a.vz*=.65;}}
 return true;}
function ability(kind){if(running&&clock<=0&&!ended&&$('settingsPanel').hidden){[p.inputX,p.inputZ]=readInput();performAbility(p,kind);}}
function updateAbilities(a,dt){for(const k of Object.keys(ABILITIES))a.cd[k]=Math.max(0,(a.cd[k]||0)-dt);a.shield=Math.max(0,a.shield-dt);const at=a.attack;if(!at)return;at.t-=dt;if(at.t<=0){a.attack=null;return;}if(!at.hit&&at.t<=(at.kind==='slide'?.40:.20)){const kind=at.kind,superPunch=at.superPunch;
 if(a===p&&party){if(at.lastTry!==undefined&&at.lastTry-at.t<.055)return;const retry=at.lastTry!==undefined;at.lastTry=at.t;sock.emit('bd:pose',{x:p.x,y:p.y,z:p.z,dir:p.dir,dive:p.dive>0,prone:p.diveAir||p.tucked||p.diveStop>0,glide:p.groundGlide>0,slide:p.slide>0,ground:p.ground});sock.emit('bd:ability',{kind,superPunch,highPunch:at.highPunch,retry});for(const q of pendingBreaks.splice(0))sock.emit('bd:break',q);}
 else if(party&&partyHost&&a!==p){const index=bots.indexOf(a);if(index>=0&&kind==='punch'){at.hit=true;sock.emit('bd:botAttack',{index,target:a.botTarget||sock.id,x:a.x,y:a.y,z:a.z,dir:a.dir});}}else {const b=(a===p?bots:[p]).filter(b=>b.g.visible&&!b.fall&&punchInfo(a,b,kind,superPunch)&&clearShot(a,b)).sort((b,c)=>Math.hypot(b.x-a.x,b.z-a.z)-Math.hypot(c.x-a.x,c.z-a.z))[0];if(b){at.hit=true;const radial=kind==='spin'||kind==='shutdown',angle=radial?Math.atan2(b.x-a.x,b.z-a.z):a.dir;const force=kind==='spin'?8:kind==='slide'?8:kind==='slap'?8.5:superPunch?14.5:9.5,up=kind==='slide'?2.8:superPunch?(at.highPunch?7.2:3.4):4.7;if(kind==='shutdown'){if(!b.shield)b.disabled=2.5;}else knock(b,Math.sin(angle),Math.cos(angle),force,up,superPunch?.72:.46);}}
 if(kind==='slide')for(const w of walls)for(const b of w.blocks)if(b.cracked&&!b.broken&&a.y<b.h+w.group.position.y&&a.y+.7>b.bottom+w.group.position.y&&Math.abs(a.x-b.x)<b.half+.5&&Math.abs(a.z-w.group.position.z)<b.depth+1.1)breakBlock(w,b,a);
 }if(at.t<=0)a.attack=null;}
const sock=typeof io==='function'?io():null;function solo(m){if(sock)sock.emit('bd:leave');party=null;partyHost=false;partyOwner=null;brokenOnline.clear();for(const a of peers.values())s.remove(a.g);peers.clear();mode=m;botCount=normalizeCount($('botCount').value);reset()}$('play').onclick=()=>solo('classic');$('practice').onclick=()=>{drill=Number($('drill').value);solo('practice')};$('party').onclick=()=>{if(!sock?.connected){$('status').textContent='Server niet verbonden';return}sock.emit('bd:join',$('room').value.trim().toUpperCase(),normalizeCount($('botCount').value),res=>{if(!res.ok){$('status').textContent=res.error;return}party=res.code;partyOwner=res.host;partyHost=res.host===sock.id;botCount=normalizeCount(res.botCount);epoch=Date.now()-res.elapsed;mode='practice';reset();brokenOnline=new Set(Array.isArray(res.broken)?res.broken:[]);clock=0;time=Math.max(0,Number(res.elapsed)||0)/1000;syncWaves(time);for(const w of walls)for(const [i,b] of w.blocks.entries())if(b.cracked&&brokenOnline.has(w.id+':'+i)){b.broken=true;b.mesh.visible=false;}$('msg').textContent='GO!';go=.65;});};if(sock){sock.on('bd:settings',refreshPartySettings);sock.on('bd:botDisabled',q=>{if(partyHost&&Number.isInteger(q?.index)&&bots[q.index])bots[q.index].disabled=2.5;});sock.on('bd:botImpact',q=>{if(!partyHost||!q||!Number.isInteger(q.index)||!['dx','dz','force','up','stun'].every(k=>Number.isFinite(q[k])))return;const b=bots[q.index];if(b)knock(b,q.dx,q.dz,q.force,q.up,q.stun);});sock.on('bd:poses',rows=>{if(!party)return;let ids=new Set();for(const q of rows){if(q.id===sock.id||(partyHost&&String(q.id).startsWith('bot:')))continue;ids.add(q.id);let a=peers.get(q.id);if(!a){const i=Number(q.index)-1;a=q.bot?(i<0?person(0xffaf68,0xf6c0a1):person([0xff395c,0x446aff,0x58e3a8,0xb86afd,0xffd24b,0xeeeeee][i%6],[0xf5c13b,0x344c95,0xee5685,0xa7dd37][i%4])):person(0x49b8ff,0xffd12a);peers.set(q.id,a)}a.g.visible=q.y> -5;a.target={x:q.x,y:q.y,z:q.z,dir:q.dir,ground:q.ground,dive:q.dive===true,prone:q.prone===true,glide:q.glide===true,slide:q.slide===true,fall:q.fall===true,collidable:q.collidable!==false,received:Date.now(),ball:q.ball===true,invis:q.invis===true};if(q.bot&&q.attack&&a.lastBotAttack!==q.attack){a.attack={kind:q.attack,t:.32,hit:true};}a.lastBotAttack=q.attack||null;if(!a.ready){const initialY=onDeck(q)?Math.max(0,q.y):q.y;a.g.position.set(q.x,initialY,q.z);a.x=q.x;a.y=initialY;a.z=q.z;a.g.rotation.y=q.dir;a.ready=true;}}for(const [id,a] of peers)if(!ids.has(id)){s.remove(a.g);peers.delete(id)}});sock.on('bd:impact',q=>{if(!party||!q||!['dx','dz','force','up','stun'].every(k=>Number.isFinite(q[k])))return;knock(p,q.dx,q.dz,q.force,q.up,q.stun);});sock.on('bd:disabled',ms=>{if(party&&Number.isFinite(ms))p.disabled=clamp(ms/1000,0,3)});sock.on('bd:abilityFx',q=>{if(!party||!q)return;if(q.id===sock.id){if(q.hit&&p.attack?.kind===q.kind)p.attack.hit=true;return}const a=peers.get(q.id);if(!a)return;if(q.kind==='shield')a.shield=2;else if(q.kind==='ball')a.ball=2.8;else if(q.kind==='invis')a.invis=2.4;else if(!['power','boost','rewind'].includes(q.kind))a.attack={kind:q.kind,t:.32,hit:true,superPunch:q.superPunch};});sock.on('bd:broken',q=>{if(!party||!q||!Number.isInteger(q.wave)||!Number.isInteger(q.part))return;brokenOnline.add(q.wave+':'+q.part);const w=walls.find(w=>w.id===q.wave),b=w?.blocks[q.part];if(b?.cracked){b.broken=true;b.mesh.visible=false;}});sock.on('disconnect',()=>{party=null;partyHost=false;partyOwner=null;brokenOnline.clear();for(const a of peers.values())s.remove(a.g);peers.clear();applyBotCount(botCount,true);$('msg').textContent='Verbinding verbroken';});}const interval=()=>4.6,distance=t=>4.2*t,WALL_DROP_START=13.175+distance(2.0),WALL_DROP_END=WALL_DROP_START+distance(.25),wallY=z=>-10*Math.min(1,Math.max(0,(z-WALL_DROP_START)/(WALL_DROP_END-WALL_DROP_START)));function syncWaves(t){for(let i=walls.length-1;i>=0;i--){const w=walls[i];w.prevZ=w.group.position.z;w.prevY=w.group.position.y;w.group.position.z=-15+distance(t)-distance(w.born);w.group.position.y=wallY(w.group.position.z,w.blocks);if(w.group.position.z>=WALL_DROP_END){walls.splice(i,1);release(w)}}// Once interval reaches its floor, jump straight over historical waves.
const oldest=Math.max(0,t-12);if(next<oldest){const skip=Math.max(0,Math.floor((oldest-next)/interval()));next+=skip*interval();count+=skip;}let n=0;while(next<=t&&n++<16){const born=next;next+=interval(born);if(distance(t)-distance(born)<15+WALL_DROP_END){wave(born);walls[walls.length-1].group.position.z=-15+distance(t)-distance(born);walls[walls.length-1].group.position.y=wallY(walls[walls.length-1].group.position.z,walls[walls.length-1].blocks);walls[walls.length-1].prevZ=walls[walls.length-1].group.position.z;walls[walls.length-1].prevY=walls[walls.length-1].group.position.y}else count++}}
let sent=0;function respawn(){const cooldowns=p.cd;deaths++;const safe=[0,-4,4,-7,7].flatMap(x=>[5,0,-5,9,-9].map(z=>({x,z}))).find(q=>walls.every(w=>Math.abs(w.group.position.z-q.z)>3||w.blocks.every(b=>b.broken||Math.abs(b.x-q.x)>b.half+.5)))||{x:0,z:-10};resetActor(p,safe.x,safe.z);p.cd=cooldowns;}onkeydown=e=>{
 if(!$('settingsPanel').hidden){if(e.code==='Escape'){e.preventDefault();if(bindingTarget){bindingTarget=null;renderControls();}else closeSettings();return;}if(bindingTarget){e.preventDefault();if(!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey)assignControl(bindingTarget,e.code);return;}return;}
 if(!running||!$('menu').hidden||!$('loadout').hidden||e.ctrlKey||e.metaKey||e.altKey)return;
 if(/^(INPUT|SELECT|TEXTAREA)$/.test(e.target?.tagName||''))return;
 const action=actionFor(e.code);if(!action)return;keys[e.code]=true;e.preventDefault();if(e.repeat)return;
 if(action==='jump')jump();else if(selectedAbilities.includes(action))ability(action);
};onkeyup=e=>keys[e.code]=false;onblur=()=>{keys={};joy={x:0,y:0};pointer=null;$('knob').style.transform=''};$('jump').onpointerdown=e=>{e.preventDefault();jump()};for(const k of Object.keys(ABILITIES))$(k).onpointerdown=e=>{e.preventDefault();ability(k)};let selectedAbilities=['punch','slide','shield','power'];const icons={punch:'🥊',slide:'👟',shield:'🛡',power:'⬆',slap:'✋',ball:'🔵',rewind:'⏪',boost:'⚡',invis:'👻',spin:'🌀',shutdown:'🔇'};
try{const saved=JSON.parse(localStorage.getItem('bd-loadout'));if(Array.isArray(saved)&&saved.length===4&&new Set(saved).size===4&&saved.every(k=>Object.hasOwn(ABILITIES,k)))selectedAbilities=saved}catch(_){}
function showAbilityPage(){for(const k of Object.keys(ABILITIES)){const i=selectedAbilities.indexOf(k);$(k).hidden=i<0;$(k).setAttribute('data-slot',String(i));}}
function openLoadout(){keys={};joy={x:0,y:0};const grid=$('loadoutGrid');grid.textContent='';for(const k of Object.keys(ABILITIES)){const b=document.createElement('button');const name=abilityNames[k]||k[0].toUpperCase()+k.slice(1);b.textContent=icons[k]+' '+name;b.setAttribute('data-active',selectedAbilities.includes(k)?'1':'0');b.onclick=()=>{if(selectedAbilities.includes(k)){if(selectedAbilities.length>1)selectedAbilities=selectedAbilities.filter(x=>x!==k);}else{if(selectedAbilities.length>=4)selectedAbilities.pop();selectedAbilities.push(k);}showAbilityPage();openLoadout();};grid.appendChild(b);}$('loadout').hidden=false;}
$('moreAbilities').onclick=openLoadout;$('openLoadout').onclick=openLoadout;$('closeLoadout').onclick=()=>{if(selectedAbilities.length<4)for(const k of Object.keys(ABILITIES))if(!selectedAbilities.includes(k)&&selectedAbilities.length<4)selectedAbilities.push(k);try{localStorage.setItem('bd-loadout',JSON.stringify(selectedAbilities))}catch(_){}showAbilityPage();$('loadout').hidden=true;};// Local keyboard bindings; gameplay and emote cooldowns remain unchanged.
const DEFAULT_CONTROLS={forward:['KeyW','ArrowUp'],backward:['KeyS','ArrowDown'],left:['KeyA','ArrowLeft'],right:['KeyD','ArrowRight'],jump:['Space'],punch:['KeyF'],slide:['KeyQ'],shield:['KeyE'],power:['KeyR'],slap:['KeyT'],ball:['KeyB'],rewind:['KeyV'],boost:['KeyG'],invis:['KeyI'],spin:['KeyX'],shutdown:['KeyC']};
const controlNames={forward:'Vooruit',backward:'Achteruit',left:'Links',right:'Rechts',jump:'Springen / duiken',punch:'Punch',slide:'Slide',shield:'Shield',power:'Power Jump',slap:'Slap',ball:'Ball',rewind:'Rewind',boost:'Boost',invis:'Invisibility',spin:'Spin',shutdown:'Shutdown'};
const defaultControls=()=>Object.fromEntries(Object.entries(DEFAULT_CONTROLS).map(([k,v])=>[k,[...v]]));
const validCode=code=>typeof code==='string'&&/^(Key[A-Z]|Digit[0-9]|Numpad[0-9]|Arrow(Up|Down|Left|Right)|Space|Shift(Left|Right)|Enter|Backspace|Tab)$/.test(code)&&code!=='Tab';
function validateControls(raw){if(!raw||typeof raw!=='object')return defaultControls();const found=new Set(),out={};for(const k of Object.keys(DEFAULT_CONTROLS)){const v=raw[k];if(!Array.isArray(v)||v.length<1||v.length>2||v.some(x=>!validCode(x)||found.has(x))||new Set(v).size!==v.length)return defaultControls();out[k]=[...v];v.forEach(x=>found.add(x));}return out;}
let controlMap=defaultControls(),bindingTarget=null,cameraSensitivity=1;
try{controlMap=validateControls(JSON.parse(localStorage.getItem('bd-controls-v1')));const raw=localStorage.getItem('bd-camera-sensitivity');if(raw!==null&&Number.isFinite(Number(raw)))cameraSensitivity=clamp(Number(raw),.5,2);}catch(_){}
function actionFor(code){return Object.keys(controlMap).find(k=>controlMap[k].includes(code));}
function isHeld(k){return controlMap[k].some(code=>keys[code]);}
function keyLabel(code){return code.replace(/^Key|^Digit/,'').replace('ArrowUp','↑').replace('ArrowDown','↓').replace('ArrowLeft','←').replace('ArrowRight','→').replace('Space','Spatie').replace('ShiftLeft','Shift L').replace('ShiftRight','Shift R').replace('Numpad','Num ');}
function bindingLabel(k){return controlMap[k].map(keyLabel).join(' / ');}
function refreshControlHints(){for(const k of ['jump',...Object.keys(ABILITIES)]){$(k).title=controlNames[k]+' · '+bindingLabel(k);$(k).setAttribute('data-key',bindingLabel(k));}$('controlSummary').textContent='Bewegen: '+['forward','left','backward','right'].map(bindingLabel).join(' · ')+' | Springen / duiken: '+bindingLabel('jump');}
function saveControls(){try{localStorage.setItem('bd-controls-v1',JSON.stringify(controlMap));localStorage.setItem('bd-camera-sensitivity',String(cameraSensitivity));}catch(_){}refreshControlHints();}
function clearInputs(){keys={};joy={x:0,y:0};pointer=null;$('knob').style.transform='';cameraDrag=null;}
function renderControls(message=''){const grid=$('controlsGrid');grid.textContent='';for(const k of Object.keys(DEFAULT_CONTROLS)){const name=document.createElement('span');name.textContent=controlNames[k];const b=document.createElement('button');b.type='button';b.textContent=bindingTarget===k?'Druk op een toets…':bindingLabel(k);b.setAttribute('aria-label',controlNames[k]+': '+b.textContent);b.setAttribute('data-listening',bindingTarget===k?'1':'0');b.onclick=()=>{bindingTarget=k;clearInputs();renderControls();};grid.appendChild(name);grid.appendChild(b);}$('bindingStatus').textContent=message||(bindingTarget?'Druk op je nieuwe toets. Esc annuleert.':'Klik op een toets om die aan te passen.');$('cameraSensitivity').value=String(cameraSensitivity);$('cameraValue').textContent=Math.round(cameraSensitivity*100)+'%';}
function assignControl(k,code){if(!validCode(code)){renderControls('Deze toets is niet beschikbaar. Kies een andere toets.');return false;}const conflict=actionFor(code);if(conflict&&conflict!==k){renderControls('Deze toets is al in gebruik voor '+controlNames[conflict]+'. Kies een andere.');return false;}controlMap[k]=[code];bindingTarget=null;saveControls();renderControls('Toets opgeslagen.');return true;}
function openSettings(){clearInputs();bindingTarget=null;$('loadout').hidden=true;$('settingsPanel').hidden=false;renderControls();}
function closeSettings(){clearInputs();bindingTarget=null;$('settingsPanel').hidden=true;saveControls();}
$('openSettings').onclick=openSettings;$('liveSettings').onclick=openSettings;$('closeSettings').onclick=closeSettings;$('resetControls').onclick=()=>{controlMap=defaultControls();cameraSensitivity=1;bindingTarget=null;clearInputs();saveControls();renderControls('Standaardinstellingen hersteld.');};$('cameraSensitivity').oninput=e=>{cameraSensitivity=clamp(Number(e.target.value)||1,.5,2);$('cameraValue').textContent=Math.round(cameraSensitivity*100)+'%';saveControls();};refreshControlHints();showAbilityPage();let pointer=null;function stick(e){let b=$('stick').getBoundingClientRect(),range=b.width*.34,x=(e.clientX-b.left-b.width/2)/range,y=(e.clientY-b.top-b.height/2)/range,d=Math.max(1,Math.hypot(x,y));joy={x:x/d,y:y/d};$('knob').style.transform=`translate(${joy.x*range}px,${joy.y*range}px)`}$('stick').onpointerdown=e=>{if(pointer!==null)return;pointer=e.pointerId;try{$('stick').setPointerCapture(pointer)}catch(_){}stick(e)};$('stick').onpointermove=e=>{if(e.pointerId===pointer)stick(e)};for(let k of ['onpointerup','onpointercancel','onlostpointercapture'])$('stick')[k]=e=>{if(e.pointerId!==pointer)return;pointer=null;joy={x:0,y:0};$('knob').style.transform=''};const BODY_RADIUS=.32, BODY_HEIGHT=1.52;
function keepPoseAboveDeck(a){
 if(!onDeck(a)||a.y>1.8||!a.body.visible||!a.floorMeshes?.length)return;
 a.body.updateWorldMatrix(true,true);
 let low=Infinity;
 for(const mesh of a.floorMeshes){if(mesh.visible===false)continue;const m=mesh.matrixWorld.elements;
  low=Math.min(low,m[13]-Math.hypot(m[1],m[5],m[9]));
 }
 // All avatar pieces are scaled spheres. Their exact vertical extent is the
 // norm of the second matrix row. Correct only the display, not the physics.
 const lift=.049-low;
 if(lift>0)a.body.position.y+=lift/Math.max(.5,a.g.matrixWorld.elements[5]);
}
function poseActor(a,dt,pace){
 const blend=1-Math.exp(-dt*20),run=Math.min(1,pace/MOVE_SPEED);
 if(a.wasGround===false&&a.ground)a.landing=1;
 a.wasGround=a.ground;a.landing=Math.max(0,(a.landing||0)-dt*7.5);
 const compress=Math.sin(Math.PI*(a.landing||0)),air=!a.ground&&!a.fall;
 const diving=a.dive>0||a.diveAir&&!a.ground||a.slide>0||a.groundGlide>0||(!a.ground&&a.tucked),settling=a.diveStop>0;
 a.diveVisual=diving?Math.min(.5,(a.diveVisual||0)+dt):0;
 const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
 const target=diving?smooth(a.diveVisual/.072):settling?smooth(a.diveStop/GLIDE_RISE_TIME):0;
 a.diveBlend=(a.diveBlend||0)+(target-(a.diveBlend||0))*(1-Math.exp(-dt*(diving?42:19)));
 const f=a.diveBlend, mix=(u,v)=>u+(v-u)*f;
 a.phase=(a.phase+dt*(2+pace*1.95))%(Math.PI*2);
 const stride=Math.sin(a.phase)*run,ascent=Math.max(-1,Math.min(1,a.vy/7));
 // The recording shows a head-first belly dive, arms reaching then opening, feet trailing.
 const kick=a.slide>0;const pitch=mix(a.stumble>0?.30:air?.10-.15*ascent:.09*run+.14*compress,kick?-1.20:1.46);
 a.pose+=(pitch-a.pose)*blend;a.body.rotation.x=a.pose;
 const lift=mix(air?.015:.023*Math.abs(stride)-.035*compress,kick?.29:a.groundGlide>0?.40:.43);
 a.body.position.y+=(lift-a.body.position.y)*blend;a.body.position.z+=((kick?.42:-.53)*f-a.body.position.z)*blend;
 a.body.scale.set(1.02*(1+.025*compress*(1-f)),1.02*(1-.055*compress*(1-f)),1.02);
 a.head.rotation.x+=(mix(air?-.05*ascent:0,-.48)-a.head.rotation.x)*blend;
 for(let i=0;i<2;i++){
  const sign=i?1:-1;
  const leg=mix(air?-.22+.20*sign*ascent:stride*sign*.72-.20*compress,kick?-1.28+.15*sign:.07+.045*sign);
  const arm=mix(air?-.45-.30*ascent:-stride*sign*.59-.10,kick?-.35:-2.95+.13*smooth((a.diveVisual-.08)/.17));
  a.legs[i].rotation.x+=(leg-a.legs[i].rotation.x)*blend;
  a.arms[i].rotation.x+=(arm-a.arms[i].rotation.x)*blend;
  a.arms[i].rotation.z+=(mix(sign*(air?.48:.12),sign*.27)-a.arms[i].rotation.z)*blend;
 }
 a.ballMesh.visible=a.ball>0;a.body.visible=!(a.ball>0)&&!(a.invis>0&&a!==p);let surface=outside(a)===0?0:-Infinity;
 for(const w of walls)for(const b of w.blocks){
  const top=b.h+w.group.position.y;
  if(!b.broken&&top<=a.y+.025&&top>surface&&Math.abs(a.x-b.x)<=b.half&&Math.abs(a.z-w.group.position.z)<=b.depth)surface=top;
 }
 if(a.playerSupport)surface=Math.max(surface,a.playerSupport.top);
 const clearance=Math.max(0,a.y-surface);
 a.shadow.visible=clearance<4.2&&!(a.invis>0&&a!==p);
 if(a.shadow.visible){
  a.shadow.position.y=surface+.057-a.y;a.shadow.scale.setScalar(1+clearance*.18);
  a.shadow.material.opacity=.77/(1+clearance*.55);
 }
 a.glove.visible=a.attack?.kind==='punch';a.icon.visible=a.glove.visible;a.bubble.visible=a.shield>0;if(a.attack&&a.attack.kind!=='slide'){const t=a.attack.t,reach=t>.20?-.35+1.9*Math.max(0,1-(t-.20)/.12):1.55*Math.min(1,t/.20);a.arms[1].rotation.x=-reach;a.arms[1].rotation.z=-.12;a.body.rotation.y=-reach*.18;}else a.body.rotation.y=0;a.g.position.set(a.x,a.y,a.z);a.g.rotation.y=a.dir;if(a.attack?.kind==='spin')a.body.rotation.y=(.32-a.attack.t)*26;a.g.rotation.z=a.stumble>0?Math.sin(a.stumble*14)*.24:0;keepPoseAboveDeck(a);}
const PLAYER_HEAD_RADIUS=.49, PLAYER_BODY_DIAMETER=.65;
function playerHeight(a){return a.ball>0?.90:a.slide>0||a.groundGlide>0||a.dive>0||a.tucked||a.diveAir?.70:1.60;}
function playerColliders(a){
 const list=(!party||partyHost)?[p,...bots]:[p];
 if(party)for(const b of peers.values())if(b.ready&&b.target&&b.target.y> -3.4&&b.target.fall!==true&&b.target.collidable!==false&&Date.now()-(b.target.received||0)<600)list.push(b);
 return list.filter(b=>b!==a&&b.g.visible&&!b.fall&&b.y> -3.4);
}
function playerContact(a,other,oldX,oldY,oldZ,bodyH){
 const top=other.y+playerHeight(other),dx=a.x-other.x,dz=a.z-other.z,d=Math.hypot(dx,dz);
 if(d>=PLAYER_BODY_DIAMETER||a.y>=top-.012||a.y+bodyH<=other.y+.012)return;
 // A descending foot contact gets resolved as a landing, not a side bounce.
 if(oldY>=top-.055&&a.vy<=0&&d<=PLAYER_HEAD_RADIUS)return;
 if(a.vy>0&&oldY+bodyH<=other.y+.02&&d<PLAYER_HEAD_RADIUS){a.y=other.y-bodyH;a.vy=0;return;}
 // Separate horizontal bodies without adding knockback or fighting the dive animation.
 let nx=dx,nz=dz,len=d;
 if(len<.0001){nx=oldX-other.x;nz=oldZ-other.z;len=Math.hypot(nx,nz);}
 if(len<.0001){nx=-Math.sin(a.dir);nz=-Math.cos(a.dir);len=1;}
 nx/=len;nz/=len;
 a.x=other.x+nx*PLAYER_BODY_DIAMETER;a.z=other.z+nz*PLAYER_BODY_DIAMETER;
 const toward=a.vx*nx+a.vz*nz;if(toward<0){a.vx-=toward*nx;a.vz-=toward*nz;}
}
function solidOverlap(a,b,wz){return Math.abs(a.x-b.x)<b.half+BODY_RADIUS&&Math.abs(a.z-wz)<b.depth+BODY_RADIUS;}
function laserContact(a,oldX,oldY,oldZ,bodyH){
 // The rails are at x=+-9.55, y=.65 and 1.6. Use the same dimensions as the mesh.
 if(a.fall||a.shield>0)return false;
 for(const x of [-9.55,9.55])for(const y of [.65,1.6]){
  const dx=a.x-oldX, u=Math.abs(dx)<1e-8?0:Math.max(0,Math.min(1,(x-oldX)/dx));
  for(const t of [0,u,1]){const px=oldX+dx*t,py=oldY+(a.y-oldY)*t,pz=oldZ+(a.z-oldZ)*t;
   if(Math.abs(pz)<=13.48+BODY_RADIUS&&Math.abs(px-x)<=BODY_RADIUS+.13&&py<=y+.13&&py+bodyH>=y-.13)return true;
  }
 }return false;
}
function spikeContact(a,b,top,oldTop,oldY,bodyH,wz){
 if(!b.spike||a.shield>0||a.spikeGrace>0)return false;
 // Spike cones extend .42 above the cube, including a descending or side contact.
 return a.y<=top+.42&&a.y+bodyH>=top-.06&&Math.abs(a.z-wz)<b.depth+BODY_RADIUS&&Math.abs(a.x-b.x)<b.half+BODY_RADIUS;
}
function spikeBounce(a,b,top){const timed=a.jumpBuffer>0&&Math.abs(a.x-b.x)<.72&&a.y>=top-.52;a.spikeGrace=.55;a.jumpBuffer=0;a.ground=false;a.support=null;a.playerSupport=null;if(a.y>=top-.52)a.y=Math.max(a.y,top+.035);a.vy=timed?11.2:5.8;a.usedDive=false;a.dive=0;a.diveAir=false;a.tucked=false;a.slide=0;a.groundGlide=0;a.recover=0;a.stumble=timed?0:.36;a.impulse=timed?0:.26;if(!timed){a.vz+=3.4;}return timed;}
function stepActor(a,ix,iz,dt,frac,frameDt){
 // A final gate is deliberately separate from the contact solver: a block,
 // another player or a state transition can never bypass the deck constraint.
 recoverDeck(a);
 const before={x:a.x,y:a.y,z:a.z},wasFalling=a.fall;
 stepActorContacts(a,ix,iz,dt,frac,frameDt);
 if(onDeck(a)){
  if(!onDeck(before)&&(wasFalling||(a.y<0&&Math.max(before.y,a.y)<EDGE_DEPTH))){
   a.x=before.x;a.z=before.z;a.vx=a.vz=0;a.fall=true;a.ground=false;a.support=a.playerSupport=null;
  }else recoverDeck(a);
 }
}
function stepActorContacts(a,ix,iz,dt,frac,frameDt){const grounded=a.ground,oldY=a.y,oldX=a.x,oldZ=a.z;const n=Math.max(1,Math.hypot(ix,iz));ix/=n;iz/=n;a.inputX=ix;a.inputZ=iz;const input=Math.hypot(ix,iz);for(const k of ['recover','stumble','impulse','slide','spikeGrace','jumpBuffer','coyote','wallRide','ball','boost','invis','disabled','underGrace','edgePush','diveStop','groundGlide'])a[k]=Math.max(0,(a[k]||0)-dt);let diving=a.dive>0||(a.diveAir&&!grounded)||a.slide>0||a.groundGlide>0;a.dive=Math.max(0,a.dive-dt);
 if(a.fall){a.vy-=GRAVITY*dt;a.y+=a.vy*dt;a.x+=a.vx*dt;a.z+=a.vz*dt;
  // Eliminated actors falling outside the deck must not drift back underneath it.
  if(a.y<0&&outside({x:oldX,z:oldZ})>0&&outside(a)===0){a.x=oldX;a.z=oldZ;a.vx=a.vz=0;}
  return;}
 if(!diving&&a.recover<=0&&a.impulse<=0&&!(a.attack&&!a.attack.superPunch)){const speed=a.stumble>0?2.1:a.ball>0?7.2:a.boost>0?7.6:MOVE_SPEED,k=1-Math.exp(-dt*(grounded?18:9));a.vx+=(ix*speed-a.vx)*k;a.vz+=(iz*speed-a.vz)*k;}else if(diving&&a.impulse<=0){const drag=Math.exp(-dt*(a.groundGlide>0?1.85:a.slide>0?1.45:.75));a.vx*=drag;a.vz*=drag;if(input>.08){const angle=Math.atan2(a.vx,a.vz),want=Math.atan2(ix,iz),d=Math.atan2(Math.sin(want-angle),Math.cos(want-angle)),v=Math.hypot(a.vx,a.vz),ang=angle+clamp(d,-dt*3.4,dt*3.4);a.vx=Math.sin(ang)*v;a.vz=Math.cos(ang)*v;}}else{const drag=Math.exp(-dt*(a.impulse>0?1.7:5));a.vx*=drag;a.vz*=drag;}
 if(input>.08&&a.impulse<=0){const d=diving?Math.atan2(a.vx,a.vz):Math.atan2(ix,iz);a.dir+=Math.atan2(Math.sin(d-a.dir),Math.cos(d-a.dir))*(1-Math.exp(-dt*22));a.dir=Math.atan2(Math.sin(a.dir),Math.cos(a.dir));}
 if(a.support&&walls.includes(a.support.w)&&!a.support.b.broken){const w=a.support.w;a.z+=(w.group.position.z-w.prevZ)*dt/Math.max(frameDt,.0001);a.y+=(w.group.position.y-w.prevY)*dt/Math.max(frameDt,.0001);if(onDeck(a)&&a.y<0){a.y=0;a.support=null;}}
 const colliders=playerColliders(a),ride=a.playerSupport;a.playerSupport=null;
 if(grounded&&ride&&colliders.includes(ride.actor)&&ride.version===ride.actor.spawnVersion){
  const b=ride.actor,top=b.y+playerHeight(b),dx=b.x-ride.x,dz=b.z-ride.z,dy=top-ride.top;
  if(Math.hypot(dx,dz)<.85&&Math.abs(dy)<.65&&Math.hypot(a.x-ride.x,a.z-ride.z)<=PLAYER_HEAD_RADIUS+.04){a.x+=dx;a.z+=dz;a.y+=dy;}
 }
 const startY=a.y;a.x+=a.vx*dt;a.z+=a.vz*dt;
 if(a.z>13.175||oldZ>13.175){a.rearReturn=true;if(!(a.diveAir||a.dive>0||a.groundGlide>0))a.rearDiveReturn=false;}
 if(a.rearReturn&&a.usedDive&&a.diveAir&&a.vz<-.5)a.rearDiveReturn=true;
 // A rear-edge jump is the setup; only a directed dive finishes the return.
 if(a.rearReturn&&!a.rearDiveReturn&&a.z<=13.175){a.z=13.190;a.vz=Math.max(0,a.vz);}
a.vy-=GRAVITY*dt;a.y+=a.vy*dt;a.ground=false;a.support=null;a.playerSupport=null;let land=-Infinity,support=null;
 // Classify vertical contacts by crossing a surface, measured relative to the moving wall.
 // A side hit consumes upward momentum, so holding jump into a face cannot scale it.
 const previousFraction=frac-dt/Math.max(frameDt,.0001);
 const compact=diving||a.diveAir&&!grounded||(a.tucked&&(a.recover>0||walls.some(w=>w.blocks.some(b=>{
   const underside=b.bottom+w.group.position.y;
   return !b.broken&&solidOverlap(a,b,w.group.position.z)&&underside>a.y+.65&&underside<a.y+BODY_HEIGHT;
 }))));
 a.tucked=compact;
 const bodyH=compact?.66:a.ball>0?.85:BODY_HEIGHT;
 for(const b of colliders)playerContact(a,b,oldX,startY,oldZ,bodyH);
 if(laserContact(a,oldX,oldY,oldZ,bodyH)){ejectLaser(a,oldX);return;}
 for(const w of walls){
  const shiftZ=w.group.position.z-w.prevZ,shiftY=w.group.position.y-w.prevY;
  const wz=w.prevZ+shiftZ*frac,wy=w.prevY+shiftY*frac;
  const oldWz=w.prevZ+shiftZ*previousFraction,oldWy=w.prevY+shiftY*previousFraction;
  for(const b of w.blocks){
   if(b.broken||!solidOverlap(a,b,wz))continue;
   const top=b.h+wy,bottom=b.bottom+wy,oldTop=b.h+oldWy,oldBottom=b.bottom+oldWy;
   if(a.z>12.35&&a.y<.12&&a.y>=-1.65&&wz>12.6&&!a.clutch&&!a.underWall&&a.underGrace<=0&&(diving||a.jumpBuffer>0||a.edgePush>0)){a.underWall=w;a.underGrace=.72;}
   if(spikeContact(a,b,top,oldTop,oldY,bodyH,wz)){spikeBounce(a,b,top);continue;}
   const oldGap=oldY-oldTop,newGap=a.y-top;
   if(oldGap>=-.002&&newGap<=.0001&&newGap<=oldGap+.0001){
    if(top>land){land=top;support={w,b};}
    continue;
   }
   if(a.y>=top||a.y+bodyH<=bottom)continue;
   const xHalf=b.half+BODY_RADIUS,zHalf=b.depth+BODY_RADIUS;
   const wasInside=Math.abs(oldX-b.x)<xHalf&&Math.abs(oldZ-oldWz)<zHalf;
   if(wasInside&&oldY+bodyH<=oldBottom+.002&&a.y+bodyH>=bottom){
    a.y=bottom-bodyH;a.vy=Math.min(0,a.vy);continue;
   }
 if(b.spike&&a.spikeGrace<=0&&a.shield<=0&&a.jumpBuffer>0&&a.y>=top-.52&&a.y<=top+.03){a.spikeGrace=.55;a.jumpBuffer=0;a.vy=Math.max(a.vy,11.2);a.ground=false;a.support=null;a.playerSupport=null;a.usedDive=false;a.dive=0;a.diveAir=false;a.tucked=false;a.slide=0;a.recover=0;a.y=top+.03;continue;}
   if(b.cracked&&(diving||a.ball>0)){if(!party||a===p){breakBlock(w,b,a);continue;}/* Party bots cannot locally remove shared walls. */}
   if(a.underWall===w&&a.underGrace>0&&a.y+bodyH<=bottom+.12)continue;
   const enteredZ=Math.abs(oldZ-oldWz)>=zHalf-.0001;
   const enteredX=Math.abs(oldX-b.x)>=xHalf-.0001;
   const depthX=xHalf-Math.abs(a.x-b.x),depthZ=zHalf-Math.abs(a.z-wz);
   if(enteredZ||(!enteredX&&depthZ<=depthX)){
    a.z=wz+(oldZ>=oldWz?1:-1)*(zHalf+.001);a.vz=0;
   }else{
    a.x=b.x+(oldX>=b.x?1:-1)*(xHalf+.001);a.vx=0;
   }
   const sinkingLip=a.z>12.25&&wz+b.depth>12.375&&shiftY<0&&a.z>=wz;
   if(sinkingLip)a.edgePush=.18;
   // At the sinking lip, keep the vertical jump while the face still pushes horizontally.
   if(a.vy>0&&!sinkingLip&&!(a.clutch&&outside(a)>0)&&a.y+bodyH<top-.12){a.vy*=Math.exp(-dt*2.5);}if(a.jumpBuffer>0&&a.wallRide<=0&&!a.wallHopped&&a.y>=top-.72&&a.y<top+.08&&a.vy<=1.5&&!b.spike){a.vy=6.9;a.wallHopped=true;a.wallRide=.3;a.jumpBuffer=0;a.usedDive=false;a.dive=0;a.diveAir=false;a.tucked=false;a.recover=0;}
   if(diving||a.diveAir||b.bar){a.dive=0;a.diveAir=false;a.tucked=false;a.slide=0;a.groundGlide=0;a.recover=.12;a.diveStop=.10;a.stumble=.10;diving=false;}
  }
 }
 if(support&&!solidOverlap(a,support.b,support.w.prevZ+(support.w.group.position.z-support.w.prevZ)*frac)){support=null;land=-Infinity;}
 if(a.underWall&&a.underGrace>0){const w=a.underWall;if(walls.includes(w)&&w.blocks.every(b=>b.broken||!solidOverlap(a,b,w.group.position.z))&&a.z<w.group.position.z-.8&&a.y<0&&a.y>=-1.8&&a.vz<0&&a.jumpBuffer>0){a.vy=Math.max(a.vy,8.0);a.jumpBuffer=0;a.clutch=1;if(a.z>13.175)a.rearReturn=true;a.underWall=null;a.underGrace=0;a.usedDive=true;a.tucked=false;a.diveAir=false;a.dive=0;a.diveStop=0;}}else a.underWall=null;
 // Only land on a head from above; no climbing vertically through other players.
 let playerSupport=null;
 for(const b of colliders){const top=b.y+playerHeight(b);
  if(a.vy<=0&&startY>=top-.055&&a.y<=top+.0001&&Math.hypot(a.x-b.x,a.z-b.z)<=PLAYER_HEAD_RADIUS&&top>land){
   land=top;support=null;playerSupport={actor:b,x:b.x,z:b.z,top,version:b.spawnVersion};
  }
 }
 if(a.rearReturn&&!a.rearDiveReturn&&a.z<=13.175){a.z=13.190;a.vz=Math.max(0,a.vz);}
 const edge=outside(a),onFloor=edge===0;
 // The deck is a hard floor for every live actor already over it. Resolve
 // after all wall/player contacts, including a sinking wall carrying a rider.
 // A deep fall from OUTSIDE is not a valid re-entry or a free rescue.
 const wasOnFloor=outside({x:oldX,z:oldZ})===0;
 if(onFloor&&a.y<0&&!wasOnFloor&&Math.max(oldY,startY,a.y)<EDGE_DEPTH){
  a.x=oldX;a.z=oldZ;a.vx=a.vz=0;a.fall=true;a.ground=false;
  a.support=a.playerSupport=null;a.dive=a.slide=a.groundGlide=0;a.diveAir=false;a.tucked=false;return;
 }
 if(onFloor&&a.y<=0&&land<=0){
  a.y=0;support=null;playerSupport=null;
  if(a.vy>0&&a.clutch)land=-Infinity;
  else land=0;
 }
 if(onFloor&&land<0){land=-Infinity;support=null;playerSupport=null;}
 if(land>-Infinity){a.y=land;a.vy=0;a.coyote=0;a.ground=true;a.wallHopped=false;a.support=support;a.playerSupport=playerSupport;if(onFloor&&land>=0){a.clutch=0;a.rearReturn=false;a.rearDiveReturn=false;}if(a.powerLanding){a.powerLanding=false;for(const k of Object.keys(ABILITIES))if(k!=='power')a.cd[k]=0;}if(a.usedDive&&!grounded&&(a.diveAir||a.dive>0)&&Math.hypot(a.vx,a.vz)>1.2){
 const speed=Math.hypot(a.vx,a.vz),landingSpeed=Math.min(8.1,Math.max(5.65,speed));
 a.groundGlide=GROUND_GLIDE_TIME;a.recover=0;a.diveStop=GROUND_GLIDE_TIME+GLIDE_RISE_TIME;a.landingDive=GROUND_GLIDE_TIME;a.tucked=true;a.dive=0;
 a.vx*=landingSpeed/speed;a.vz*=landingSpeed/speed;a.dir=Math.atan2(a.vx,a.vz);
}a.diveAir=false;a.usedDive=false;if(support?.b.spike&&a.spikeGrace<=0&&a.shield<=0){const timed=a.jumpBuffer>0;a.spikeGrace=.55;a.jumpBuffer=0;a.ground=false;a.support=null;a.playerSupport=null;a.vy=timed?11.2:5.4;a.usedDive=false;a.vz+=timed?0:3.4;a.impulse=timed?0:.25;}else if(a.jumpBuffer>0&&a.recover<=0&&a.groundGlide<=0){jumpActor(a);}else if(a.ball>0&&a.ball<2.74){a.vy=8.1;a.ground=false;a.support=null;a.playerSupport=null;a.usedDive=false;}}else{if(grounded)a.coyote=.17;}
 // Allow steering and diving while falling. Only enter irreversible fall beyond the real recovery envelope.
 if(a.y< -3.4 || (edge>4.5&&a.y<-.4)){a.fall=true;a.dive=0;a.diveAir=false;a.tucked=false;a.support=null;}
}
function move(a,x,z,dt){if(dt<=0)return;if(a===p){a.historyTick=(a.historyTick||0)+dt;if(a.historyTick>.09){a.historyTick=0;(a.history||(a.history=[])).push({t:time,x:a.x,y:a.y,z:a.z,safe:a.ground&&!a.support&&!a.playerSupport&&outside(a)===0&&Math.abs(a.y)<.06});while(a.history.length>32)a.history.shift();}}updateAbilities(a,dt);const steps=Math.max(1,Math.ceil(dt*120)),h=dt/steps;for(let i=0;i<steps;i++)stepActor(a,x,z,h,(i+1)/steps,dt);if((!party||a!==p&&partyHost)&&a.ball>0&&!a.ballHit){const b=opponent(a);if(b){const dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d>.01&&d<1.1&&Math.abs(a.y-b.y)<.8&&clearShot(a,b)&&knock(b,dx/d,dz/d,6,3,.35))a.ballHit=true;}}poseActor(a,dt,Math.hypot(a.vx,a.vz));}
function animatePeers(dt){for(const a of peers.values()){if(!a.target)continue;const q=a.target,k=1-Math.exp(-dt*15),dx=q.x-a.g.position.x,dz=q.z-a.g.position.z;a.x=a.g.position.x+dx*k;a.z=a.g.position.z+dz*k;a.vy=(q.y-a.g.position.y)*15;a.y=a.g.position.y+(q.y-a.g.position.y)*k;if(onDeck(a)&&a.y<0)a.y=0;a.fall=q.fall===true;a.dir=a.g.rotation.y+Math.atan2(Math.sin(q.dir-a.g.rotation.y),Math.cos(q.dir-a.g.rotation.y))*k;a.ground=typeof q.ground==="boolean"?q.ground:q.y<.08;a.dive=q.dive?.15:0;a.tucked=q.prone===true||q.dive===true;a.diveAir=a.tucked&&!a.ground;a.diveStop=q.glide?GLIDE_RISE_TIME+.15:q.prone&&a.ground?.14:Math.max(0,(a.diveStop||0)-dt);a.groundGlide=q.glide?.15:0;a.slide=q.slide?.15:0;a.ball=q.ball?.15:0;a.invis=q.invis?.15:0;a.stumble=0;a.shield=Math.max(0,a.shield-dt);if(a.attack){a.attack.t-=dt;if(a.attack.t<=0)a.attack=null;}poseActor(a,dt,Math.min(10,Math.hypot(dx,dz)*12));}}
function finish(win){$("score").textContent=bots.filter(b=>b.y< -5).length+"/"+bots.length;ended=true;running=false;$('msg').textContent=win?'GEWONNEN!':'AFGEVALLEN!';$('play').textContent='OPNIEUW';$('menu').hidden=false;$('menu').querySelector('p').textContent=(win?'Gewonnen · ':'Afgevallen · ')+Math.floor(time)+' seconden';$('msg').textContent=''}const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));let camX=p.x,camZ=p.z,go=0,last=performance.now(),failed=false,renderRatio=Math.min(devicePixelRatio,2),fpsMean=60,qualityAge=0;
function camera(dt){const k=1-Math.exp(-dt*7);camX+=(clamp(p.x,-9.6,9.6)-camX)*k;camZ+=(clamp(p.z,-13.6,13.6)-camZ)*k;const portrait=c.aspect<1.15,wide=c.aspect>1.8;const fov=portrait?62:47;if(c.fov!==fov){c.fov=fov;c.updateProjectionMatrix();}const dist=portrait?17:14.5,flat=dist*Math.cos(cameraPitch);c.position.set(camX+Math.sin(cameraYaw)*flat,dist*Math.sin(cameraPitch)+1.4,camZ+Math.cos(cameraYaw)*flat);c.lookAt(camX-Math.sin(cameraYaw)*2,.65,camZ-Math.cos(cameraYaw)*2); }
r.domElement.addEventListener('pointerdown',e=>{if(!running||!$('settingsPanel').hidden)return;cameraDrag={id:e.pointerId,x:e.clientX,y:e.clientY};r.domElement.setPointerCapture(e.pointerId)});r.domElement.addEventListener('pointermove',e=>{if(cameraDrag?.id!==e.pointerId)return;cameraYaw-=(e.clientX-cameraDrag.x)*.006*cameraSensitivity;cameraPitch=clamp(cameraPitch+(e.clientY-cameraDrag.y)*.004*cameraSensitivity,.34,1.05);cameraDrag.x=e.clientX;cameraDrag.y=e.clientY;});for(const ev of ['pointerup','pointercancel','lostpointercapture'])r.domElement.addEventListener(ev,()=>cameraDrag=null);$('cameraReset').onclick=()=>{cameraYaw=0;cameraPitch=.62};const nameProjection=new T.Vector3();function tick(now,dt){$('hud').hidden=!running;$('botSettings').hidden=!running||clock>0;for(const id of ['stick','jump','abilities','moreAbilities','cameraReset','liveSettings'])$(id).hidden=!running||clock>0;if(running&&!ended){if(clock>0){clock=Math.max(0,clock-dt);if(clock>0)$('msg').textContent=Math.ceil(clock);else{go=.65;$('msg').textContent='GO!'}}else{time=party?Math.max(time,(Date.now()-epoch)/1000):time+dt;syncWaves(time);animatePeers(dt);if(go>0){go-=dt;if(go<=0)$('msg').textContent=''};move(p,...readInput(),dt);if(!party||partyHost)for(const [i,b] of bots.entries()){if(b.fall){if(mode==='practice'&&b.y< -5)resetActor(b,2,3);else if(b.y> -5)move(b,0,0,dt);b.g.visible=b.y> -5;continue;}const w=walls.find(w=>w.group.position.z<b.z+1&&w.group.position.z>b.z-11);let target=b.homeX??2,goal=b.homeZ??3;if(w){const gaps=Array.from({length:9},(_,i)=>-8+i*2).filter(x=>!w.blocks.some(q=>!q.broken&&Math.abs(q.x-x)<q.half+.1));if(gaps.length)target=gaps.reduce((a,x)=>Math.abs(a-b.x)<Math.abs(x-b.x)?a:x);const ahead=b.z-w.group.position.z;if(ahead>0&&ahead<3.2+i%3*.25&&b.ground&&(!gaps.length||Math.abs(target-b.x)>1))jumpActor(b);if(ahead<1.6&&!b.ground&&!b.usedDive&&b.vy<.8)jumpActor(b);}if(time>4&&i%3===0){const humans=party?[{id:sock.id,a:p},...[...peers.entries()].filter(([id,a])=>!String(id).startsWith('bot:')&&a.target).map(([id,a])=>({id,a}))]:[{id:null,a:p}];const target=humans.filter(q=>q.a.y> -1.42&&punchInfo(b,q.a)&&clearShot(b,q.a)).sort((u,v)=>Math.hypot(u.a.x-b.x,u.a.z-b.z)-Math.hypot(v.a.x-b.x,v.a.z-b.z))[0];if(target){b.botTarget=target.id;performAbility(b,'punch');}}move(b,clamp((target-b.x)*.8,-1,1),clamp((goal-b.z)*.5,-1,1),dt);b.g.visible=!b.fall||b.y> -5;}const eliminated=party&&!partyHost?[...peers.entries()].filter(([id,b])=>String(id).startsWith('bot:')&&b.target?.y< -5).length:bots.filter(b=>b.y< -5).length;$('score').textContent=mode==='practice'?String(deaths)+'×':!botCount?'Solo':eliminated+'/'+botCount;$('timer').textContent=`${String(Math.floor(time/60)).padStart(2,'0')}:${String(Math.floor(time%60)).padStart(2,'0')}:${String(Math.floor(time*100)%100).padStart(2,'0')}`;if(p.y< -5){if(mode==='practice')respawn();else finish(false)}else if(mode==='classic'&&botCount>0&&eliminated===botCount)finish(true);if(mode==='practice')$('score').textContent=party?party+' · '+botCount+' bots · '+deaths+'×':deaths+'×';if(party&&now-sent>50){sent=now;sock.emit('bd:pose',{x:p.x,y:p.y,z:p.z,dir:p.dir,dive:p.dive>0,prone:p.diveAir||p.tucked||p.diveStop>0,glide:p.groundGlide>0,slide:p.slide>0,ground:p.ground,fall:p.fall});if(partyHost)sock.emit('bd:botPoses',bots.map(b=>({x:b.x,y:b.y,z:b.z,dir:b.dir,ground:b.ground,fall:b.fall,dive:b.dive>0,prone:b.diveAir||b.tucked||b.diveStop>0,glide:b.groundGlide>0,slide:b.slide>0,ball:b.ball>0,attack:b.attack?.kind||null})));}if(abilityNotice>0){abilityNotice-=dt;if(abilityNotice<=0)$("abilityStatus").textContent="";}for(const k of Object.keys(ABILITIES)){const el=$(k),v=p.cd[k]||0;el.textContent=(abilityNames[k]||k[0].toUpperCase()+k.slice(1))+(v>0?" "+Math.ceil(v):"");el.disabled=v>0||p.disabled>0;}}}if(!running||clock>0)animatePeers(dt);animateFragments(dt);camera(dt);if(running){r.render(s,c);}else{preview.g.rotation.y=Math.sin(now*.0008)*.16;lobbyCamera.aspect=c.aspect;lobbyCamera.updateProjectionMatrix();const portrait=c.aspect<1.15;lobbyCamera.position.set(portrait?0:1.0,1.2,portrait?5.0:4.7);lobbyCamera.lookAt(portrait?0:1.0,portrait?.25:.88,0);r.render(lobbyScene,lobbyCamera);}const label=$("playerName");if(running&&label){const v=nameProjection.set(p.x,p.y+1.9,p.z).project(c);label.hidden=v.z>1||v.z< -1||Math.abs(v.x)>1||Math.abs(v.y)>1;label.style.left=(v.x*.5+.5)*100+"%";label.style.top=(-v.y*.5+.5)*100+"%";}else if(label)label.hidden=true;}
function loop(now){requestAnimationFrame(loop);const raw=(now-last)/1000,dt=clamp(raw,0,.05);last=now;if(running&&raw>0&&raw<.3){fpsMean+=(Math.min(120,1/raw)-fpsMean)*.035;qualityAge+=raw;if(qualityAge>2.5){qualityAge=0;const max=Math.min(devicePixelRatio,2),min=Math.min(max,.8),want=fpsMean<31?Math.max(min,renderRatio-.15):fpsMean>54?Math.min(max,renderRatio+.1):renderRatio;if(Math.abs(want-renderRatio)>.03){renderRatio=want;r.setPixelRatio(renderRatio);}}}if(failed&&!running)return;try{tick(now,dt);failed=false}catch(err){running=false;failed=true;console.error('Block Dash frame:',err);$('menu').hidden=false;$('msg').textContent='';$('status').textContent='Spel onderbroken: '+(err?.message||err)+'. Probeer opnieuw.'}}p.g.position.set(0,0,5);bot.g.position.set(2,0,3);requestAnimationFrame(loop);onresize=()=>{c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix();r.setSize(innerWidth,innerHeight)}})();
