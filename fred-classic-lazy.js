
(() => {
const errorBox=document.getElementById('error');
if(!window.THREE){errorBox.style.display='block';errorBox.textContent='Three.js kon niet worden geladen. Controleer je internetverbinding en open dit bestand opnieuw.';return;}
window.addEventListener('error',e=>{const b=document.getElementById('error');b.style.display='block';b.textContent='Er ging iets mis in de game:\\n'+(e.message||'Onbekende fout')+'\\nRegel: '+(e.lineno||'?');});

const canvas=document.getElementById('game');
let renderer;
try {
  renderer=new THREE.WebGLRenderer({canvas,antialias:false, powerPreference:'high-performance'});
} catch(err) {
  errorBox.style.display='block';
  errorBox.textContent='De 3D-game kon niet starten omdat WebGL niet beschikbaar is in deze browser/apparaat. Open het bestand in Chrome of Edge en schakel hardwareversnelling in.\n\nDetails: '+err.message;
  return;
}
const cityPerfPreferred=localStorage.getItem('fredPerformance')==='1';
const cityCoarse=matchMedia('(pointer:coarse)').matches;
const cityMaxRatio=Math.min(devicePixelRatio||1,cityPerfPreferred?.75:cityCoarse?1:1.15);
let cityRatio=cityMaxRatio,cityFrameAvg=1/60,cityQualityTime=0,cityViewDistance=cityPerfPreferred?120:cityCoarse?140:175,cityDetailLevel=cityPerfPreferred?0:1,cityGoodWindows=0;
renderer.setPixelRatio(cityRatio);
function cityAdapt(rawDt){if(rawDt<=0)return;rawDt=Math.min(.25,rawDt);cityFrameAvg+=(rawDt-cityFrameAvg)*.055;if((cityQualityTime+=rawDt)<2)return;cityQualityTime=0;let next=cityRatio;if(cityFrameAvg>1/43){cityGoodWindows=0;next=Math.max(Math.min(.55,cityMaxRatio),cityRatio-.12);if(cityFrameAvg>1/31){cityDetailLevel=0;cityViewDistance=95;}else cityViewDistance=120;}else if(cityFrameAvg<1/56){if(++cityGoodWindows>=3){cityGoodWindows=0;next=Math.min(cityMaxRatio,cityRatio+.06);cityViewDistance=cityPerfPreferred?120:cityCoarse?140:175;cityDetailLevel=cityPerfPreferred?0:1;}}else cityGoodWindows=0;if(Math.abs(next-cityRatio)>.001){cityRatio=next;renderer.setPixelRatio(cityRatio);resizeGame();}}

function resizeGame(){
  const host=document.getElementById('gta');
  const w=Math.max(1,host.clientWidth||window.innerWidth);
  const h=Math.max(1,host.clientHeight||window.innerHeight-54);
  camera.aspect=(split?w/2:w)/h;camera2.aspect=camera.aspect;camera2.updateProjectionMatrix();
  camera.updateProjectionMatrix();
  renderer.setSize(w,h,false);
}
canvas.style.width='100%';
canvas.style.height='100%';
renderer.shadowMap.enabled=false; renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setClearColor(0x8bc4ec);
const scene=new THREE.Scene(); scene.background=new THREE.Color(0x8bc4ec); scene.fog=new THREE.Fog(0x8bc4ec,90,240);
const camera=new THREE.PerspectiveCamera(65,innerWidth/innerHeight,.1,400);const camera2=new THREE.PerspectiveCamera(65,1,.1,400);
const cityAmbient=new THREE.HemisphereLight(0xd9efff,0x65704e,1.25);scene.add(cityAmbient);
const sun=new THREE.DirectionalLight(0xfff0d2,1.25);sun.position.set(-35,65,25);sun.castShadow=true;const shadowSize=matchMedia("(pointer:coarse)").matches?1024:2048;sun.shadow.mapSize.set(shadowSize,shadowSize);sun.shadow.camera.left=-65;sun.shadow.camera.right=65;sun.shadow.camera.top=65;sun.shadow.camera.bottom=-65;sun.shadow.camera.near=1;sun.shadow.camera.far=180;sun.shadow.bias=-.00015;sun.shadow.normalBias=.035;sun.shadow.camera.updateProjectionMatrix();scene.add(sun);
const cityLowGraphics=cityPerfPreferred;
const cityMobileGraphics=matchMedia('(pointer:coarse)').matches;
let cityArtSeed=481291;function cityArtRandom(){cityArtSeed=(Math.imul(cityArtSeed,1664525)+1013904223)>>>0;return cityArtSeed/4294967296;}
const mat=(c,rough=.85)=>new THREE.MeshStandardMaterial({color:c,roughness:rough});
// Soft sky gradient with lightweight analytic clouds. No postprocessing pass.
const citySkyUniforms={day:{value:1},horizon:{value:new THREE.Color(0x9cb6c6)},zenith:{value:new THREE.Color(0x467eaf)},sunDir:{value:new THREE.Vector3(-.5,.75,.35).normalize()},time:{value:0},clouds:{value:0}};
const citySky=new THREE.Mesh(new THREE.SphereGeometry(360,32,16),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,depthTest:false,uniforms:citySkyUniforms,vertexShader:`varying vec3 vDir;void main(){vDir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,fragmentShader:`varying vec3 vDir;uniform float day,time,clouds;uniform vec3 horizon,zenith,sunDir;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec3 d=normalize(vDir);float up=max(0.,d.y);vec3 c=mix(horizon,zenith,pow(up,.55));float sd=max(0.,dot(d,sunDir));c+=vec3(1.,.72,.38)*pow(sd,24.)*.25*day;c+=vec3(1.,.88,.65)*smoothstep(.9984,.9995,sd)*day;if(clouds>.5&&d.y>.025){vec2 p=d.xz/(d.y+.30)*3.+vec2(time*.004,0.);float f=n(p)*.6+n(p*2.03)*.27+n(p*4.07)*.13;float a=smoothstep(.53,.73,f)*smoothstep(.025,.20,d.y);c=mix(c,mix(vec3(.10,.13,.20),vec3(.82,.86,.88),day),a*.68);}gl_FragColor=vec4(clamp(c,0.,1.),1.);}`}));citySky.frustumCulled=false;citySky.renderOrder=-10000;scene.add(citySky);
function cityDrawSky(cam){citySky.position.copy(cam.position);}
function citySkyLight(daylight){const warmth=Math.max(0,1-Math.abs(daylight-.48)*3);citySkyUniforms.day.value=daylight;citySkyUniforms.time.value=dayClock;citySkyUniforms.horizon.value.setRGB(.055+.56*daylight+.13*warmth,.075+.61*daylight,.13+.62*daylight-.035*warmth);citySkyUniforms.zenith.value.setRGB(.012+.20*daylight,.025+.39*daylight,.065+.61*daylight);citySky.visible=carWeather!=='fog';}

const mats={grass:mat(0x598b4d),road:mat(0x343a42),side:mat(0xb6b3a7),line:mat(0xe8e3cb),glass:mat(0x6ca8bd,.35),dark:mat(0x20252b),skin:mat(0xe4b58e)};
const extraCitySolids=[];let captureCityBoxes=true;
function box(w,h,d,m,x,y,z,shadow=true){if(captureCityBoxes&&(h>.46||(h>.10&&y+h/2<=.34))&&w>=.25&&d>=.25)extraCitySolids.push({x,z,w,d,h:y+h/2,bottom:Math.max(0,y-h/2)});const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=shadow;o.receiveShadow=true;scene.add(o);return o;}
const ROAD=9,BLOCK=40-ROAD,GRID=8,ROADLEN=40*GRID*2+40,WORLD_GRID=82,WORLD_LEN=FredMegaWorld.LEN,MAP_LIMIT=FredMegaWorld.LIMIT;
const ground=new THREE.Mesh(new THREE.PlaneGeometry(WORLD_LEN+40,WORLD_LEN+40),mats.grass);ground.rotation.x=-Math.PI/2;ground.position.y=-.13;ground.receiveShadow=true;scene.add(ground);
// ===== Stad v2: raster, rivieren met bruggen en schansen, strand en speciale plekken =====

const buildingColliders=[],solidColliders=[],wheels=[],rotors=[];
let citySeed=274029;function cityRandom(){citySeed=(Math.imul(citySeed,1664525)+1013904223)>>>0;return citySeed/4294967296;}
const usaPonds=[],pondCells=new Map();let pondIndexReady=false;
const R1={z0:53,z1:70,br:Array.from({length:WORLD_GRID*2+1},(_,i)=>i-WORLD_GRID)},R2={x0:-107,x1:-90,br:Array.from({length:WORLD_GRID*2+1},(_,i)=>i-WORLD_GRID)};
function onBridge(x,z){const k=Math.round(x/40),m=Math.round(z/40);return Math.abs(k)<=FredMegaWorld.GRID&&Math.abs(x-k*40)<4.6&&z>R1.z0-3&&z<R1.z1+3||Math.abs(m)<=FredMegaWorld.GRID&&Math.abs(z-m*40)<4.6&&x>R2.x0-3&&x<R2.x1+3;}
function pondAt(x,z,m=0){if(FredMegaWorld.pondAt(x,z,m))return true;const candidates=pondIndexReady&&m<=20?pondCells.get(Math.floor(x/40)+","+Math.floor(z/40))||[]:usaPonds;for(const p of candidates){if(Math.abs(x-p[0])>p[2]+m||Math.abs(z-p[1])>p[3]+m)continue;if(((x-p[0])/(p[2]+m))**2+((z-p[1])/(p[3]+m))**2<1)return true;}return false;}
function inWater(p){if(p.y>1.7)return false;if(pondAt(p.x,p.z))return true;return((p.z>R1.z0&&p.z<R1.z1)||(p.x>R2.x0&&p.x<R2.x1))&&!onBridge(p.x,p.z);}
function nearWater(p,m){return pondAt(p.x,p.z,m)||(p.z>R1.z0-m&&p.z<R1.z1+m)||(p.x>R2.x0-m&&p.x<R2.x1+m);}
function canvasTex(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(cityLowGraphics?1:cityMobileGraphics?2:8,renderer.capabilities.getMaxAnisotropy());return t;}
function cityGrain(g,w,h,amount=10){const img=g.getImageData(0,0,w,h),a=img.data;for(let i=0;i<a.length;i+=4){const d=(cityArtRandom()-.5)*amount;for(let j=0;j<3;j++)a[i+j]=Math.max(0,Math.min(255,a[i+j]+d));}g.putImageData(img,0,0);}
function asphalt(g,w,h){g.fillStyle='#41454a';g.fillRect(0,0,w,h);g.fillStyle='rgba(255,255,255,.05)';for(let i=0;i<160;i++)g.fillRect(cityRandom()*w,cityRandom()*h,2,2);cityGrain(g,w,h,22);g.fillStyle='rgba(21,24,27,.09)';g.fillRect(w*.20,0,w*.075,h);g.fillRect(w*.73,0,w*.075,h);for(let n=0;n<7;n++){const x=cityArtRandom()*w,y=cityArtRandom()*h;g.fillStyle='rgba(91,92,89,.13)';g.fillRect(x,y,3+cityArtRandom()*9,1+cityArtRandom()*5);}g.strokeStyle='rgba(17,21,24,.24)';g.lineWidth=.6;for(let i=0;i<5;i++){const x=cityArtRandom()*w,y=cityArtRandom()*h;g.beginPath();g.moveTo(x,y);g.lineTo(x+3,y+6);g.lineTo(x+7,y+10);g.stroke();}}
const cityGroundTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#728355';g.fillRect(0,0,w,h);cityGrain(g,w,h,45);for(let i=0;i<750;i++){g.fillStyle=i%3?'#61774e77':'#a2a17677';g.fillRect(cityArtRandom()*w,cityArtRandom()*h,1+cityArtRandom()*2,1+cityArtRandom()*3);}});cityGroundTex.repeat.set(WORLD_LEN/8,WORLD_LEN/8);mats.grass.color.setHex(0xffffff);mats.grass.map=cityGroundTex;mats.grass.needsUpdate=true;
const texZ=canvasTex(cityLowGraphics?128:256,cityLowGraphics?128:256,(g,w,h)=>{asphalt(g,w,h);g.scale(w/64,h/64);w=h=64;g.fillStyle='#e8e3c9';g.fillRect(w/2-1.5,6,3,20);g.fillRect(w/2-1.5,38,3,20);g.fillRect(3,0,2,h);g.fillRect(w-5,0,2,h);});
const texX=canvasTex(cityLowGraphics?128:256,cityLowGraphics?128:256,(g,w,h)=>{asphalt(g,w,h);g.scale(w/64,h/64);w=h=64;g.fillStyle='#e8e3c9';g.fillRect(6,h/2-1.5,20,3);g.fillRect(38,h/2-1.5,20,3);g.fillRect(0,3,w,2);g.fillRect(0,h-5,w,2);});
const texI=canvasTex(cityLowGraphics?128:256,cityLowGraphics?128:256,(g,w,h)=>{asphalt(g,w,h);g.scale(w/64,h/64);w=h=64;g.fillStyle='#ecebe2';for(let i=0;i<6;i++){const p=13+i*7;g.fillRect(p,1,4,10);g.fillRect(p,h-11,4,10);g.fillRect(1,p,10,4);g.fillRect(w-11,p,10,4);}});
texZ.repeat.set(1,ROADLEN/8);texX.repeat.set(ROADLEN/8,1);
const roadMatZ=new THREE.MeshStandardMaterial({map:texZ,roughness:.9}),roadMatX=new THREE.MeshStandardMaterial({map:texX,roughness:.9}),roadMatI=new THREE.MeshStandardMaterial({map:texI,roughness:.9});
function plane(w,h,m,x,y,z){const p=new THREE.Mesh(new THREE.PlaneGeometry(w,h),m);p.rotation.x=-Math.PI/2;p.position.set(x,y,z);p.receiveShadow=true;scene.add(p);}
const interGeo=new THREE.PlaneGeometry(ROAD+5,ROAD+5),intersections=new THREE.InstancedMesh(interGeo,roadMatI,(2*GRID+1)**2),roadDummy=new THREE.Object3D();let intersectionIndex=0;
roadDummy.rotation.x=-Math.PI/2;
for(let k=-GRID;k<=GRID;k++){
 plane(ROAD,ROADLEN,roadMatZ,k*40,.03,0);plane(ROADLEN,ROAD,roadMatX,0,.031,k*40);
 for(let m=-GRID;m<=GRID;m++){roadDummy.position.set(k*40,.05,m*40);roadDummy.updateMatrix();intersections.setMatrixAt(intersectionIndex++,roadDummy.matrix);}
}
for(let n=0;n<intersectionIndex;n++)intersections.setColorAt(n,new THREE.Color(0xffffff));intersections.instanceColor.needsUpdate=true;intersections.receiveShadow=true;intersections.frustumCulled=false;scene.add(intersections);
// rivieren + bruggen (bij de ontbrekende bruggen moet je met een schans over het water)
const waterTex=(rx,ry)=>{const t=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#2a86c8';g.fillRect(0,0,w,h);g.strokeStyle='rgba(255,255,255,.3)';g.lineWidth=2;for(let i=0;i<8;i++){const x=cityRandom()*w,y=cityRandom()*h;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+8,y-4,x+16,y);g.stroke();}});t.repeat.set(rx,ry);return t;};
const wt1=waterTex(ROADLEN/10,1.4),wt2=waterTex(1.4,ROADLEN/10);
plane(ROADLEN,R1.z1-R1.z0,new THREE.MeshStandardMaterial({map:wt1,roughness:.15,metalness:.1}),0,.12,(R1.z0+R1.z1)/2);
plane(R2.x1-R2.x0,ROADLEN,new THREE.MeshStandardMaterial({map:wt2,roughness:.15,metalness:.1}),(R2.x0+R2.x1)/2,.121,0);
const savedCoreSeed=citySeed;const outerWaterZ=waterTex((WORLD_LEN-ROADLEN)/20,1.4),outerWaterX=waterTex(1.4,(WORLD_LEN-ROADLEN)/20);
for(const side of [-1,1]){const mid=side*(WORLD_LEN+ROADLEN)/4;plane((WORLD_LEN-ROADLEN)/2,R1.z1-R1.z0,new THREE.MeshStandardMaterial({map:outerWaterZ,roughness:.2}),mid,.12,(R1.z0+R1.z1)/2);plane(R2.x1-R2.x0,(WORLD_LEN-ROADLEN)/2,new THREE.MeshStandardMaterial({map:outerWaterX,roughness:.2}),(R2.x0+R2.x1)/2,.121,mid);}
citySeed=savedCoreSeed;const deckMat=mat(0x3a3f47),railMat=mat(0xd9d5cb);
for(const k of R1.br){const L=R1.z1-R1.z0+4,zc=(R1.z0+R1.z1)/2;box(ROAD+.4,.45,L,deckMat,k*40,.225,zc,false);for(const s of[-1,1])box(.3,.9,L,railMat,k*40+s*(ROAD/2+.05),.75,zc,false);}
for(const m of R2.br){const L=R2.x1-R2.x0+4,xc=(R2.x0+R2.x1)/2;box(L,.45,ROAD+.4,deckMat,xc,.225,m*40,false);for(const s of[-1,1])box(L,.9,.3,railMat,xc,.75,m*40+s*(ROAD/2+.05),false);}
// materialen
const sideTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#b6b3a9';g.fillRect(0,0,w,h);cityGrain(g,w,h,18);g.strokeStyle='#8c8a83';g.lineWidth=1.5;g.strokeRect(.75,.75,w-1.5,h-1.5);g.strokeStyle='#d5d1c5';g.strokeRect(2,2,w-4,h-4);});sideTex.repeat.set(8,8);
const sideMat=new THREE.MeshStandardMaterial({map:sideTex,roughness:.95}),parkMat=mat(0x6fa85d,.95),pathMat=mat(0xcdbf99),stoneMat=mat(0x9aa0a6),waterMat=mat(0x4aa3d8,.2),benchMat=mat(0x8a6a44),sandMat=mat(0xe6d49b,.95);
const whiteMat=mat(0xf2f2ee),yellowMat=mat(0xf5c842),lightMat=new THREE.MeshBasicMaterial({color:0xfff2b0}),darkGround=mat(0x585d63);
const palette=['#c9b79c','#b5a08a','#9bb0bd','#d9c7a2','#a98b84','#8fa28f','#e0d2b8','#7f93ad','#b38f6e'];
const glassCols=['#5b9fc9','#6fb7a8','#8aa4d6','#7fa7b8'],indCols=['#9aa3a8','#b8b19a','#8f9aa8'];
const facadeCache={};
function facadeMat(color,style){const key=color+style;if(facadeCache[key])return facadeCache[key];
 const t=canvasTex(cityLowGraphics?128:256,cityLowGraphics?128:256,(g,w,h)=>{
  const size=w;g.scale(w/128,h/128);w=h=128;
  if(style==='glass'){g.fillStyle=color;g.fillRect(0,0,w,h);for(let cx=0;cx<4;cx++)for(let cy=0;cy<4;cy++){g.fillStyle='rgba(255,255,255,'+(.08+cityRandom()*.3)+')';g.fillRect(cx*32+2,cy*32+2,28,28);}g.strokeStyle='rgba(10,30,50,.55)';g.lineWidth=2;for(let i=0;i<=4;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,h);g.moveTo(0,i*32);g.lineTo(w,i*32);g.stroke();}}
  else if(style==='ind'){g.fillStyle=color;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.12)';for(let x=0;x<w;x+=8)g.fillRect(x,0,3,h);g.fillStyle='#394047';g.fillRect(34,60,60,68);g.fillStyle='rgba(255,255,255,.12)';for(let y=64;y<128;y+=8)g.fillRect(34,y,60,2);}
  else{g.fillStyle=color;g.fillRect(0,0,w,h);g.fillStyle='rgba(0,0,0,.08)';g.fillRect(0,h-6,w,6);
   for(let cx=0;cx<2;cx++)for(let cy=0;cy<2;cy++){const x=cx*64+14,y=cy*64+12,lit=cityRandom()<.25;g.fillStyle='#2b3138';g.fillRect(x-3,y-3,42,46);
    const gr=g.createLinearGradient(x,y,x,y+40);gr.addColorStop(0,lit?'#ffe9a8':'#9fdcf2');gr.addColorStop(1,lit?'#f3b94a':'#4b8fb0');
    g.fillStyle=gr;g.fillRect(x,y,36,40);g.fillStyle='#2b3138';g.fillRect(x+17,y,2,40);g.fillRect(x,y+19,36,2);
    g.fillStyle='rgba(255,255,255,.35)';g.fillRect(x+3,y+3,10,3);g.fillStyle='rgba(0,0,0,.25)';g.fillRect(x-4,y+43,44,4);}}
  // Fine material variation, brick joints and window reflections without extra meshes.
  if(style==='brick'){g.strokeStyle='rgba(40,34,29,.13)';g.lineWidth=.55;for(let y=0;y<128;y+=8){g.beginPath();g.moveTo(0,y);g.lineTo(128,y);g.stroke();for(let x=(y%16?8:0);x<128;x+=16){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+8);g.stroke();}}}
  if(style==='glass'){for(let x=0;x<128;x+=32)for(let y=0;y<128;y+=32){const gr=g.createLinearGradient(x,y,x+29,y+29);gr.addColorStop(0,'rgba(215,237,249,.26)');gr.addColorStop(.55,'rgba(125,170,196,.05)');gr.addColorStop(1,'rgba(15,35,51,.34)');g.fillStyle=gr;g.fillRect(x+3,y+3,26,26);}}
  g.setTransform(1,0,0,1,0,0);cityGrain(g,size,size,style==='glass'?6:14);
 });
 return facadeCache[key]=new THREE.MeshStandardMaterial({map:t,roughness:style==='glass'?.25:.8,metalness:style==='glass'?.4:0});}
const roofMat=mat(0x4d555b),cornMat=mat(0x6b747a),acMat=mat(0x8c9399),antMat=mat(0x2a2f34),awnMats=[0xd85850,0x3c83c2,0x4e995f,0xe0a030].map(c=>mat(c)),roofCols=[0x9a3b2e,0x6d4a3a,0x3b4f66,0x7a2f2f].map(c=>mat(c));
function addBuilding(x,z,w,d,h,color,o={}){
 const st=o.style||'brick',y0=o.y0||0,tile=o.tile||6.8;
 const geo=new THREE.BoxGeometry(w,h,d),uv=geo.attributes.uv;
 for(let f=0;f<6;f++){if(f===2||f===3)continue;const su=Math.max(1,Math.round((f<2?d:w)/tile)),sv=Math.max(1,Math.round(h/tile));for(let i=0;i<4;i++){const j=f*4+i;uv.setXY(j,uv.getX(j)*su,uv.getY(j)*sv);}}
 const fm=facadeMat(color,st),m=new THREE.Mesh(geo,[fm,fm,roofMat,roofMat,fm,fm]);
 m.position.set(x,y0+h/2+.2,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
 if(o.cornice!==false)box(w+.4,.35,d+.4,cornMat,x,y0+h+.38,z);
 if(o.deco!==false){const r=cityRandom();if(r<.35)box(1.6,1,1.6,acMat,x+(cityRandom()-.5)*w*.4,y0+h+.9,z+(cityRandom()-.5)*d*.4);else if(r<.5)box(.12,3.5,.12,antMat,x,y0+h+2.1,z);}
 if(o.awning&&cityRandom()<.5)box(w*.7,.22,1.1,awnMats[Math.floor(cityRandom()*4)],x,3,z-d/2-.5,false);
 buildingColliders.push({x,z,w,d,h:y0+h+.2,bottom:y0+.2});solidColliders.push({x,z,w,d,type:'building'});
}
function addBox(x,z,w,d,h,m){box(w,h,d,m,x,h/2+.2,z);buildingColliders.push({x,z,w,d,h:h+.2});solidColliders.push({x,z,w,d,type:'building'});}
function house(x,z,w,d,h,color){addBuilding(x,z,w,d,h,color,{cornice:false,deco:false});
 const r=new THREE.Mesh(new THREE.ConeGeometry(Math.max(w,d)*.78,3,4),roofCols[Math.floor(cityRandom()*4)]);r.rotation.y=Math.PI/4;r.position.set(x,h+1.7,z);r.castShadow=true;scene.add(r);box(.7,1.6,.7,cornMat,x+w*.22,h+2.5,z);}
const treeSpots=[],lampSpots=[],palmSpots=[],umbSpots=[];
function beach(xc,zc,w,d){box(w,.2,d,sandMat,xc,.1,zc,false);
 const horiz=w>d;for(let t=0;t<2;t++)palmSpots.push([xc+(horiz?(cityRandom()-.5)*(w-4):(cityRandom()-.5)*2),zc+(horiz?(cityRandom()-.5)*2:(cityRandom()-.5)*(d-4))]);
 for(let t=0;t<3;t++)umbSpots.push([xc+(horiz?(cityRandom()-.5)*(w-4):(cityRandom()-.5)*2),zc+(horiz?(cityRandom()-.5)*2:(cityRandom()-.5)*(d-4)),t]);
 if(cityRandom()<.5){const hx=xc+(horiz?(cityRandom()-.5)*(w-8):0),hz=zc+(horiz?0:(cityRandom()-.5)*(d-8));addBox(hx,hz,3,3,2.6,mat(0xf4d27a));const r=new THREE.Mesh(new THREE.ConeGeometry(2.7,1.3,4),awnMats[0]);r.rotation.y=Math.PI/4;r.position.set(hx,3.5,hz);scene.add(r);}}
function special(type,cx,cz){
 if(type==='stadium'){box(BLOCK,.05,BLOCK,mat(0x80858c),cx,.23,cz,false);box(18,.06,12,mat(0x3f9a4a),cx,.27,cz,false);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.6,.08,6,24),whiteMat);ring.rotation.x=-Math.PI/2;ring.position.set(cx,.31,cz);scene.add(ring);
  const sm=mat(0xb34a4a),sm2=mat(0x2d5fa3);addBox(cx,cz-12,30,5,6,sm);addBox(cx,cz+12,30,5,6,sm2);addBox(cx-12.5,cz,5,16,6,sm2);addBox(cx+12.5,cz,5,16,6,sm);
  for(const [sx,sz] of [[-14,-14],[14,-14],[-14,14],[14,14]]){box(.5,15,.5,antMat,cx+sx,7.7,cz+sz);box(2.2,.8,1.2,lightMat,cx+sx,15.5,cz+sz,false);}
 }else if(type==='fair'){box(BLOCK,.05,BLOCK,mat(0xc9b98f),cx,.23,cz,false);
  const wg=new THREE.Group();wg.position.set(cx,11.5,cz);scene.add(wg);const wm=mat(0xe8e8ec),pods=[];
  wg.add(new THREE.Mesh(new THREE.TorusGeometry(8.5,.22,8,40),wm));wg.add(new THREE.Mesh(new THREE.TorusGeometry(4,.15,8,28),wm));
  for(let i=0;i<8;i++){const sp=new THREE.Mesh(new THREE.BoxGeometry(.15,17,.15),wm);sp.rotation.z=i*Math.PI/8;wg.add(sp);}
  const podCols=[0xe74c3c,0xf1c40f,0x3498db,0x2ecc71,0x9b59b6,0xe67e22];
  for(let i=0;i<12;i++){const a=i*Math.PI/6,p=new THREE.Mesh(new THREE.BoxGeometry(1.6,1.3,1.6),mat(podCols[i%6]));p.position.set(Math.cos(a)*8.5,Math.sin(a)*8.5,0);wg.add(p);pods.push(p);}
  wheels.push({g:wg,pods});
  for(const s of[-1,1]){const leg=new THREE.Mesh(new THREE.BoxGeometry(.6,12.5,.6),wm);leg.position.set(cx+s*3.2,5.9,cz);leg.rotation.z=-s*.28;leg.castShadow=true;scene.add(leg);}
  buildingColliders.push({x:cx,z:cz,w:12,d:2.5,h:11});solidColliders.push({x:cx,z:cz,w:12,d:2.5,type:'building'});
  [[-10,-10],[10,-10],[-10,10],[10,10]].forEach(([sx,sz],i)=>{const t=new THREE.Mesh(new THREE.ConeGeometry(3,3.4,8),mat(podCols[i]));t.position.set(cx+sx,1.9,cz+sz);t.castShadow=true;scene.add(t);buildingColliders.push({x:cx+sx,z:cz+sz,w:4,d:4,h:3.6});solidColliders.push({x:cx+sx,z:cz+sz,w:4,d:4,type:'building'});});
 }else if(type==='harbor'){box(BLOCK,.05,BLOCK,darkGround,cx,.23,cz,false);
  const cc=[0xc0392b,0x2980b9,0xf39c12,0x27ae60,0x7f8c8d,0x8e44ad];
  for(let r=0;r<3;r++)for(let c=0;c<3;c++){if(cityRandom()<.2)continue;const n=1+Math.floor(cityRandom()*2.99);for(let l=0;l<n;l++)box(6,2.6,2.4,mat(cc[Math.floor(cityRandom()*6)]),cx-10+c*10,.2+1.3+l*2.6,cz-10+r*10);buildingColliders.push({x:cx-10+c*10,z:cz-10+r*10,w:6,d:2.4,h:n*2.6+.2});solidColliders.push({x:cx-10+c*10,z:cz-10+r*10,w:6,d:2.4,type:'building'});}
  for(const sx of[-5,5])for(const sz of[-3,3])box(.6,17,.6,mat(0xd98c1a),cx+sx,8.7,cz+sz);box(24,1.4,1.4,mat(0xd98c1a),cx,17.6,cz-3);box(24,1.4,1.4,mat(0xd98c1a),cx,17.6,cz+3);
 }else if(type==='heli'){box(BLOCK,.05,BLOCK,mat(0x8a9097),cx,.23,cz,false);
  const pad=new THREE.Mesh(new THREE.CylinderGeometry(9,9,.12,32),mat(0x4a4f56));pad.position.set(cx,.3,cz-3);scene.add(pad);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(7.6,.18,6,32),yellowMat);ring.rotation.x=-Math.PI/2;ring.position.set(cx,.4,cz-3);scene.add(ring);
  box(.8,.05,6,yellowMat,cx-1.8,.38,cz-3,false);box(.8,.05,6,yellowMat,cx+1.8,.38,cz-3,false);box(4,.05,.8,yellowMat,cx,.38,cz-3,false);
  const hg=new THREE.Group();hg.position.set(cx,1.5,cz-3);scene.add(hg);const body=new THREE.Mesh(new THREE.SphereGeometry(1.5,12,10),mat(0xd83d36));body.scale.set(1,.85,1.6);hg.add(body);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,4),mat(0xd83d36));tail.position.set(0,.2,-3.2);hg.add(tail);
  const rot=new THREE.Mesh(new THREE.BoxGeometry(9,.06,.35),antMat);rot.position.set(0,1.6,0);hg.add(rot);rotors.push(rot);
  addBuilding(cx,cz+11,22,9,6,'#9aa3a8',{style:'ind',tile:13});
 }else if(type==='forest'){box(BLOCK,.05,BLOCK,mat(0x4e8a43),cx,.23,cz,false);
  const pond=new THREE.Mesh(new THREE.CylinderGeometry(5,5,.1,24),waterMat);pond.position.set(cx+4,.3,cz-3);scene.add(pond);
  for(let t=0;t<48;t++){const px=cx+(cityRandom()-.5)*28,pz=cz+(cityRandom()-.5)*28;if(Math.hypot(px-cx-4,pz-cz+3)>7)treeSpots.push([px,pz]);}
  for(let t=0;t<5;t++){const r=new THREE.Mesh(new THREE.SphereGeometry(.9,6,5),stoneMat);r.scale.y=.6;r.position.set(cx+(cityRandom()-.5)*24,.4,cz+(cityRandom()-.5)*24);scene.add(r);}
 }else if(type==='gas'){box(BLOCK,.05,BLOCK,darkGround,cx,.23,cz,false);
  for(const sx of[-5,5])for(const sz of[-3,3])box(.5,5,.5,whiteMat,cx+sx,2.7,cz+sz);box(13,.6,9,mat(0xd83d36),cx,5.4,cz);
  for(const sx of[-2.5,2.5])box(.9,1.5,.7,mat(0xe9edf2),cx+sx,1,cz);
  addBuilding(cx,cz+11,14,7,4.5,'#e0d2b8',{cornice:true,deco:false});box(.5,9,.5,antMat,cx-11,4.7,cz-8);box(3,2.4,.4,yellowMat,cx-11,9.5,cz-8);
 }else{ // park met fontein
  box(BLOCK-3,.05,BLOCK-3,parkMat,cx,.23,cz,false);box(BLOCK-3,.06,2.2,pathMat,cx,.24,cz,false);box(2.2,.06,BLOCK-3,pathMat,cx,.24,cz,false);
  const f1=new THREE.Mesh(new THREE.CylinderGeometry(2.8,3,.7,24),stoneMat);f1.position.set(cx,.55,cz);f1.castShadow=true;scene.add(f1);buildingColliders.push({x:cx,z:cz,w:5.7,d:5.7,h:.9,bottom:0});
  const f2=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,.72,24),waterMat);f2.position.set(cx,.56,cz);scene.add(f2);box(.5,1.6,.5,stoneMat,cx,1.2,cz);
  for(const [bx,bz] of [[-7,5],[7,-5],[5,7],[-5,-7]])box(2.2,.45,.6,benchMat,cx+bx,.5,cz+bz,false);
  for(let t=0;t<10;t++)treeSpots.push([cx+(cityRandom()-.5)*26,cz+(cityRandom()-.5)*26]);
 }
}
const specials={'2,-3':'stadium','-2,-2':'fair','3,2':'harbor','3,3':'harbor','-2,3':'heli','3,-3':'forest','-4,-4':'forest','1,-1':'gas','0,-3':'park','2,0':'park'};
for(let i=-GRID;i<GRID;i++)for(let j=-GRID;j<GRID;j++){
 const cx=i*40+20,cz=j*40+20,key=i+','+j,dist=Math.hypot(cx,cz);
 if(j===1||i===-3){ // rivierblokken: zandstrand langs de oevers
  if(j===1&&i===-3)continue;
  if(j===1){beach(cx,(R1.z0+44.5)/2,BLOCK,R1.z0-44.5);beach(cx,(R1.z1+75.5)/2,BLOCK,75.5-R1.z1);}
  else{beach((-115.5+R2.x0)/2,cz,R2.x0+115.5,BLOCK);beach((R2.x1-84.5)/2,cz,-84.5-R2.x1,BLOCK);}
  continue;
 }
 const gunSite=window.FredCarWeapons.shops.find(s=>s.cx===cx&&s.cz===cz);
 if(gunSite){
  box(BLOCK,.12,BLOCK,sideMat,cx,.06,cz,false);
  addBox(cx,cz+4,12,8,4.2,mat(0x394751));
  box(11,.6,.35,mat(0xe9aa45),cx,3.8,cz-.15,false);
  box(2.6,2.7,.12,mat(0x1d2631),cx,1.55,cz-.13,false);
  const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:canvasTex(256,64,(g)=>{g.fillStyle='#192532';g.fillRect(0,0,256,64);g.fillStyle='#ffd176';g.font='bold 34px Arial';g.textAlign='center';g.fillText('GUN SHOP',128,44);})}));sign.position.set(cx,5.1,cz);sign.scale.set(9,2.25,1);scene.add(sign);
  const ring=new THREE.Mesh(new THREE.TorusGeometry(2.2,.12,8,32),new THREE.MeshBasicMaterial({color:0xffcb65}));ring.rotation.x=-Math.PI/2;ring.position.set(gunSite.x,.19,gunSite.z);scene.add(ring);continue;
 }
 if(Math.abs(cx)>160||Math.abs(cz)>160){
  // Sparse outer districts: clear run-ups, open meadows and industrial lots.
  const district=(i*17+j*31+500)%7;
  if(district===0||district===3){box(BLOCK,.12,BLOCK,sideMat,cx,.06,cz,false);addBuilding(cx,cz,16,14,6+cityRandom()*7,district===0?'#9aa3a8':'#c9b79c',{style:district===0?'ind':'brick',deco:false});}
  else if(district===1||district===4){for(let t=0;t<5;t++)treeSpots.push([cx+(cityRandom()-.5)*18,cz+(cityRandom()-.5)*18]);}
  else if(district===2){box(20,.04,20,parkMat,cx,.04,cz,false);}
  continue;
 }
 box(BLOCK,.2,BLOCK,sideMat,cx,.1,cz,false);
 for(const sx of [-1,1])for(const sz of [-1,1])lampSpots.push([cx+sx*(BLOCK/2-.6),cz+sz*(BLOCK/2-.6)]);
 for(let t=-10;t<=10;t+=10)for(const s of [-1,1]){if(cityRandom()<.65)treeSpots.push([cx+t,cz+s*(BLOCK/2-.9)]);if(cityRandom()<.65)treeSpots.push([cx+s*(BLOCK/2-.9),cz+t]);}
 const sp=specials[key];if(sp){special(sp,cx,cz);continue;}
 const zone=dist<95?'down':(cx>20&&cz>60)?'ind':dist>150?'res':'mix';
 if(zone!=='down'&&cityRandom()<.1){special('park',cx,cz);continue;}
 for(const sx of [-1,1])for(const sz of [-1,1]){
  const bx=cx+sx*7.2+(cityRandom()-.5)*.8,bz=cz+sz*7.2+(cityRandom()-.5)*.8;
  if(cityRandom()<.07){treeSpots.push([bx,bz]);continue;}
  const col=palette[Math.floor(cityRandom()*palette.length)];
  if(zone==='down'){const w=8.6+cityRandom()*2.2,d=8.6+cityRandom()*2.2,h=22+cityRandom()*34*(1.2-dist/160);
   const gc=glassCols[Math.floor(cityRandom()*4)];addBuilding(bx,bz,w,d,h,gc,{style:'glass',tile:6.8});
   if(cityRandom()<.6)addBuilding(bx,bz,w*.6,d*.6,6+cityRandom()*10,gc,{style:'glass',y0:h,cornice:false});}
  else if(zone==='res'){const w=7+cityRandom()*2.5,d=7+cityRandom()*2.5;house(bx,bz,w,d,4+cityRandom()*2.5,col);treeSpots.push([bx+sx*4.5,bz+sz*4.5]);}
  else if(zone==='ind'){const w=8.8+cityRandom()*2,d=8.8+cityRandom()*2;addBuilding(bx,bz,w,d,5+cityRandom()*4,indCols[Math.floor(cityRandom()*3)],{style:'ind',tile:13,cornice:false});
   if(cityRandom()<.35){const sl=new THREE.Mesh(new THREE.CylinderGeometry(2.1,2.1,11,12),mat(0xcfd3d6));sl.position.set(bx+sx*3,5.7,bz+sz*3+sz*6);sl.castShadow=true;scene.add(sl);buildingColliders.push({x:sl.position.x,z:sl.position.z,w:4.2,d:4.2,h:11.2,bottom:.2});}}
  else addBuilding(bx,bz,8.5+cityRandom()*2.3,8.5+cityRandom()*2.3,8+cityRandom()*13,col,{awning:true});
 }
}
const dummy=new THREE.Object3D();
const cityInstanceChunks=[],cityInstanceGroups=new Map();
function instanced(geo,m,list,fn,chunk=80){const buckets=new Map();for(const p of list){const x=Math.floor(p[0]/chunk),z=Math.floor(p[1]/chunk),key=x+','+z;if(!buckets.has(key))buckets.set(key,{x,z,items:[]});buckets.get(key).items.push(p);}for(const {x,z,items} of buckets.values()){const im=new THREE.InstancedMesh(geo,m,items.length),hasTints=items.some(p=>typeof p[5]==='string'&&p[5].startsWith('#'));items.forEach((p,i)=>{fn(dummy,p);dummy.updateMatrix();im.setMatrixAt(i,dummy.matrix);im.setColorAt(i,new THREE.Color(hasTints&&typeof p[5]==='string'&&p[5].startsWith('#')?p[5]:'#ffffff'));});im.frustumCulled=false;im.userData.cityCenter=new THREE.Vector3(x*chunk+chunk/2,0,z*chunk+chunk/2);im.userData.cityRadius=chunk*.72+35;const groupKey=chunk+":"+x+":"+z;let group=cityInstanceGroups.get(groupKey);if(!group){group=new THREE.Group();group.userData.cityCenter=im.userData.cityCenter.clone();group.userData.cityRadius=chunk*.72+55;scene.add(group);cityInstanceGroups.set(groupKey,group);}group.add(im);cityInstanceChunks.push(im);}}
instanced(new THREE.CylinderGeometry(.14,.2,1.8,6),mat(0x6b4a30),treeSpots,(o,p)=>{o.position.set(p[0],1.1,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
[0x3c8750,0x4f9b59,0x277244].forEach((col,ci)=>{const list=treeSpots.filter((_,i)=>i%3===ci);
 instanced(new THREE.SphereGeometry(1.2,cityLowGraphics?8:12,cityLowGraphics?6:9),mat(col),list,(o,p)=>{const size=.86+Math.abs((p[0]*7+p[1]*3)%5)/12;o.position.set(p[0],2.6,p[1]);o.scale.set(size,.92*size,size);o.rotation.set(0,0,0);});
 if(!cityLowGraphics&&!cityCoarse){const clusters=list.flatMap(p=>[[p[0]-.48,p[1]+.23,2.7,.67],[p[0]+.48,p[1]-.23,2.64,.72],[p[0],p[1],3.05,.65]]);instanced(new THREE.IcosahedronGeometry(1,1),mat([0x507842,0x679653,0x396c40][ci]),clusters,(o,p)=>{o.position.set(p[0],p[2],p[1]);o.scale.set(p[3],p[3]*.87,p[3]);o.rotation.set(0,(p[0]+p[1])*.5,0);});}
 });
instanced(new THREE.CylinderGeometry(.07,.09,4.4,6),mat(0x41484d),lampSpots,(o,p)=>{o.position.set(p[0],2.4,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
instanced(new THREE.SphereGeometry(.3,8,6),new THREE.MeshBasicMaterial({color:0xffe6a3}),lampSpots,(o,p)=>{o.position.set(p[0],4.7,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
instanced(new THREE.CylinderGeometry(.13,.2,4.6,6),mat(0x8a6a44),palmSpots,(o,p)=>{o.position.set(p[0],2.5,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
instanced(new THREE.ConeGeometry(2.4,1.1,7),mat(0x2f9a4a),palmSpots,(o,p)=>{o.position.set(p[0],5,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
instanced(new THREE.CylinderGeometry(.05,.05,2.4,5),whiteMat,umbSpots,(o,p)=>{o.position.set(p[0],1.4,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});
[0xe74c3c,0x3498db,0xf1c40f].forEach((col,ci)=>{instanced(new THREE.ConeGeometry(1.4,.55,8),mat(col),umbSpots.filter(p=>p[2]===ci),(o,p)=>{o.position.set(p[0],2.7,p[1]);o.scale.set(1,1,1);o.rotation.set(0,0,0);});});
// Hitboxes voor decoratieve objecten zodat de auto niet dwars door bomen, lampen, palmen en parasols rijdt.
for(const [x,z] of treeSpots)solidColliders.push({x,z,w:1.8,d:1.8,type:'tree',h:3.8});
for(const [x,z] of lampSpots)solidColliders.push({x,z,w:.7,d:.7,type:'lamp',h:5});
for(const [x,z] of palmSpots)solidColliders.push({x,z,w:1.4,d:1.4,type:'palm',h:5.6});
for(const [x,z] of umbSpots)solidColliders.push({x,z,w:2.8,d:2.8,type:'umbrella',h:3});

// Dedicated one-direction ramps with long, clear approaches. No opposed pairs.
const ramps=[],secretPlatforms=[];
const mountainLots=[{x:-180,z:-300,h:9},{x:-140,z:-300,h:12},{x:100,z:300,h:9},{x:140,z:300,h:12}];
const regionHills=new Map();
function regionHillHeight(m,x,z){if(!m)return 0;const a=Math.abs(x-m.x)/15,b=Math.abs(z-m.z)/15;return a<1&&b<1?m.h*Math.cos(a*Math.PI/2)**2*Math.cos(b*Math.PI/2)**2:0;}
// Continuous American hillside terrain: C1 transitions at the old boundary and river valleys.
function usaSmooth(a,b,v){const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);}
function usaHeight(x,z){return FredMegaWorld.height(x,z);}
function terrainHeight(x,z){let h=Math.max(usaHeight(x,z),regionHillHeight(regionHills.get(Math.floor(x/40)+","+Math.floor(z/40)),x,z));if(Math.abs(z)<285.5)return h;for(const m of mountainLots){const a=Math.abs(x-m.x)/14.5,b=Math.abs(z-m.z)/14.5;if(a<1&&b<1)h=Math.max(h,m.h*Math.cos(a*Math.PI/2)**2*Math.cos(b*Math.PI/2)**2);}return h;}
for(const m of mountainLots){const g=new THREE.PlaneGeometry(29,29,24,24);g.rotateX(-Math.PI/2);const p=g.attributes.position,colors=[];for(let i=0;i<p.count;i++){const y=terrainHeight(m.x+p.getX(i),m.z+p.getZ(i));p.setY(i,y);const c=new THREE.Color(y>m.h*.65?0x8c8a78:0x547b43);colors.push(c.r,c.g,c.b);}g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.computeVertexNormals();const mesh=new THREE.Mesh(g,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}));mesh.position.set(m.x,.01,m.z);scene.add(mesh);}
// Lightweight scenic mountain silhouettes beyond the playable city boundary.
const mountainBackdrop=new THREE.Group();scene.add(mountainBackdrop);const mountainMat=new THREE.MeshStandardMaterial({color:0x758578,roughness:1,flatShading:true});
for(const side of [-1,1])for(let i=0;i<9;i++){const h=24+(i*19%29),peak=new THREE.Mesh(new THREE.ConeGeometry(32+(i*11%22),h,7),mountainMat);peak.position.set(-330+i*82,h/2-2,side*(WORLD_LEN/2+45));peak.rotation.y=i*.83;mountainBackdrop.add(peak);}

function makeRamp(x,z,rot=0,length=20,height=3.6,width=8,base=0){
 const group=new THREE.Group();group.position.set(x,base,z);group.rotation.y=rot;scene.add(group);
 const l=length/2,w=width/2,shape=new THREE.BufferGeometry();
 const v=[-w,0,-l,w,0,-l,-w,0,l,w,0,l,-w,height,l,w,height,l];
 const idx=[0,2,1,1,2,3,0,1,5,0,5,4,2,4,5,2,5,3,0,4,2,1,3,5];
 shape.setAttribute('position',new THREE.Float32BufferAttribute(v,3));shape.setIndex(idx);shape.computeVertexNormals();
 const mesh=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({color:0xc98936,roughness:.82,side:THREE.DoubleSide}));mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 for(const sx of [-w+.35,0,w-.35]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(.14,.035,Math.hypot(length,height)-.4),mat(0xf9df9c));stripe.position.set(sx,height/2+.025,0);stripe.rotation.x=-Math.atan2(height,length);group.add(stripe);}
 const ramp={x,z,rot,group,length,height:base+height,rise:height,base,width};ramps.push(ramp);return ramp;
}
function secretJump(x,z,rot,length,height,landingHeight,name,lateral=0,deckWidth=9.2){
 const rp=makeRamp(x,z,rot,length,height,8.8),gap=3,deckLength=23;
 const along=length/2+gap+deckLength/2,px=x+Math.sin(rot)*along+Math.cos(rot)*lateral,pz=z+Math.cos(rot)*along-Math.sin(rot)*lateral;
 const horizontal=Math.abs(Math.sin(rot))>.5,w=horizontal?deckLength:deckWidth,d=horizontal?deckWidth:deckLength;
 // A real, lower landing deck: accessible by a controlled jump; drive off the far side to return.
 box(w,landingHeight,d,mat(0x536474),px,landingHeight/2,pz);
 buildingColliders.push({x:px,z:pz,w,d,h:landingHeight,bottom:0});
 const markerAlong=length/2+gap+7;
 secretPlatforms.push({x:x+Math.sin(rot)*markerAlong+Math.cos(rot)*lateral,z:z+Math.cos(rot)*markerAlong-Math.sin(rot)*lateral,y:landingHeight+1.15,name,ramp:rp,landingHeight,gap,deckLength,lateral,deckWidth});
 // Low profile painted landing strip and distinct approach color.
 plane(w-.35,d-.35,mat(0x7d8e94),px,landingHeight+.015,pz);
}
makeRamp(0,-280,0,20,3.2);makeRamp(160,280,Math.PI,22,3.6);makeRamp(-280,0,Math.PI/2,20,3.6);makeRamp(280,0,-Math.PI/2,22,4.0);
secretJump(240,-280,0,20,4.0,2.9,'Noordelijke kluis');
secretJump(-240,280,Math.PI,22,4.7,3.5,'Zuidelijke toren');
secretJump(280,240,-Math.PI/2,22,5.1,4.0,'Oostelijk platform');
secretJump(-280,-240,Math.PI/2,24,5.6,4.4,'Westelijk platform');
// The two expert decks are laterally displaced and require a controlled mid-air turn.
secretJump(280,-160,-Math.PI/2,23,5.8,3.8,'Verborgen luchtkluis',4.6,6.6);
secretJump(-280,160,Math.PI/2,24,6.0,4.0,'De laatste sprong',-4.6,6.6);
// Northern expressway: wide approach, elevated highway, roof jump and descent.
makeRamp(-55,-320,Math.PI/2,34,5,10);
function expressDeck(x,z,w,d,top,bottom,color){const capture=captureCityBoxes;captureCityBoxes=false;box(w,top-bottom,d,mat(color),x,(top+bottom)/2,z);captureCityBoxes=capture;buildingColliders.push({x,z,w,d,h:top,bottom,driveDeck:true});plane(w-.2,.16,whiteMat,x,top+.018,z-3.6);plane(w-.2,.16,whiteMat,x,top+.018,z+3.6);for(let a=x-w/2+4;a<x+w/2-2;a+=8)plane(3,.13,yellowMat,a,top+.02,z);}
expressDeck(16,-320,108,10,5,4.4,0x414951);
makeRamp(55,-320,Math.PI/2,30,3.5,9,5);
expressDeck(93,-320,34,10,6.5,0,0x58636b);
makeRamp(127,-320,-Math.PI/2,34,6.5,10);
// Physical drive-through tuning bays on previously empty outer plots. No RNG changes.
for(const site of FredCarGarage.sites){
 const {x,z}=site;
 const wall=mat(0x394857),trim=mat(0x27aab5),floor=mat(0x48515b);
 plane(19,31,floor,x,.07,z);
 for(const sign of [-1,1])box(1,5.5,18,wall,x+sign*8.5,2.75,z);
 // The upper roof is translucent so the chase camera can still see the car.
 box(18,.45,18,new THREE.MeshStandardMaterial({color:0x8294a0,transparent:true,opacity:.32,depthWrite:false}),x,5.75,z);extraCitySolids.push({x,z,w:18,d:18,h:5.975,bottom:5.525});
 for(const sign of [-1,1]){
  box(18,.65,.6,trim,x,5.15,z+sign*8.7);
  plane(13,.25,yellowMat,x,.09,z+sign*7.5);
  for(const side of [-1,1])plane(.2,14,yellowMat,x+side*5.4,.09,z);
 }
 const signTex=canvasTex(512,96,g=>{g.fillStyle='#132533';g.fillRect(0,0,512,96);g.fillStyle='#8ce5e8';g.font='bold 44px Arial';g.textAlign='center';g.fillText('FRED CUSTOMS',256,62);});
 const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:signTex}));sign.position.set(x,6.65,z);sign.scale.set(12,2.25,1);scene.add(sign);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(3,.09,8,36),new THREE.MeshBasicMaterial({color:0x65e9e2}));ring.rotation.x=-Math.PI/2;ring.position.set(x,.12,z);scene.add(ring);
}
// Expansion: keep the original city intact, add a deterministic outer world in spatial instance batches.
const outerRoads=[],outerLots=[],outerBuildings=[[],[],[],[]],outerTrees=[],outerFields=[],outerSolids=[];
const REGION_GRID=27,regionLots=[],regionParts=[],regionPlanes=[],regionTreeSpots=[],regionSigns=[];
function regionName(x,z){if(FredMegaWorld.inShowcase(x,z))return FredMegaWorld.district(x,z);if(Math.max(Math.abs(x),Math.abs(z))>1700)return usaDistrict(x,z);if(Math.abs(x)<1080&&Math.abs(z)<1080)return '';if(z< -1080)return x< -450?'Noordwestelijke heuvels':x>450?'Noordelijke zakenwijk':'Parkstad Noord';if(z>1080)return x>650?'Landbouwgebied Oost':x< -650?'Zuidwestelijke bossen':'Polderdorpen';if(x>1080)return z< -100?'Bedrijvenpark Oost':'Logistiek district';return z<0?'Westelijke woonwijken':'Westelijk natuurgebied';}
function regionDensity(x,z){if(FredMegaWorld.inShowcase(x,z))return /Hills|Ridge/.test(FredMegaWorld.district(x,z))?.42:.82;if(Math.max(Math.abs(x),Math.abs(z))>1700){const d=usaDistrict(x,z);return /Hills|Canyon|Desert/.test(d)?.18:/Industrial/.test(d)?.48:.78;}const n=regionName(x,z);return /bos|natuur|Landbouw|Polder|heuvel/.test(n)?.24:/Logistiek|Bedrijven/.test(n)?.60:/woonwijken|Parkstad/.test(n)?.78:1;}
function regionLot(i,j,x,z){
 const r=outerHash(i,j,301),n=regionName(x,z),forest=n.includes('bossen')||n.includes('natuur')||n.includes('heuvels'),farm=n.includes('Landbouw')||n.includes('Polder'),industry=n.includes('Logistiek')||n.includes('Bedrijven'),office=n.includes('zakenwijk');
 const solid=(bx,bz,w,d,h,bottom=0,type)=>{const b={x:bx,z:bz,w,d,h,bottom};if(type)b.type=type;outerSolids.push(b);if(type!=='tree')buildingColliders.push(b);};
 const part=(kind,bx,bz,w,d,h,y=0,collide=false)=>{regionParts.push([bx,bz,w,d,h,y,kind]);if(collide)solid(bx,bz,w,d,y+h,y,kind);};
 const flat=(kind,bx,bz,w,d)=>regionPlanes.push([bx,bz,w,d,kind]);
 const tree=(bx,bz,size,kind)=>{const y=regionHillHeight(regionHills.get(i+','+j),bx,bz);regionTreeSpots.push([bx,bz,size,kind,y]);solid(bx,bz,.46*size,.46*size,y+4.7*size,y,'tree');};
 const building=(bx,bz,w,d,h,k)=>{outerBuildings[k].push([bx,bz,w,d,h,['#ffffff','#efddd1','#dce5df','#e2d5be','#c6ccd1'][Math.floor(outerHash(i,j,375+Math.round(bx))*5)]]);solid(bx,bz,w,d,h);};
 if(forest||farm&&r<.82){
   regionLots.push([x,z,forest?'forest':'farm']);
   if(forest){if(r<.24)regionHills.set(i+','+j,{x,z,h:2.5+outerHash(i,j,309)*5.5});else{flat('meadow',x,z,30,30);flat('path',x,z,2.4,29);}for(let t=0;t<6;t++){const bx=x+(t%2?1:-1)*(4+outerHash(i,j,310+t)*8),bz=z-11+Math.floor(t/2)*10+(outerHash(i,j,320+t)-.5)*3;tree(bx,bz,.75+outerHash(i,j,330+t)*.65,t%3?'pine':'broad');}}
   else{flat(r<.42?'crop':'soil',x,z,28,28);if(r>.72){building(x-8,z-7,10,8,4,0);flat('drive',x-8,z+5,4,13);}else if(r<.14){for(let t=0;t<4;t++)tree(x-9+t*6,z+9,.7,'broad');}}
   return;
 }
 if(!industry&&!office&&r<.18){
  regionLots.push([x,z,'park']);flat('meadow',x,z,30,30);flat('path',x,z,2.3,30);flat('path',x,z,30,2.3);
  if(r<.065){flat('court',x-6,z-6,13,16);for(const gz of [z-12,z]){for(const a of [-1,1])part('goal',x-6+a*2.35,gz,.12,.12,1.8,0,true);part('goal',x-6,gz,4.8,.12,.12,1.68,true);}}
  else{flat('play',x-6,z-6,11,11);for(const a of [-1,1])for(const b of [-1,1])part('playset',x-6+a*1.1,z-6+b*1.05,.14,.14,2.4,0,true);part('playset',x-6,z-6,2.4,2.3,.16,.9,true);part('playset',x-6,z-6,2.8,2.7,.18,2.38,true);}
  for(const a of [-1,1]){tree(x+a*11,z+10,.85+outerHash(i,j,341)*.3,'broad');part('bench',x+a*6,z+3,2,.65,.48,0,true);}return;
 }
 if(industry){
  regionLots.push([x,z,'industry']);flat('yard',x,z,30,30);building(x,z-5,24,16,5.5+outerHash(i,j,342)*4.5,1);
  flat('parking',x,z+10,25,7);for(let t=0;t<2;t++)part('container',x-9+t*7,z+5,5.8,2.4,2.6,0,true);
  return;
 }
 if(office){regionLots.push([x,z,'office']);flat('paving',x,z,30,30);building(x,z-3,20,19,14+outerHash(i,j,343)*26,3);flat('parking',x,z+11,24,6);part('hvac',x,z-3,4,3,1.2,14+outerHash(i,j,343)*26,true);tree(x-12,z+11,.75,'broad');tree(x+12,z+11,.75,'broad');return;}
 regionLots.push([x,z,'homes']);flat('meadow',x,z,30,30);
 for(const a of [-1,1]){const bx=x+a*7.2,bz=z-4+(outerHash(i,j,350+a)-.5)*2,h=4.0+outerHash(i,j,360+a)*2.6;building(bx,bz,10.4,11,h,0);flat('drive',bx,z+8,4.5,13);part('hedge',bx-3.55,z+12,2.4,.65,.75,0,true);part('hedge',bx+3.55,z+12,2.4,.65,.75,0,true);part('chimney',bx+2,bz-1,.75,.75,.9,h+1.4,true);}
 if(r>.5)tree(x,z+3,.65,'broad');
}
function outerHash(a,b,k=0){let h=Math.imul(a+719,374761393)^Math.imul(b+911,668265263)^Math.imul(k+1,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
const usaRoads=[];
for(let i=-WORLD_GRID;i<=WORLD_GRID;i++)for(let j=-WORLD_GRID;j<=WORLD_GRID;j++)if((Math.abs(i)>GRID||Math.abs(j)>GRID)&&!FredMegaWorld.showcaseNode(i,j)){(Math.abs(i)>42||Math.abs(j)>42?usaRoads:outerRoads).push([i*40,j*40]);}
for(let i=-42;i<42;i++)for(let j=-42;j<42;j++){
 if(i>=-GRID&&i<GRID&&j>=-GRID&&j<GRID||FredMegaWorld.showcaseLot(i,j))continue;
 const x=i*40+20,z=j*40+20;if(z+15>R1.z0&&z-15<R1.z1||x+15>R2.x0&&x-15<R2.x1)continue;
 if(i< -REGION_GRID||i>=REGION_GRID||j< -REGION_GRID||j>=REGION_GRID){regionLot(i,j,x,z);continue;}
 const type=z>440?2:x>440?1:x< -440?3:0,r=outerHash(i,j);
 if(type===2||type===3&&r<.6||r<.13){outerFields.push([x,z]);for(let t=0;t<(type===3?5:3);t++){const px=x+(outerHash(i,j,t*2+1)-.5)*24,pz=z+(outerHash(i,j,t*2+2)-.5)*24;outerTrees.push([px,pz]);outerSolids.push({x:px,z:pz,w:.65,d:.65,h:4.5,bottom:0,type:'tree'});}continue;}
 outerLots.push([x,z]);const count=type===1?1:2;
 for(let t=0;t<count;t++){const bx=x+(count===2?(t?7:-7):0),bz=z+(outerHash(i,j,t+5)-.5)*7,w=count===2?10+outerHash(i,j,t+8)*2:20,d=12+outerHash(i,j,t+11)*9,h=type===1?5+outerHash(i,j,t+15)*8:4+outerHash(i,j,t+15)*(z< -440?22:7);const b={x:bx,z:bz,w,d,h,bottom:0};outerBuildings[type].push([bx,bz,w,d,h]);outerSolids.push(b);buildingColliders.push(b);}
}
function outerInstance(geo,m,list,fn){instanced(geo,m,list,fn,160);}
const extRoadZ=texZ.clone(),extRoadX=texX.clone();extRoadZ.repeat.set(1,5);extRoadX.repeat.set(5,1);extRoadZ.needsUpdate=extRoadX.needsUpdate=true;
const extRoadMatZ=new THREE.MeshStandardMaterial({map:extRoadZ,roughness:.9}),extRoadMatX=new THREE.MeshStandardMaterial({map:extRoadX,roughness:.9});
function outerPlane(o,p,y){o.position.set(p[0],y,p[1]);o.rotation.set(-Math.PI/2,0,0);o.scale.set(1,1,1);}
outerInstance(new THREE.PlaneGeometry(ROAD,40),extRoadMatZ,outerRoads,(o,p)=>outerPlane(o,p,.03));
outerInstance(new THREE.PlaneGeometry(40,ROAD),extRoadMatX,outerRoads,(o,p)=>outerPlane(o,p,.031));
const ruralRoads=outerRoads.filter(p=>Math.max(Math.abs(p[0]),Math.abs(p[1]))>1080&&/bos|natuur|Landbouw|Polder|heuvel/.test(regionName(p[0],p[1]))),ruralRoadSet=new Set(ruralRoads.map(p=>p.join(',')));
outerInstance(interGeo,roadMatI,outerRoads.filter(p=>!ruralRoadSet.has(p.join(','))),(o,p)=>outerPlane(o,p,.05));
const ruralIntersection=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#484a49';g.fillRect(0,0,w,h);cityGrain(g,w,h,18);});outerInstance(interGeo,new THREE.MeshStandardMaterial({map:ruralIntersection,roughness:.95}),ruralRoads,(o,p)=>outerPlane(o,p,.05));
outerInstance(new THREE.PlaneGeometry(31,31),sideMat,outerLots,(o,p)=>outerPlane(o,p,.055));
outerInstance(new THREE.PlaneGeometry(30,30),parkMat,outerFields,(o,p)=>outerPlane(o,p,.012));
const outerFacade=[facadeMat('#c5b7a4','house'),facadeMat('#929fa8','ind'),facadeMat('#aab7a5','house'),facadeMat('#9aaabb','glass')];
outerBuildings.forEach((list,k)=>{const buckets=new Map();for(const p of list){const levels=Math.max(1,Math.min(4,Math.round(p[4]/6))),wide=k===1?3:2,deep=3,key=[levels,wide,deep].join(',');if(!buckets.has(key))buckets.set(key,{levels,wide,deep,list:[]});buckets.get(key).list.push(p);}for(const {levels,wide,deep,list} of buckets.values()){const geo=new THREE.BoxGeometry(1,1,1),uv=geo.attributes.uv;for(let f=0;f<6;f++){if(f===2||f===3)continue;for(let v=0;v<4;v++){const j=f*4+v;uv.setXY(j,uv.getX(j)*(f<2?deep:wide),uv.getY(j)*levels);}}outerInstance(geo,outerFacade[k],list,(o,p)=>{o.position.set(p[0],p[4]/2,p[1]);o.rotation.set(0,0,0);o.scale.set(p[2],p[4],p[3]);});}});
outerInstance(new THREE.CylinderGeometry(.18,.24,2.4,6),mat(0x76513a),outerTrees,(o,p)=>{o.position.set(p[0],1.2,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.SphereGeometry(1.6,8,6),mat(0x447c45),outerTrees,(o,p)=>{o.position.set(p[0],3.1,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1.2,1);});
outerInstance(new THREE.BoxGeometry(1,1,1),mat(0x5c6366),outerBuildings.flat(),(o,p)=>{o.position.set(p[0],p[4]+.08,p[1]);o.rotation.set(0,0,0);o.scale.set(p[2]+.12,.16,p[3]+.12);});
for(const b of outerSolids)if(b.type==='tree')extraCitySolids.push(b);

// Real-world streetscape: deterministic materials and details, independent of gameplay RNG.
let detailSeed=192845;function detailRandom(){detailSeed=(Math.imul(detailSeed,1664525)+1013904223)>>>0;return detailSeed/4294967296;}
function detailGrain(g,w,h,amount){const img=g.getImageData(0,0,w,h),a=img.data;for(let i=0;i<a.length;i+=4){const d=(detailRandom()-.5)*amount;for(let j=0;j<3;j++)a[i+j]=Math.max(0,Math.min(255,a[i+j]+d));}g.putImageData(img,0,0);}
function realisticAsphalt(g,w,h,axis){g.fillStyle='#484a49';g.fillRect(0,0,w,h);detailGrain(g,w,h,31);g.save();g.scale(w/256,h/256);for(let n=0;n<280;n++){g.fillStyle=n%3?'#292d2d30':'#9a9a9050';g.fillRect(detailRandom()*256,detailRandom()*256,1+detailRandom()*1.7,1+detailRandom()*1.7);}if(axis==='x'){g.translate(256,0);g.rotate(Math.PI/2);}if(axis!=='i'){for(const x of [70,111,145,186]){const gr=g.createLinearGradient(x-12,0,x+12,0);gr.addColorStop(0,'#262a2900');gr.addColorStop(.5,'#262a292e');gr.addColorStop(1,'#262a2900');g.fillStyle=gr;g.fillRect(x-12,0,24,256);}g.fillStyle='#deddd2';g.fillRect(7,0,2.7,256);g.fillRect(246,0,2.7,256);g.fillStyle='#e7b945';g.fillRect(124,0,2.4,256);g.fillRect(130,0,2.4,256);g.strokeStyle='#25292880';g.lineWidth=.9;g.beginPath();g.moveTo(20,0);g.lineTo(24,68);g.lineTo(16,123);g.lineTo(22,256);g.stroke();}else{g.fillStyle='#e2e0d5';for(let i=0;i<7;i++){const pos=55+i*21;g.fillRect(pos,12,11,24);g.fillRect(pos,220,11,24);g.fillRect(12,pos,24,11);g.fillRect(220,pos,24,11);}g.fillStyle='#303333';g.beginPath();g.arc(182,89,10,0,Math.PI*2);g.fill();g.strokeStyle='#777a73';g.stroke();}g.restore();}
function redrawTexture(t,draw){const c=t.image,g=c.getContext('2d');g.setTransform(1,0,0,1,0,0);draw(g,c.width,c.height);t.needsUpdate=true;}
redrawTexture(texZ,(g,w,h)=>realisticAsphalt(g,w,h,'z'));redrawTexture(texX,(g,w,h)=>realisticAsphalt(g,w,h,'x'));redrawTexture(texI,(g,w,h)=>realisticAsphalt(g,w,h,'i'));extRoadZ.needsUpdate=extRoadX.needsUpdate=true;
redrawTexture(sideTex,(g,w,h)=>{g.fillStyle='#aaa9a1';g.fillRect(0,0,w,h);detailGrain(g,w,h,22);g.strokeStyle='#777970';g.lineWidth=1;for(let j=0;j<=4;j++){g.beginPath();g.moveTo(0,j*h/4);g.lineTo(w,j*h/4);g.stroke();for(let i=0;i<=4;i++){const x=i*w/4+(j%2?w/8:0);g.beginPath();g.moveTo(x,j*h/4);g.lineTo(x,(j+1)*h/4);g.stroke();}}});
redrawTexture(cityGroundTex,(g,w,h)=>{g.fillStyle='#68784b';g.fillRect(0,0,w,h);detailGrain(g,w,h,55);for(let i=0;i<2400;i++){g.fillStyle=['#354b2b55','#8e996055','#aeab7550'][i%3];g.fillRect(detailRandom()*w,detailRandom()*h,1,1+detailRandom()*3);}});
function realFacade(color,style){const t=canvasTex(cityLowGraphics?128:256,cityLowGraphics?128:256,(g,w,h)=>{g.fillStyle=color;g.fillRect(0,0,w,h);detailGrain(g,w,h,20);g.scale(w/256,h/256);if(style==='siding'){for(let y=0;y<256;y+=16){g.fillStyle='#55504833';g.fillRect(0,y,256,1.6);g.fillStyle='#ffffff33';g.fillRect(0,y+1.6,256,1.5);}}if(style==='brick'){for(let y=0;y<256;y+=12){g.strokeStyle='#544d433e';g.lineWidth=1;g.beginPath();g.moveTo(0,y);g.lineTo(256,y);g.stroke();for(let x=(y%24?0:16);x<256;x+=32){g.beginPath();g.moveTo(x,y);g.lineTo(x,y+12);g.stroke();}}}if(style==='metal'){for(let x=0;x<256;x+=12){g.fillStyle='#333b402f';g.fillRect(x,0,3,256);g.fillStyle='#ffffff22';g.fillRect(x+3,0,2,256);}}for(let col=0;col<2;col++)for(let row=0;row<2;row++){const x=col*128+21,y=row*128+16,ww=style==='office'?88:70,hh=style==='office'?85:77;g.fillStyle='#252b2a';g.fillRect(x-4,y-4,ww+8,hh+8);const gr=g.createLinearGradient(x,y,x+ww,y+hh);gr.addColorStop(0,'#8da6b1');gr.addColorStop(.48,'#556b72');gr.addColorStop(1,'#293b43');g.fillStyle=gr;g.fillRect(x,y,ww,hh);g.fillStyle='#d5d4c6';g.fillRect(x+ww*.5-1,y,2,hh);g.fillRect(x,y+hh*.53,ww,2);g.fillStyle='#dce6e51f';g.beginPath();g.moveTo(x,y);g.lineTo(x+ww*.8,y);g.lineTo(x,y+hh*.72);g.fill();g.fillStyle='#777970';g.fillRect(x-5,y+hh+4,ww+10,5);if(style==='office'){g.fillStyle='#515c60';g.fillRect(0,row*128+109,256,7);}}});return new THREE.MeshStandardMaterial({map:t,roughness:style==='office'?.48:.86,metalness:style==='office'?.12:0});}
const detailWindowMaps=[false,true].map(office=>canvasTex(128,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);g.scale(w/256,h/256);const ww=office?88:70,hh=office?85:77;for(const [col,row] of [[0,0],[1,1]]){const x=col*128+21,y=row*128+16;g.fillStyle=office?'#d7e3ed':'#e5bf83';g.fillRect(x+2,y+2,ww-4,hh-4);g.fillStyle='#14110f';g.fillRect(x+ww*.5-1,y,2,hh);g.fillRect(x,y+hh*.53,ww,2);}}));
// Replace the original simple facades without changing their positions or hitboxes.
for(const [key,m] of Object.entries(facadeCache)){const color=key.match(/^#[0-9a-f]{6}/i)?.[0]||'#aaa69c',style=key.includes('glass')?'office':key.endsWith('ind')?'metal':key.endsWith('house')?'siding':'brick';const improved=realFacade(color,style);if(m.map)m.map.dispose();m.map=improved.map;m.roughness=improved.roughness;m.metalness=improved.metalness;m.emissive.setHex(0xffe6c1);m.emissiveMap=detailWindowMaps[style==='office'?1:0];m.emissiveIntensity=0;m.needsUpdate=true;improved.dispose();}
// Detailed rooftop textures, brick and warehouse variants across the outer districts.
const detailRoofTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#77716a';g.fillRect(0,0,w,h);detailGrain(g,w,h,24);for(let y=0;y<h;y+=12){g.fillStyle='#38373570';g.fillRect(0,y,w,1.5);for(let x=(y%24?0:12);x<w;x+=24)g.fillRect(x,y,1,12);}});const realRoofMat=new THREE.MeshStandardMaterial({map:detailRoofTex,roughness:.92});
function gableGeo(){const sh=new THREE.Shape();sh.moveTo(-.5,0);sh.lineTo(.5,0);sh.lineTo(0,1);sh.closePath();const g=new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false});g.translate(0,0,-.5);return g;}
const roofHouses=outerBuildings[0].concat(outerBuildings[3]).filter(p=>p[4]<10);outerInstance(gableGeo(),realRoofMat,roofHouses,(o,p)=>{o.position.set(p[0],p[4]+.16,p[1]);o.rotation.set(0,0,0);o.scale.set(p[2],Math.min(2.4,p[2]*.23),p[3]);});
const detailSoil=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#77764b';g.fillRect(0,0,w,h);detailGrain(g,w,h,27);for(let x=0;x<w;x+=16){g.fillStyle='#504c33';g.fillRect(x,0,5,h);g.fillStyle='#859452';g.fillRect(x+5,0,6,h);}});detailSoil.repeat.set(3,3);const cropMat=new THREE.MeshStandardMaterial({map:detailSoil,roughness:1});
const fieldPlots=outerFields.filter(p=>p[1]>440&&outerHash(Math.floor(p[0]/40),Math.floor(p[1]/40),99)>.48);outerInstance(new THREE.PlaneGeometry(28,28),cropMat,fieldPlots,(o,p)=>outerPlane(o,p,.019));
const detailYards=[],detailDriveways=[],detailParking=[],detailManholes=[],detailDrains=[],detailLamps=[];
for(const [x,z] of outerLots){const ix=Math.floor(x/40),iz=Math.floor(z/40),hash=outerHash(ix,iz,41);if(x<440&&z<440){detailYards.push([x,z]);detailDriveways.push([x,z+12.1]);}else if(x>440){detailParking.push([x,z+12.6]);}if(hash>.72)detailLamps.push([x-13.2,z-13.2]);}
for(const [x,z] of outerRoads){if(Math.max(Math.abs(x),Math.abs(z))>1080&&outerHash(x/40,z/40,99)<.6)continue;if(Math.abs(z-61.5)<16||Math.abs(x+98.5)<16)continue;const hash=outerHash(x/40,z/40,21);if(hash>.63)detailManholes.push([x+2.6,z+8.5]);if(hash>.42)detailDrains.push([x+4.05,z+12]);}
for(const [x,z,k] of regionLots){if(['homes','office','industry','park'].includes(k)&&outerHash(Math.floor(x/40),Math.floor(z/40),391)>.65)detailLamps.push([x-13.2,z-13.2]);}
const lawnMat=new THREE.MeshStandardMaterial({map:cityGroundTex.clone(),roughness:1});lawnMat.map.repeat.set(3,3);lawnMat.map.needsUpdate=true;
outerInstance(new THREE.PlaneGeometry(27,27),lawnMat,detailYards,(o,p)=>outerPlane(o,p,.058));
outerInstance(new THREE.PlaneGeometry(5,6),sideMat,detailDriveways,(o,p)=>outerPlane(o,p,.061));
const parkingTex=canvasTex(128,64,(g,w,h)=>{g.fillStyle='#575b58';g.fillRect(0,0,w,h);detailGrain(g,w,h,22);g.fillStyle='#e0dfd1';for(let x=0;x<w;x+=w/5)g.fillRect(x,0,1.5,h);g.fillRect(0,0,w,1.5);});const parkingMat=new THREE.MeshStandardMaterial({map:parkingTex,roughness:.94});outerInstance(new THREE.PlaneGeometry(23,5),parkingMat,detailParking,(o,p)=>outerPlane(o,p,.062));
const manholeTex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#3d4140';g.fillRect(0,0,w,h);g.strokeStyle='#777b74';g.lineWidth=2;for(let r=9;r<32;r+=7){g.beginPath();g.arc(32,32,r,0,Math.PI*2);g.stroke();}for(let i=0;i<8;i++){const a=i*Math.PI/4;g.beginPath();g.moveTo(32,32);g.lineTo(32+31*Math.cos(a),32+31*Math.sin(a));g.stroke();}});const mhMat=new THREE.MeshStandardMaterial({map:manholeTex,roughness:.74});outerInstance(new THREE.CircleGeometry(.38,16),mhMat,detailManholes,(o,p)=>outerPlane(o,p,.065));
const drainTex=canvasTex(64,64,(g,w,h)=>{g.fillStyle='#737671';g.fillRect(0,0,w,h);g.fillStyle='#252928';for(let i=0;i<7;i++)g.fillRect(6+i*8,6,4,52);});outerInstance(new THREE.PlaneGeometry(.42,.65),new THREE.MeshStandardMaterial({map:drainTex}),detailDrains,(o,p)=>outerPlane(o,p,.061));
// Add realistic road-facing details, no invisible barriers on roads.
const lampMetal=mat(0x555b59),lampGlass=new THREE.MeshStandardMaterial({color:0xe9e3ce,emissive:0xffe6ad,emissiveIntensity:.05});
outerInstance(new THREE.CylinderGeometry(.065,.11,4.7,6),lampMetal,detailLamps,(o,p)=>{o.position.set(p[0],2.35,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.BoxGeometry(1.05,.10,.27),lampMetal,detailLamps,(o,p)=>{o.position.set(p[0]-.44,4.65,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.BoxGeometry(.37,.08,.23),lampGlass,detailLamps,(o,p)=>{o.position.set(p[0]-.79,4.57,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
// The poles are on the lot side of the pavement; client/server both receive their small collision boxes.
for(const [x,z] of detailLamps)extraCitySolids.push({x,z,w:.26,d:.26,h:4.7,bottom:0,type:'lamp'});
// Soft pools of street lighting are decals rather than dozens of expensive dynamic lights.
const poolTex=canvasTex(64,64,(g,w,h)=>{const gr=g.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);gr.addColorStop(0,'rgba(255,215,155,.34)');gr.addColorStop(.4,'rgba(255,215,155,.15)');gr.addColorStop(1,'rgba(255,215,155,0)');g.fillStyle=gr;g.fillRect(0,0,w,h);});const poolMat=new THREE.MeshBasicMaterial({map:poolTex,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});outerInstance(new THREE.PlaneGeometry(8,8),poolMat,[...lampSpots,...detailLamps],(o,p)=>outerPlane(o,p,.24));
// Larger tree crowns with irregular lobes and restrained regional colors.
const detailCrowns=outerTrees.filter((p,i)=>i%(cityLowGraphics?5:2)===0).flatMap((p,i)=>[[p[0]-.65,p[1]+.3,3.55,1.13],[p[0]+.65,p[1]-.25,3.8,.9],[p[0],p[1],4.15,.84]]);outerInstance(new THREE.IcosahedronGeometry(1,1),mat(0x526e40),detailCrowns,(o,p)=>{o.position.set(p[0],p[2],p[1]);o.rotation.set(0,(p[0]+p[1])*.6,0);o.scale.set(p[3],p[3]*.95,p[3]);});
const detailRoadMaterials=[roadMatZ,roadMatX,roadMatI,extRoadMatZ,extRoadMatX];
let detailWet=0;function realisticWeather(dt,daylight){const wet=carWeather==='rain'||carWeather==='storm';detailWet+=((wet?1:0)-detailWet)*(1-Math.exp(-dt*.5));for(const m of detailRoadMaterials){m.roughness=.92-.49*detailWet;m.color.setRGB(1-.24*detailWet,1-.24*detailWet,1-.24*detailWet);}for(const m of Object.values(facadeCache))m.emissiveIntensity=Math.max(0,.63-daylight)*.95;lampGlass.emissiveIntensity=.08+(1-daylight)*1.8;poolMat.opacity=Math.max(0,(.58-daylight)*1.1);citySkyUniforms.clouds.value=cityDetailLevel?1:0;outerWaterZ.offset.x=(outerWaterZ.offset.x+dt*.009)%1;outerWaterX.offset.y=(outerWaterX.offset.y+dt*.009)%1;}

// Regional streetscape assets: shared procedural textures and instanced geometry.
const hillGeo=new THREE.PlaneGeometry(30,30,20,20);hillGeo.rotateX(-Math.PI/2);const hillPos=hillGeo.attributes.position;for(let i=0;i<hillPos.count;i++)hillPos.setY(i,regionHillHeight({x:0,z:0,h:1},hillPos.getX(i),hillPos.getZ(i)));hillGeo.computeVertexNormals();const regionHillMat=new THREE.MeshStandardMaterial({map:lawnMat.map,roughness:1});outerInstance(hillGeo,regionHillMat,[...regionHills.values()].map(m=>[m.x,m.z,m.h]),(o,p)=>{o.position.set(p[0],.005,p[1]);o.rotation.set(0,0,0);o.scale.set(1,p[2],1);});
for(const [x,z,k] of regionLots)if(['homes','office','industry','park'].includes(k)){for(const a of [-1,1]){regionPlanes.push([x,z+a*14.2,31,2.4,'sidewalk'],[x+a*14.2,z,2.4,26,'sidewalk']);}}
const regionMat={sidewalk:sideMat,meadow:lawnMat,path:new THREE.MeshStandardMaterial({color:0xb3a38b,roughness:1}),crop:cropMat,soil:new THREE.MeshStandardMaterial({color:0xa49971,map:detailSoil,roughness:1}),drive:sideMat,yard:parkingMat,parking:parkingMat,paving:sideMat,play:mat(0xb78a60),court:null};
const sportTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#567e53';g.fillRect(0,0,w,h);g.strokeStyle='#e6e5d6';g.lineWidth=2;g.strokeRect(7,7,w-14,h-14);g.beginPath();g.moveTo(7,h/2);g.lineTo(w-7,h/2);g.stroke();g.beginPath();g.arc(w/2,h/2,15,0,Math.PI*2);g.stroke();g.strokeRect(w*.28,7,w*.44,18);g.strokeRect(w*.28,h-25,w*.44,18);});regionMat.court=new THREE.MeshStandardMaterial({map:sportTex,roughness:.92});
for(const kind of Object.keys(regionMat)){const list=regionPlanes.filter(p=>p[4]===kind);outerInstance(new THREE.PlaneGeometry(1,1),regionMat[kind],list,(o,p)=>{outerPlane(o,p,kind==='meadow'?.018:kind==='path'||kind==='drive'?.076:.065);o.scale.set(p[2],p[3],1);});}
const partMats={hedge:mat(0x45623a),chimney:mat(0x8c6250),container:mat(0x92674e),hvac:mat(0x8c9395),bench:mat(0x896343),goal:mat(0xd0d0c7),playset:mat(0xa67647)};
for(const kind of Object.keys(partMats)){const list=regionParts.filter(p=>p[6]===kind);outerInstance(new THREE.BoxGeometry(1,1,1),partMats[kind],list,(o,p)=>{o.position.set(p[0],p[5]+p[4]/2,p[1]);o.rotation.set(0,0,0);o.scale.set(p[2],p[4],p[3]);});}
outerInstance(new THREE.CylinderGeometry(.13,.21,2.7,7),mat(0x705543),regionTreeSpots,(o,p)=>{o.position.set(p[0],p[4]+p[2]*1.35,p[1]);o.rotation.set(0,0,0);o.scale.setScalar(p[2]);});
for(const [kind,col] of [['pine',0x375d3e],['broad',0x557c45]]){const list=regionTreeSpots.filter(p=>p[3]===kind);if(kind==='pine'){for(let level=0;level<2;level++)outerInstance(new THREE.ConeGeometry(1.7,3.8,9),mat(col),list,(o,p)=>{o.position.set(p[0],p[4]+(3.0+level*1.35)*p[2],p[1]);o.rotation.set(0,p[0]*.1,0);o.scale.setScalar(p[2]*(1-level*.23));});}else{outerInstance(new THREE.IcosahedronGeometry(1.6,1),mat(col),list,(o,p)=>{o.position.set(p[0],p[4]+3.25*p[2],p[1]);o.rotation.set(0,p[1]*.2,0);o.scale.set(p[2],p[2]*1.12,p[2]);});}}
// Roadside reflector posts outside residential blocks and district entrance signs.
const reflectorSpots=[];for(const [x,z] of outerRoads){if(Math.max(Math.abs(x),Math.abs(z))<1120||Math.abs(z-61.5)<25||Math.abs(x+98.5)<25)continue;const n=regionName(x,z);if(!/bos|natuur|Landbouw|Polder|heuvel/.test(n)||outerHash(x/40,z/40,372)<.48)continue;reflectorSpots.push([x+5.25,z+12],[x-5.25,z-12]);}
outerInstance(new THREE.BoxGeometry(.14,.83,.14),whiteMat,reflectorSpots,(o,p)=>{o.position.set(p[0],.415,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});outerInstance(new THREE.BoxGeometry(.15,.16,.15),mat(0x343b3c),reflectorSpots,(o,p)=>{o.position.set(p[0],.65,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
for(const [x,z] of reflectorSpots)extraCitySolids.push({x,z,w:.15,d:.15,h:.83,bottom:0,type:'reflector'});
const regionLandmarks=[[-1200,-40,'Westelijke woonwijken'],[40,-1200,'Parkstad Noord'],[1200,-240,'Bedrijvenpark Oost'],[40,1200,'Polderdorpen'],[-1200,1200,'Zuidwestelijke bossen'],[1200,1200,'Landbouwgebied Oost'],[1200,-1200,'Noordelijke zakenwijk']];
for(const [x,z,label] of regionLandmarks){const t=canvasTex(512,96,(g,w,h)=>{g.fillStyle='#28603f';g.fillRect(0,0,w,h);g.strokeStyle='#e9e9de';g.lineWidth=7;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#f6f7ed';g.font='bold 30px Arial';g.textAlign='center';g.fillText(label,w/2,58);});const m=new THREE.MeshStandardMaterial({map:t,roughness:.9});const bx=x+8.0,bz=z+6.6;box(.12,2.9,.12,lampMetal,bx,1.45,bz,false);box(5.3,.95,.11,m,bx,2.75,bz,false);extraCitySolids.push({x:bx,z:bz,w:.12,d:.12,h:2.9,bottom:0,type:"sign"},{x:bx,z:bz,w:5.3,d:.11,h:3.225,bottom:2.275,type:"sign"});}

// USA expansion: original city kept; new terrain, drivable roads and American neighborhoods.
function usaDistrict(x,z){if(Math.max(Math.abs(x),Math.abs(z))>3300)return FredMegaWorld.district(x,z);if(Math.max(Math.abs(x),Math.abs(z))>=2540){if(z<=-1700)return x<0?'Sierra Pine Hills':'Eagle Ridge Hills';if(x>=1700&&z>=440)return z>1850?'Redwood Canyon':'Mojave High Desert';if(x>=2540)return 'Route 66 Commerce';if(z>=2540)return x< -700?'Orange County Suburbs':x>900?'Sunset Ranch Suburbs':'Palm Springs Suburbs';return z< -400?'Pacific Heights Suburbs':'Santa Monica Suburbs';}if(z<= -1700)return x<0?'Pacific Hills':'Hollywood Hills';if(x>=1700&&z>=440)return z>1650?'Redwood Canyon':'High Desert';if(x>1700)return 'Eastside Industrial';if(z>1700)return x<0?'South Bay Suburbs':'Sunset Valley';return 'Westwood Suburbs';}
function usaOnRollingTerrain(p){return Math.max(Math.abs(p.x),Math.abs(p.z))>1700&&usaHeight(p.x,p.z)>.02;}
const usaBusinessSigns=[],usaRocks=[],usaLots=[],usaProps=[],usaHouseRoofs=[],usaTrees=[],usaPaving=[],usaSolids=[],usaCurves=[],usaStopSigns=[],usaHillDrives=[];
function usaGenerate(){
 const box=(kind,x,z,w,d,h,y=0,collide=true,tint)=>{usaProps.push([x,z,w,d,h,y,kind,tint]);if(collide)usaSolids.push({x,z,w,d,h:y+h,bottom:y,type:kind});};
 const flat=(kind,x,z,w,d)=>usaPaving.push([x,z,w,d,kind]);
 for(let i=-WORLD_GRID;i<WORLD_GRID;i++)for(let j=-WORLD_GRID;j<WORLD_GRID;j++){
  if(i>=-42&&i<42&&j>=-42&&j<42)continue;
  const x=i*40+20,z=j*40+20,r=outerHash(i,j,802),d=usaDistrict(x,z);
  if(z+15>R1.z0&&z-15<R1.z1||x+15>R2.x0&&x-15<R2.x1)continue;
  const hill=/Hills|Canyon|Desert/.test(d),newArea=Math.max(Math.abs(x),Math.abs(z))>=2540;usaLots.push([x,z,hill?'hill':d.includes('Industrial')?'industry':'homes']);
  if(hill){if(newArea&&Math.abs(z-usaSierraZ(x))<37)continue; // Hillside houses on level foundations, with driveways following the surrounding slope.
   const corners=[[-8,-10],[-8,4],[8,-10],[8,4]].map(([dx,dz])=>usaHeight(x+dx,z+dz)),lo=Math.min(...corners),hi=Math.max(...corners);
   if(r>.93&&lo>3&&hi-lo<2.1&&Math.abs(z-usaScenicZ(x))>35&&Math.abs(x-usaCanyonX(z))>35){const floor=hi+.13,style=outerHash(i,j,859)>.5?2:1,wall=style===2?'#e7d3b5':'#e6e5d9';box('foundation',x,z-3,16,14,floor-lo+.18,lo-.18,true);box('villa',x,z-3,15.2,12.5,4.2,floor,true,wall);usaHouseRoofs.push([x,z-3,16,13.3,floor+4.2,style]);for(const a of [-1,1])box('window',x+a*4.4,z+3.32,2.4,.15,1.8,floor+1.05,false);box('door',x,z+3.32,1.15,.15,2.25,floor,false);usaHillDrives.push([x-6,z+4,5.2,11]);continue;}
   if(r<.22&&usaHeight(x,z)>5){const tx=x+10,tz=z-10,base=usaHeight(tx,tz),size=.75+outerHash(i,j,925)*1.5;if(Math.abs(tz-usaScenicZ(tx))>16&&Math.abs(tx-usaCanyonX(tz))>16){usaRocks.push([tx,tz,base,size,outerHash(i,j,926)*Math.PI*2]);usaSolids.push({x:tx,z:tz,w:size*1.35,d:size*1.22,h:base+size*.72,bottom:base,type:'rock'});}}
   for(let t=0;t<3;t++){const tx=x+(outerHash(i,j,810+t)-.5)*22,tz=z+(outerHash(i,j,820+t)-.5)*22;
    if(Math.abs(tz-usaScenicZ(tx))<11&&Math.abs(tx)>420&&tz< -1700)continue;
    if(Math.abs(tx-usaCanyonX(tz))<11&&tz>850)continue;
    const h=usaHeight(tx,tz),size=.65+outerHash(i,j,830+t)*.8,kind=d==='High Desert'?'scrub':'pine';usaTrees.push([tx,tz,size,h,kind]);if(kind==='pine')usaSolids.push({x:tx,z:tz,w:.4*size,d:.4*size,h:h+4.4*size,bottom:h,type:'tree'});
   }continue;
  }
  // Commercial strips near major intersections, away from hills, roads and river banks.
  if(newArea&&!hill&&r>.68&&((i%5===0||i%5===-1)||(j%5===0||j%5===-1))){
   const style=Math.floor(outerHash(i,j,1201)*5),name=['GAS','DINER','MOTEL','MARKET','CAR WASH'][style],color=['#e2ddcc','#d3c6b7','#e7cdb3','#c5c6bb','#c1d3d9'][style];
   usaLots[usaLots.length-1][2]='commerce';flat('asphalt',x,z,29,29);flat('parking',x,z+10,26,8);flat('drive',x,z+13,6,5);
   const bz=z-6;box('shop',x,bz,style===2?24:21,10,style===2?6.4:3.8,0,true,color);box('shopTrim',x,bz+5.1,style===2?24:21,.24,.45,style===2?6.1:3.5,false);
   for(const a of [-1,1])box('window',x+a*5,bz+5.08,4.2,.15,1.9,1.05,false);box('door',x,bz+5.09,1.6,.15,2.25,0,false);
   if(style===2){for(const a of [-1,1])box('window',x+a*6,bz+5.08,3.8,.15,1.7,4.1,false);}
   usaBusinessSigns.push([x,bz+5.23,style===2?5.8:3.13,name]);
   if(style===0){for(const a of [-1,1]){box('pump',x+a*5,z+4,.85,.85,1.75,0,true);box('shopTrim',x+a*7.5,z+4,.2,.2,3.7,0,true);}box('canopy',x,z+4,16,6,.35,3.7,true);}
   if(style===1){box('porchRoof',x,z+1,12,2.8,.25,2.7,true);}
   if(style===3){for(const a of [-1,1])box('container',x+a*11,z-11,1.8,1.2,1.1,0,true);}
   if(style===4){box('shopTrim',x-11,z+3,.3,.3,2.5,0,true);box('shopTrim',x+11,z+3,.3,.3,2.5,0,true);}
   box('mailboxPost',x+12,z+11,.2,.2,3.2,0,true);usaBusinessSigns.push([x+12,z+11.13,3.15,name]);continue;
  }
  // Two independent small American bungalows on some suburban lots.
  if(newArea&&!hill&&r>.35&&r<.61){flat('grass',x,z,30,30);flat('sidewalk',x,z+13.9,30,1.7);for(const a of [-1,1]){const bx=x+a*7.4,bz=z-4,h=3.4+outerHash(i,j,1300+a)*1.1,w=11.2,dw=11;box('siding',bx,bz,w,dw,h,0,true,a<0?'#d8cbb1':'#c6d1d1');usaHouseRoofs.push([bx,bz,w+.5,dw+.5,h,1]);box('door',bx,bz+5.58,1.05,.15,2.15,0,false);for(const side of [-1,1])box('window',bx+side*3.1,bz+5.58,1.9,.15,1.5,1.05,false);box('porch',bx,bz+6.6,4.1,1.9,.16,0,true);flat('drive',bx+a*3.8,z+8,4.1,11.8);box('mailboxPost',bx,z+12,.15,.15,1.05,0,true);box('mailbox',bx,z+12,.44,.67,.34,1.02,true);}continue;}
  if(d.includes('Industrial')){flat('asphalt' ,x,z,29,29);box('warehouse',x,z-5,24,16,6+6*r,0,true);flat('parking',x,z+10,25,7);if(r>.6)box('container',x-8,z+5,5.8,2.4,2.6);continue;}
  if(r<.035){flat('grass',x,z,29,29);usaPonds.push([x,z,9+outerHash(i,j,911)*3,6+outerHash(i,j,912)*3]);for(const a of [-1,1]){const tx=x+a*12,tz=z-10;usaTrees.push([tx,tz,1,0,'broad']);usaSolids.push({x:tx,z:tz,w:.4,d:.4,h:4.4,bottom:0,type:'tree'});}continue;}
  if(r<.13){flat('grass',x,z,29,29);flat('court',x-3,z-3,15,19);for(const a of [-1,1]){box('bench',x+a*10,z+10,2,.7,.5);usaTrees.push([x+a*11,z-10,1,0,'palm']);usaSolids.push({x:x+a*11,z:z-10,w:.38,d:.38,h:5.7,bottom:0,type:'tree'});}continue;}
  flat('grass',x,z,30,30);flat('sidewalk',x,z+13.9,30,1.7);flat('sidewalk',x,z-13.9,30,1.7);
  // Single-family ranches, Craftsman bungalows, Spanish stucco and two-storey homes.
  const type=Math.floor(outerHash(i,j,803)*4),colors=['#e5d6bd','#d8cbb1','#dadcce','#aebfc2','#e1b9a2','#f1e7d4'];
  const color=colors[Math.floor(outerHash(i,j,804)*colors.length)],w=type===0?19:17,dw=type===0?11:12,h=type===3?6.6:3.6+type*.25,bz=z-4;
  box(type===2?'stucco':'siding',x-2,bz,w,dw,h,0,true,color);
  usaHouseRoofs.push([x-2,bz,w+.65,dw+.65,h,type]);
  // Front doors, trim, porch and garage face the street; drive connects to it.
  const front=bz+dw/2;box('door',x-3,front+.075,1.15,.15,2.25,0,false);box('trim',x-3,front+.16,1.45,.12,.17,2.27,false);
  for(const a of [-1,1]){box('window',x-3+a*5,front+.08,2.4,.15,1.6,1.1,false);box('trim',x-3+a*5,front+.18,2.7,.15,.13,1.02,false);}
  if(type===3)for(const a of [-1,1])box('window',x-3+a*5,front+.08,2.4,.15,1.7,4.0,false);
  box('porch',x-3,front+1.05,5.5,2.1,.16,0,true);box('porchRoof',x-3,front+1.05,5.7,2.2,.22,2.7,true);for(const a of [-1,1])box('trim',x-3+a*2.35,front+1.8,.18,.18,2.6,.16,true);
  const gx=x+10.2,gz=z+1;box('garage',gx,gz,6.1,7.4,3.0,0,true,color);box('garageDoor',gx,gz+3.77,5.1,.16,2.45,.15,false);usaHouseRoofs.push([gx,gz,6.5,7.8,3,0]);flat('drive',gx,z+9.6,6.1,11.8);flat('walk',x-3,z+9.3,1.5,10.5);
  box('mailboxPost',x+5,z+12.6,.16,.16,1.1,0,true);box('mailbox',x+5,z+12.6,.44,.67,.34,1.02,true);
  if(r>.42)for(const a of [-1,1]){box('fence',x+a*14,z-7,.12,12,1.1,0,true);}
  const tx=x-12,tz=z+8;usaTrees.push([tx,tz,.8+r*.3,0,r>.48?'palm':'broad']);usaSolids.push({x:tx,z:tz,w:.37,d:.37,h:5.7,bottom:0,type:'tree'});
 }
 for(const [x,z] of usaRoads){if(Math.abs(x%200)<.1||Math.abs(z%200)<.1||usaHeight(x,z)>.05||/Hills|Canyon|Desert/.test(usaDistrict(x,z))||Math.abs(x+98.5)<25||Math.abs(z-61.5)<25||Math.max(Math.abs(x),Math.abs(z))>MAP_LIMIT-15)continue;if(outerHash(x/40,z/40,908)<.45)continue;for(const sign of [-1,1]){const bx=x+sign*6.6,bz=z+sign*7.4;usaStopSigns.push([bx,bz,sign]);usaSolids.push({x:bx,z:bz,w:.12,d:.12,h:2.1,bottom:0,type:'sign'});}}
 // Curved scenic roads; disconnected at the river but each segment joins the grid at its ends.
 for(const [a,b] of [[-2400,-440],[440,2400]]){const pts=[];for(let x=a;x<=b;x+=4)pts.push([x,usaScenicZ(x)]);usaCurves.push(pts);}
 for(const [a,b] of [[-3240,-440],[440,3240]]){const pts=[];for(let x=a;x<=b;x+=4)pts.push([x,usaSierraZ(x)]);usaCurves.push(pts);}
 const canyon=[];for(let z=880;z<=3240;z+=4)canyon.push([usaCanyonX(z),z]);usaCurves.push(canyon);
}
function usaSierraZ(x){return -2920+83*Math.sin(x/210)+24*Math.sin(x/88);}
function usaScenicZ(x){return -2140+105*Math.sin(x/198)+30*Math.sin(x/79);}
function usaCanyonX(z){return 2180+100*Math.sin(z/210)+27*Math.sin(z/83);}
usaGenerate();
function indexPonds(){for(const p of usaPonds)for(let i=Math.floor((p[0]-p[2]-20)/40);i<=Math.floor((p[0]+p[2]+20)/40);i++)for(let j=Math.floor((p[1]-p[3]-20)/40);j<=Math.floor((p[1]+p[3]+20)/40);j++){const key=i+','+j;if(!pondCells.has(key))pondCells.set(key,[]);pondCells.get(key).push(p);}pondIndexReady=true;}
indexPonds();
const usaLandscapeMeshes=[];
// Mesh strips sampled from the same analytic height field used by wheels, pedestrians and traffic.
const usaRoadBatches=new Map(),usaTerrainBatches=new Map();
function usaBatch(batches,x,z,kind){const key=[Math.floor(x/160),Math.floor(z/160),kind].join(',');if(!batches.has(key))batches.set(key,{kind,p:[],uv:[],idx:[]});return batches.get(key);}
function usaGrid(b,x0,z0,w,d,nx,nz,lift,kind){const base=b.p.length/3;for(let j=0;j<=nz;j++)for(let i=0;i<=nx;i++){const x=x0+w*i/nx,z=z0+d*j/nz;b.p.push(x,usaHeight(x,z)+lift,z);b.uv.push(kind==='terrain'?x/8:kind==='x'?(z-z0)/d:i/nx,kind==='terrain'?z/8:kind==='x'?x/8:kind==='z'?z/8:j/nz);}for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const a=base+j*(nx+1)+i,c=a+nx+1;b.idx.push(a,c,a+1,a+1,c,c+1);}}
for(const [x,z] of usaRoads){
 const rolling=[[-20,-20],[-20,20],[20,-20],[20,20],[0,0]].some(([dx,dz])=>usaHeight(x+dx,z+dz)>.0001);if(rolling){const terrain=usaBatch(usaTerrainBatches,x,z,'terrain');usaGrid(terrain,x-20,z-20,40,40,5,5,-.075,'terrain');}
 const wideX=Math.abs(z%200)<.1?12:9,wideZ=Math.abs(x%200)<.1?12:9;
 const bx=usaBatch(usaRoadBatches,x,z,'x'),bz=usaBatch(usaRoadBatches,x,z,'z'),bi=usaBatch(usaRoadBatches,x,z,'i');
 for(const side of [-1,1]){usaGrid(bx,x+(side<0?-20:wideZ/2),z-wideX/2,20-wideZ/2,wideX,rolling?4:1,rolling?2:1,.045,'x');usaGrid(bz,x-wideZ/2,z+(side<0?-20:wideX/2),wideZ,20-wideX/2,rolling?2:1,rolling?4:1,.046,'z');}
 usaGrid(bi,x-wideZ/2,z-wideX/2,wideZ,wideX,rolling?3:1,rolling?3:1,.052,'i');
}
// Asphalt ribbon with true bends, matching terrain and continuous lane markings.
for(const pts of usaCurves){const edges=pts.map((q,i)=>{const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l*4.5,nz=dx/l*4.5;return [[q[0]-nx,q[1]-nz],[q[0]+nx,q[1]+nz]];});for(let i=1;i<pts.length;i++){const a=pts[i-1],entry=usaBatch(usaRoadBatches,a[0],a[1],'curve'),v=entry.p.length/3;for(const [q,u,t] of [[edges[i-1][0],0,(i-1)/2],[edges[i-1][1],1,(i-1)/2],[edges[i][0],0,i/2],[edges[i][1],1,i/2]]){const [x,z]=q;entry.p.push(x,usaHeight(x,z)+.11,z);entry.uv.push(u,t);}entry.idx.push(v,v+1,v+2,v+2,v+1,v+3);}}
for(const [x,z,w,d] of usaHillDrives)usaGrid(usaBatch(usaRoadBatches,x,z,'drive'),x,z,w,d,2,4,.075,'i');
const usaTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#45484a';g.fillRect(0,0,w,h);detailGrain(g,w,h,22);g.fillStyle='#f0c64c';g.fillRect(61,0,2,128);g.fillRect(66,0,2,128);g.fillStyle='#e8e4d8';g.fillRect(3,0,2,128);g.fillRect(123,0,2,128);});
const usaRoadMat=new THREE.MeshStandardMaterial({map:usaTex,roughness:.92,side:THREE.DoubleSide}),usaTerrainMat=new THREE.MeshStandardMaterial({map:cityGroundTex.clone(),color:0xffffff,roughness:1});usaTerrainMat.map.repeat.set(1,1);usaTerrainMat.map.needsUpdate=true;detailRoadMaterials.push(usaRoadMat);
function usaMesh(b,m){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new THREE.Mesh(g,m);mesh.receiveShadow=true;scene.add(mesh);usaLandscapeMeshes.push(mesh);}
for(const b of usaTerrainBatches.values())usaMesh(b,usaTerrainMat);
for(const b of usaRoadBatches.values())usaMesh(b,b.kind==='drive'?sideMat:b.kind==='i'?roadMatI:usaRoadMat);usaTerrainBatches.clear();usaRoadBatches.clear();
// Architectural details use instanced meshes by material and district chunk.
const usaSidingTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#f0ede6';g.fillRect(0,0,w,h);detailGrain(g,w,h,12);for(let y=0;y<h;y+=12){g.fillStyle='#aaa69c';g.fillRect(0,y,w,1.3);g.fillStyle='#ffffff';g.fillRect(0,y+1.3,w,1);}});
const usaMaterials={shop:mat(0xffffff),shopTrim:mat(0x9b3d30),pump:mat(0xe4e4dd),canopy:mat(0xb7382e),foundation:mat(0xb4ada0),villa:new THREE.MeshStandardMaterial({map:usaSidingTex,roughness:.9}),siding:new THREE.MeshStandardMaterial({map:usaSidingTex,roughness:.9}),stucco:mat(0xffffff),garage:new THREE.MeshStandardMaterial({map:usaSidingTex,roughness:.9}),warehouse:outerFacade[1],container:mat(0x9d694d),door:mat(0x534135),trim:mat(0xece9df),window:new THREE.MeshStandardMaterial({color:0x527a90,metalness:.45,roughness:.25}),porch:sideMat,porchRoof:realRoofMat,garageDoor:new THREE.MeshStandardMaterial({map:usaSidingTex,color:0xdfdfda}),mailbox:mat(0x343b40),mailboxPost:mat(0x716757),fence:mat(0xe9e5d7),bench:benchMat};
for(const [kind,m] of Object.entries(usaMaterials)){const list=usaProps.filter(p=>p[6]===kind).map(p=>[p[0],p[1],p[2],p[3],p[4],p[7]||'#ffffff',p[5]]);outerInstance(new THREE.BoxGeometry(1,1,1),m,list,(o,p)=>{o.position.set(p[0],p[6]+p[4]/2,p[1]);o.rotation.set(0,0,0);o.scale.set(p[2],p[4],p[3]);});}
// All signs share five textures and are instanced by chunk.
for(const name of ['GAS','DINER','MOTEL','MARKET','CAR WASH']){const t=canvasTex(256,64,(g,w,h)=>{g.fillStyle={GAS:'#be3829',DINER:'#207e85',MOTEL:'#405b99',MARKET:'#366446','CAR WASH':'#305d83'}[name];g.fillRect(0,0,w,h);g.strokeStyle='#fff3d4';g.lineWidth=4;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#fff3d4';g.font='bold 34px Arial';g.textAlign='center';g.fillText(name,w/2,43);});outerInstance(new THREE.PlaneGeometry(3.6,.9),new THREE.MeshStandardMaterial({map:t,side:THREE.DoubleSide,roughness:.7}),usaBusinessSigns.filter(p=>p[3]===name),(o,p)=>{o.position.set(p[0],p[2],p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});}
for(let type=0;type<4;type++){const list=usaHouseRoofs.filter(p=>p[5]===type);outerInstance(gableGeo(),type===2?roofCols[0]:realRoofMat,list,(o,p)=>{o.position.set(p[0],p[4],p[1]);o.rotation.set(0,0,0);o.scale.set(p[2],type===0?1.35:type===1?2.45:1.9,p[3]);});}
const usaFlatMats={asphalt:darkGround,parking:parkingMat,grass:lawnMat,sidewalk:sideMat,drive:sideMat,walk:sideMat,court:regionMat.court};for(const [kind,m] of Object.entries(usaFlatMats))outerInstance(new THREE.PlaneGeometry(1,1),m,usaPaving.filter(p=>p[4]===kind),(o,p)=>{outerPlane(o,p,kind==='grass'?.012:.067);o.scale.set(p[2],p[3],1);});
for(const kind of ['pine','palm','broad','scrub']){const list=usaTrees.filter(p=>p[4]===kind);if(kind!=='scrub')outerInstance(new THREE.CylinderGeometry(.13,.21,kind==='palm'?5.4:2.7,7),mat(kind==='palm'?0x97795a:0x76513a),list,(o,p)=>{o.position.set(p[0],p[3]+(kind==='palm'?2.7:1.35)*p[2],p[1]);o.rotation.set(0,0,0);o.scale.setScalar(p[2]);});
 if(kind==='palm'){for(let i=0;i<7;i++)outerInstance(new THREE.SphereGeometry(1,7,5),mat(0x557c3a),list,(o,p)=>{const a=i*Math.PI*2/7;o.position.set(p[0]+Math.cos(a)*1.3*p[2],p[3]+5.3*p[2],p[1]+Math.sin(a)*1.3*p[2]);o.rotation.set(0,-a,.2);o.scale.set(1.7*p[2],.18*p[2],.42*p[2]);});}
 else outerInstance(kind==='pine'?new THREE.ConeGeometry(1.65,4.5,8):new THREE.IcosahedronGeometry(1.35,1),mat(kind==='scrub'?0x85905c:0x45623a),list,(o,p)=>{o.position.set(p[0],p[3]+(kind==='scrub'?.38:3.2)*p[2],p[1]);o.rotation.set(0,p[0]*.1,0);o.scale.set(p[2],p[2]*(kind==='scrub'?.34:1),p[2]);});}
const usaRockMat=new THREE.MeshStandardMaterial({color:0x89877e,roughness:.98,flatShading:true});
outerInstance(new THREE.IcosahedronGeometry(1,1),usaRockMat,usaRocks,(o,p)=>{o.position.set(p[0],p[2]+p[3]*.16,p[1]);o.rotation.set(.16,p[4],.08);o.scale.set(p[3]*.78,p[3]*.56,p[3]*.70);});
const usaStopTex=canvasTex(128,128,(g,w,h)=>{g.clearRect(0,0,w,h);g.beginPath();for(let i=0;i<8;i++){const a=Math.PI/8+i*Math.PI/4,x=w/2+Math.cos(a)*w*.47,y=h/2+Math.sin(a)*h*.47;i?g.lineTo(x,y):g.moveTo(x,y);}g.closePath();g.fillStyle='#bf302b';g.fill();g.strokeStyle='#ffffff';g.lineWidth=4;g.stroke();g.font='bold 34px Arial';g.textAlign='center';g.fillStyle='#ffffff';g.fillText('STOP',w/2,h*.60);});
outerInstance(new THREE.CylinderGeometry(.055,.075,2.1,6),lampMetal,usaStopSigns,(o,p)=>{o.position.set(p[0],1.05,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.PlaneGeometry(.76,.76),new THREE.MeshStandardMaterial({map:usaStopTex,transparent:true,alphaTest:.5,side:THREE.DoubleSide}),usaStopSigns,(o,p)=>{o.position.set(p[0],2.08,p[1]);o.rotation.set(0,p[2]>0?0:Math.PI,0);o.scale.set(1,1,1);});
for(const b of usaSolids){if(['siding','stucco','garage','warehouse','villa','foundation','shop'].includes(b.type))buildingColliders.push(b);else extraCitySolids.push(b);}
const americanDistrictNames={'Westelijke woonwijken':'Westwood Heights','Parkstad Noord':'Northside Park','Bedrijvenpark Oost':'Eastside Business Park','Polderdorpen':'South Valley','Zuidwestelijke bossen':'Pinewood Forest','Landbouwgebied Oost':'East Valley Farms','Noordelijke zakenwijk':'North Financial District','Noordwestelijke heuvels':'West Hills','Logistiek district':'Freight District','Westelijk natuurgebied':'Westwood Preserve'};for(const p of regionLandmarks)p[2]=americanDistrictNames[p[2]]||p[2];
regionLandmarks.push([400,-800,'North Coast 4-lane highway'],[240,-660,'Pacific Heights'],[820,-1120,'Redwood Ridge']);
regionLandmarks.push([-6800,-6500,'Cascade Pine Hills'],[6200,-6200,'Eagle Mountain'],[-6600,500,'Pacific Redwood'],[6600,2400,'Sonora Desert'],[-5200,6500,'Golden Valley'],[0,6500,'San Paloma'],[6100,6500,'Mesa Canyon'],[6300,-1300,'Interstate Commerce']);
regionLandmarks.push([-2200,-2200,'Pacific Hills'],[1800,-2200,'Hollywood Hills'],[-2200,800,'Westwood'],[-1100,2200,'South Bay'],[1400,2200,'Sunset Valley'],[2200,-800,'Eastside Industrial'],[2200,1250,'High Desert'],[2200,2200,'Redwood Canyon'],[-3000,-3000,'Sierra Pine Hills'],[1800,-3000,'Eagle Ridge'],[-3000,600,'Santa Monica'],[-2000,3000,'Orange County'],[0,3000,'Palm Springs'],[1800,3000,'Sunset Ranch'],[3000,-600,'Route 66'],[3000,1300,'Mojave Desert']);
function usaDrawMap(g,to){for(const [x,z,kind] of usaLots){g.fillStyle=kind==='hill'?'#777853':kind==='industry'?'#92918b':kind==='commerce'?'#a69878':'#9da28d';g.fillRect(to(x-14),to(z-14),28,28);}g.fillStyle='#53869b';for(const p of usaPonds){g.beginPath();g.ellipse(to(p[0]),to(p[1]),Math.abs(to(p[0]+p[2])-to(p[0])),Math.abs(to(p[1]+p[3])-to(p[1])),0,0,Math.PI*2);g.fill();}g.strokeStyle='#bdbaaa';g.lineWidth=9;for(const pts of usaCurves){g.beginPath();for(let i=0;i<pts.length;i++){const [x,z]=pts[i];if(i)g.lineTo(to(x),to(z));else g.moveTo(to(x),to(z));}g.stroke();}}

// Roadside life: signal timing, raised terrain-following lamps and park ponds.
const citySignals=new Map(),citySignalPoles=[],cityNewLamps=[],cityCrosswalks=[],cityRoadsideSolids=[];
function signalKey(x,z){return Math.round(x/40)+','+Math.round(z/40);}
function signalPhase(site,axis,time){const t=((time+site.offset)%48+48)%48;const start=axis==='x'?0:24,elapsed=(t-start+48)%48;return elapsed<19?'green':elapsed<22?'amber':'red';}
function megaSignalAt(x,z){return citySignals.get(signalKey(x,z))||FredMegaWorld.signal(Math.round(x/40),Math.round(z/40));}
function signalStopDistance(pos,axis,dir,speed,time){const cross=axis==='x'?'z':'x',crossing=Math.round(pos[cross]/40)*40;if(Math.abs(pos[cross]-crossing)>4)return Infinity;const ahead=dir>0?Math.ceil((pos[axis]+.001)/40)*40:Math.floor((pos[axis]-.001)/40)*40;const site=axis==='x'?megaSignalAt(ahead,crossing):megaSignalAt(crossing,ahead);if(!site)return Infinity;const d=(ahead-pos[axis])*dir-8.5;if(d<-.12||d>40)return Infinity;const phase=signalPhase(site,axis,time);return phase==='red'||phase==='amber'&&d>Math.max(1,speed*speed/9)?Math.max(0,d):Infinity;}
function makeRoadsidePlan(){
 for(let i=-WORLD_GRID+1;i<WORLD_GRID;i++)for(let j=-WORLD_GRID+1;j<WORLD_GRID;j++){
  if(FredMegaWorld.showcaseNode(i,j))continue;const x=i*40,z=j*40,core=Math.max(Math.abs(i),Math.abs(j))<=8;
  if(Math.abs(x+98.5)<28||Math.abs(z-61.5)<28)continue;
  if((core?i%2===0&&j%2===0:i%5===0&&j%5===0)&&usaHeight(x,z)<.06){const site={x,z,offset:Math.floor(outerHash(i,j,990)*48)};citySignals.set(signalKey(x,z),site);for(const [dx,dz,axis,dir] of [[-7.8,7.8,'z',1],[7.8,-7.8,'z',-1],[7.8,7.8,'x',1],[-7.8,-7.8,'x',-1]]){citySignalPoles.push([x+dx,z+dz,axis,dir,site]);cityRoadsideSolids.push({x:x+dx,z:z+dz,w:.22,d:.22,h:4.6,bottom:0,type:'signal'});}for(const side of [-1,1])for(let n=-3;n<=3;n++){cityCrosswalks.push([x+n*1.12,z+side*7.1,0],[x+side*7.1,z+n*1.12,1]);}}
  if(Math.max(Math.abs(i),Math.abs(j))>42&&(i%2===0&&j%2===0)&&outerHash(i,j,991)<.64){const px=x+6.9,pz=z+6.9,h=usaHeight(px,pz);if(pz<-2540&&Math.abs(pz-usaSierraZ(px))<8)continue;cityNewLamps.push([px,pz,h]);cityRoadsideSolids.push({x:px,z:pz,w:.23,d:.23,h:h+4.8,bottom:h,type:'lamp'});}
 }
}
makeRoadsidePlan();
const pondShore=mat(0xb9a98b,.94),pondSurface=new THREE.MeshStandardMaterial({map:wt1,color:0x5c8793,roughness:.27,metalness:.12});
outerInstance(new THREE.CircleGeometry(1,36),pondShore,usaPonds,(o,p)=>{outerPlane(o,p,.075);o.scale.set(p[2]+1.2,p[3]+1.2,1);});
outerInstance(new THREE.CircleGeometry(1,36),pondSurface,usaPonds,(o,p)=>{outerPlane(o,p,.09);o.scale.set(p[2],p[3],1);});
outerInstance(new THREE.CylinderGeometry(.075,.12,4.7,7),lampMetal,cityNewLamps,(o,p)=>{o.position.set(p[0],p[2]+2.35,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.BoxGeometry(1.25,.12,.27),lampMetal,cityNewLamps,(o,p)=>{o.position.set(p[0]-.52,p[2]+4.64,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.BoxGeometry(.37,.08,.23),lampGlass,cityNewLamps,(o,p)=>{o.position.set(p[0]-.98,p[2]+4.58,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.PlaneGeometry(7,7),poolMat,cityNewLamps,(o,p)=>outerPlane(o,p,p[2]+.15));
outerInstance(new THREE.CylinderGeometry(.09,.13,4.5,8),lampMetal,citySignalPoles,(o,p)=>{o.position.set(p[0],2.25,p[1]);o.rotation.set(0,0,0);o.scale.set(1,1,1);});
outerInstance(new THREE.PlaneGeometry(.66,2.1),mat(0xe6e1d5),cityCrosswalks,(o,p)=>{outerPlane(o,p,.095);o.rotation.z=p[2]*Math.PI/2;});
// Reusable signal heads, so only nearby traffic lights are animated.
const citySignalHeads=[],signalHousing=mat(0x282e2e),signalBulbGeo=new THREE.SphereGeometry(.105,10,7),signalHeadGeo=new THREE.BoxGeometry(.38,.93,.29),signalColors=[0xf83e32,0xffbb29,0x39e36a];
for(let i=0;i<80;i++){const root=new THREE.Group(),housing=new THREE.Mesh(signalHeadGeo,signalHousing),bulbs=[];root.add(housing);for(let n=0;n<3;n++){const m=new THREE.MeshBasicMaterial({color:0x202923});const b=new THREE.Mesh(signalBulbGeo,m);b.position.set(0,.29-n*.29,.16);root.add(b);bulbs.push(b);}scene.add(root);root.visible=false;citySignalHeads.push({root,bulbs});}
let signalVisualTimer=0;
function signalVisualTick(dt,pos){if((signalVisualTimer+=dt)<.16)return;signalVisualTimer=0;const now=Date.now()/1000,near=[];for(let i=Math.round(pos.x/40)-5;i<=Math.round(pos.x/40)+5;i++)for(let j=Math.round(pos.z/40)-5;j<=Math.round(pos.z/40)+5;j++){const site=megaSignalAt(i*40,j*40);if(site)near.push(site);}near.sort((a,b)=>Math.hypot(a.x-pos.x,a.z-pos.z)-Math.hypot(b.x-pos.x,b.z-pos.z));let count=0;for(const site of near.slice(0,20)){for(const [dx,dz,axis,dir] of [[-7.8,7.8,'z',1],[7.8,-7.8,'z',-1],[7.8,7.8,'x',1],[-7.8,-7.8,'x',-1]]){const h=citySignalHeads[count++];h.root.visible=true;h.root.position.set(site.x+dx,usaHeight(site.x+dx,site.z+dz)+4.15,site.z+dz);h.root.rotation.y=axis==='z'?(dir>0?Math.PI:0):dir>0?-Math.PI/2:Math.PI/2;const phase=signalPhase(site,axis,now);h.bulbs.forEach((b,n)=>b.material.color.setHex(n===({red:0,amber:1,green:2}[phase])?signalColors[n]:[0x4a201c,0x4d4020,0x1d3c26][n]));}}for(let n=count;n<citySignalHeads.length;n++)citySignalHeads[n].root.visible=false;}
extraCitySolids.push(...cityRoadsideSolids);
// Add the previously unregistered physical scenery, without duplicates in the hot loop.
captureCityBoxes=false;
for(const b of solidColliders)if(b.type!=='building')extraCitySolids.push(b);
const citySolids=[...buildingColliders,...extraCitySolids].filter(b=>!FredMegaWorld.showcaseLot(Math.floor(b.x/40),Math.floor(b.z/40))&&!FredMegaWorld.showcaseNode(Math.round(b.x/40),Math.round(b.z/40)));
const CITY_CELL=20,cityCells=new Map();
for(const b of citySolids){for(let ix=Math.floor((b.x-b.w/2)/CITY_CELL);ix<=Math.floor((b.x+b.w/2)/CITY_CELL);ix++)for(let iz=Math.floor((b.z-b.d/2)/CITY_CELL);iz<=Math.floor((b.z+b.d/2)/CITY_CELL);iz++){const key=ix+','+iz;let list=cityCells.get(key);if(!list)cityCells.set(key,list=[]);list.push(b);}}
function nearbyCity(x,z,r=0){const out=new Set();for(let ix=Math.floor((x-r)/CITY_CELL);ix<=Math.floor((x+r)/CITY_CELL);ix++)for(let iz=Math.floor((z-r)/CITY_CELL);iz<=Math.floor((z+r)/CITY_CELL);iz++)for(const b of cityCells.get(ix+','+iz)||[])out.add(b);for(const b of FredMegaWorld.nearby(x,z,r))out.add(b);return out;}
// Batch immutable scenery into small spatial chunks; retain original UVs and collision data.
const usaLandscapeMeshSet=new Set(usaLandscapeMeshes);
function batchCityScenery(){
 const batches=new Map(),plain=new Map(),removed=[];const chunk=80;
 function shared(m){if(m.map||m.transparent||!m.isMeshStandardMaterial||m.emissive?.getHex()||m.vertexColors)return m;const key=[m.color.getHex(),m.roughness,m.metalness,m.side].join(':');if(!plain.has(key))plain.set(key,m);return plain.get(key);}
 for(const o of [...scene.children]){
  if(!o.isMesh||o.isInstancedMesh||o===ground||o===citySky||usaLandscapeMeshSet.has(o)||!o.geometry||!o.visible)continue;
  const mats=Array.isArray(o.material)?o.material:[o.material];if(mats.some(m=>!m||m.transparent||!m.isMeshStandardMaterial))continue;
  const src=o.geometry;src.computeBoundingBox();const b=src.boundingBox;if(!b||Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z)>85)continue;
  if(!src.attributes.position||!src.attributes.normal||!src.attributes.uv)continue;
  o.updateMatrix();const g=src.index?src.toNonIndexed():src.clone();g.applyMatrix4(o.matrix);
  const groups=Array.isArray(o.material)?g.groups:[{start:0,count:g.attributes.position.count,materialIndex:0}];
  for(const gr of groups){const m=shared(mats[gr.materialIndex||0]);const key=[Math.floor(o.position.x/chunk),Math.floor(o.position.z/chunk),m.uuid].join(':');let entry=batches.get(key);if(!entry)batches.set(key,entry={m,p:[],n:[],u:[],count:0});const end=Math.min(gr.start+gr.count,g.attributes.position.count);if(end<=gr.start)continue;entry.p.push(g.attributes.position.array.slice(gr.start*3,end*3));entry.n.push(g.attributes.normal.array.slice(gr.start*3,end*3));entry.u.push(g.attributes.uv.array.slice(gr.start*2,end*2));entry.count+=end-gr.start;}
  g.dispose();removed.push(o);
 }
 function combine(parts,size){const out=new Float32Array(size);let offset=0;for(const a of parts){out.set(a,offset);offset+=a.length;}return out;}
 const chunks=[];for(const e of batches.values()){if(!e.count)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(combine(e.p,e.count*3),3));g.setAttribute('normal',new THREE.BufferAttribute(combine(e.n,e.count*3),3));g.setAttribute('uv',new THREE.BufferAttribute(combine(e.u,e.count*2),2));g.computeBoundingSphere();const m=new THREE.Mesh(g,e.m);m.receiveShadow=false;m.matrixAutoUpdate=false;scene.add(m);chunks.push(m);}
 for(const o of removed){scene.remove(o);/* source geometry may still be shared with other instances; do not dispose it */}return chunks;
}
const cityRenderChunks=[...batchCityScenery(),...usaLandscapeMeshes];
// Stream the new counties independently of the original city; only nearby chunks hold GPU geometry.
const megaRenderCache=new Map(),megaUnit=new THREE.BoxGeometry(1,1,1),megaPaint=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.88}),megaTrunk=new THREE.CylinderGeometry(.13,.2,1,7),megaCrown=new THREE.ConeGeometry(1,1,8),megaPalm=new THREE.SphereGeometry(1,8,6),megaRoofGeo=new THREE.BufferGeometry();
megaRoofGeo.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,-.5,.5,0,-.5,0,1,-.5, .5,0,.5,-.5,0,.5,0,1,.5, -.5,0,-.5,0,1,-.5,0,1,.5, -.5,0,-.5,0,1,.5,-.5,0,.5, .5,0,-.5,.5,0,.5,0,1,.5, .5,0,-.5,0,1,.5,0,1,-.5],3));megaRoofGeo.computeVertexNormals();
// Shared roof, concrete and storefront textures. No separate material per house.
const megaRoofUV=[];for(let i=0;i<megaRoofGeo.attributes.position.count;i++){const a=megaRoofGeo.attributes.position;megaRoofUV.push(a.getX(i)+.5,a.getZ(i)+.5+a.getY(i)*.45);}megaRoofGeo.setAttribute('uv',new THREE.Float32BufferAttribute(megaRoofUV,2));
const megaRoofTex=canvasTex(128,128,(g,w,h)=>{g.fillStyle='#b9b0a5';g.fillRect(0,0,w,h);for(let y=0;y<h;y+=12){g.fillStyle='#77726b';g.fillRect(0,y,w,1.3);for(let x=-(y%24);x<w;x+=24){g.fillStyle='#999188';g.fillRect(x,y,1,11);}}cityGrain(g,w,h,18);});
const megaRoofMat=new THREE.MeshStandardMaterial({map:megaRoofTex,color:0xffffff,roughness:.91,side:THREE.DoubleSide}),megaWaterGeo=new THREE.CircleGeometry(1,24),megaDummy=new THREE.Object3D();
const megaDetailMats={};for(const [kind,color] of Object.entries({walk:'#aaa99f',lawn:'#839957',flower:'#74834a',gravel:'#b7aa91',white:'#e7e5d8',drain:'#45494a'})){const t=canvasTex(64,64,(g,w,h)=>{g.fillStyle=color;g.fillRect(0,0,w,h);cityGrain(g,w,h,kind==='white'?5:25);if(kind==='walk'){g.strokeStyle='#88887e';g.lineWidth=1;g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(32,0);g.lineTo(32,64);g.stroke();}if(kind==='drain'){g.fillStyle='#252a2d';for(let i=8;i<60;i+=8)g.fillRect(i,7,3,50);}if(kind==='flower'){for(let i=0;i<45;i++){g.fillStyle=['#a86d72','#ded6a0','#866ca4'][i%3];g.fillRect(cityArtRandom()*64,cityArtRandom()*64,2,2);}}});megaDetailMats[kind]=new THREE.MeshStandardMaterial({map:t,roughness:.96});}
const megaStoreSigns=['GAS','DINER','MOTEL','MARKET','CAR WASH'].map((name,i)=>new THREE.MeshStandardMaterial({map:canvasTex(256,64,(g,w,h)=>{g.fillStyle=['#ad3c30','#226c73','#3b5487','#41664b','#315d84'][i];g.fillRect(0,0,w,h);g.strokeStyle='#f2e7d0';g.lineWidth=4;g.strokeRect(3,3,w-6,h-6);g.fillStyle='#f2e7d0';g.font='bold 34px Arial';g.textAlign='center';g.fillText(name,w/2,44);}),roughness:.75,side:THREE.DoubleSide}));
const megaSignGeo=new THREE.PlaneGeometry(5.2,.65),megaShrubGeo=new THREE.IcosahedronGeometry(1,0);
// Fronds are one small shared geometry, not separate meshes for every palm.
const megaFrondGeo=new THREE.BufferGeometry(),megaFrondPositions=[];for(let i=0;i<8;i++){const a=i*Math.PI/4,dx=Math.cos(a),dz=Math.sin(a),nx=-dz,nz=dx;const v=(r,y,w)=>[dx*r+nx*w,y,dz*r+nz*w];const root=v(0,0,0),left=v(.65,.27,.25),right=v(.65,.27,-.25),tip=v(1.55,-.4,0);megaFrondPositions.push(...root,...left,...right,...left,...tip,...right);}megaFrondGeo.setAttribute('position',new THREE.Float32BufferAttribute(megaFrondPositions,3));megaFrondGeo.computeVertexNormals();const megaLeafMat=new THREE.MeshStandardMaterial({color:0xffffff,roughness:.92,side:THREE.DoubleSide});
const megaWhite=new THREE.Color(0xffffff),megaTint=new THREE.Color();
function megaInstances(group,geo,material,list,place){if(!list.length)return;const mesh=new THREE.InstancedMesh(geo,material,list.length);for(let n=0;n<list.length;n++){megaDummy.position.set(0,0,0);megaDummy.rotation.set(0,0,0);megaDummy.scale.set(1,1,1);mesh.setColorAt(n,megaWhite);place(megaDummy,list[n],mesh,n);megaDummy.updateMatrix();mesh.setMatrixAt(n,megaDummy.matrix);}mesh.computeBoundingSphere?.();mesh.frustumCulled=typeof mesh.computeBoundingSphere==='function';mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.receiveShadow=false;mesh.matrixAutoUpdate=false;group.add(mesh);}
function megaDecorate(group,data){const d=FredMegaWorld.details(data),g=new THREE.Group(),batches=new Map();for(const p of d.flats){if(!batches.has(p.kind))batches.set(p.kind,{p:[],uv:[],idx:[]});usaGrid(batches.get(p.kind),p.x,p.z,p.w,p.d,Math.max(1,Math.ceil(p.w/5)),Math.max(1,Math.ceil(p.d/5)),p.lift,'i');}for(const [kind,b] of batches){if(!b.idx.length)continue;const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));geo.setIndex(b.idx);geo.computeVertexNormals();geo.computeBoundingSphere();const m=new THREE.Mesh(geo,megaDetailMats[kind]);m.userData.megaOwned=true;m.matrixAutoUpdate=false;g.add(m);}megaInstances(g,megaUnit,megaPaint,d.boxes,(o,p,m,n)=>{o.position.set(p.x,p.bottom+p.h/2,p.z);o.scale.set(p.w,p.h,p.d);m.setColorAt(n,megaTint.set(p.color));});for(let i=0;i<5;i++)megaInstances(g,megaSignGeo,megaStoreSigns[i],d.signs.filter(p=>p.type===i),(o,p)=>o.position.set(p.x,p.y,p.z));megaInstances(g,megaShrubGeo,megaPaint,d.foliage,(o,p,m,n)=>{o.position.set(p.x,p.y+p.size*.28,p.z);o.scale.set(p.size,p.size*.52,p.size);m.setColorAt(n,megaTint.set(p.desert?'#9b9b63':'#577342'));});group.add(g);group.userData.detail=g;}
const megaHighwayMat=new THREE.MeshStandardMaterial({map:canvasTex(256,128,(g,w,h)=>{g.fillStyle='#414447';g.fillRect(0,0,w,h);cityGrain(g,w,h,26);g.fillStyle='#e7e4d8';for(const x of [12,242])g.fillRect(x,0,2,h);for(const x of [67,189])for(let y=0;y<h;y+=64)g.fillRect(x,y,2,34);g.fillStyle='#e8bd54';for(const x of [124,130])g.fillRect(x,0,2,h);}),roughness:.92,side:THREE.DoubleSide});
const megaHighwayJunction=new THREE.MeshStandardMaterial({color:0x43464a,roughness:.92,side:THREE.DoubleSide});
const megaHighwaySigns=['NORTH COAST','PACIFIC HEIGHTS','PINE RIDGE','EXIT 12'].map(name=>new THREE.MeshStandardMaterial({map:canvasTex(256,80,(g,w,h)=>{g.fillStyle='#176746';g.fillRect(0,0,w,h);g.strokeStyle='#e5ebdf';g.lineWidth=4;g.strokeRect(4,4,w-8,h-8);g.fillStyle='#ffffff';g.font='bold 22px Arial';g.textAlign='center';g.fillText(name,w/2,36);g.font='bold 21px Arial';g.fillText('↑',w/2,65);}),roughness:.8,side:THREE.DoubleSide}));
const megaHighwaySignGeo=new THREE.PlaneGeometry(5.5,1.7);
const megaBrickMat=realFacade('#eeeeee','brick'),megaStuccoMat=realFacade('#eeeeee','stucco');
// One neutral ground texture, vertex colors blend climates and rock on steep slopes without extra draw calls.
const megaGroundMat=new THREE.MeshStandardMaterial({map:canvasTex(128,128,(g,w,h)=>{g.fillStyle='#deded9';g.fillRect(0,0,w,h);cityGrain(g,w,h,34);for(let n=0;n<550;n++){g.fillStyle=n%2?'#b9b9b338':'#ffffff38';g.fillRect(cityArtRandom()*w,cityArtRandom()*h,2,1);}}),roughness:1,vertexColors:true});
const megaBiomeColors={forest:new THREE.Color('#647952'),desert:new THREE.Color('#c0a57b'),farm:new THREE.Color('#9c9b64'),city:new THREE.Color('#88966d'),rock:new THREE.Color('#aaa394')};
function megaGroundColors(g){const a=g.attributes.position,arr=new Float32Array(a.count*3),c=new THREE.Color();for(let i=0;i<a.count;i++){const x=a.getX(i),z=a.getZ(i),h=a.getY(i),d=FredMegaWorld.district(x,z),base=/Desert|Canyon/.test(d)?megaBiomeColors.desert:/Farms/.test(d)?megaBiomeColors.farm:/Hills|Ridge|Heights/.test(d)?megaBiomeColors.forest:megaBiomeColors.city;c.copy(base);const slope=Math.max(Math.abs(usaHeight(x+4,z)-h),Math.abs(usaHeight(x,z+4)-h))/4;c.lerp(megaBiomeColors.rock,Math.min(.78,Math.max(0,(slope-.15)*2.8)));c.multiplyScalar(.94+.06*Math.sin(x*.027+z*.013)+.04*Math.sin(z*.09));arr[i*3]=c.r;arr[i*3+1]=c.g;arr[i*3+2]=c.b;}g.setAttribute('color',new THREE.BufferAttribute(arr,3));}

function megaBuildChunk(i,j,data){const group=new THREE.Group(),batches=new Map();const get=kind=>{if(!batches.has(kind))batches.set(kind,{kind,p:[],uv:[],idx:[]});return batches.get(kind);};
 for(const {x,z,wideX,wideZ,hx,hz,roadX,roadZ,access} of data.roads){usaGrid(get('terrain'),x-20,z-20,40,40,8,8,-.075,'terrain');for(const side of [-1,1]){if(roadX)usaGrid(get(hx?'highway':'x'),x+(side<0?-20:wideZ/2),z-wideX/2,20-wideZ/2,wideX,4,4,.045,'x');if(roadZ)usaGrid(get(hz?'highway':'z'),x-wideZ/2,z+(side<0?-20:wideX/2),wideZ,20-wideX/2,4,4,.046,'z');}if(hz&&!access)usaGrid(get('highway'),x-wideZ/2,z-wideX/2,wideZ,wideX,4,4,.052,'z');else if(roadX&&roadZ)usaGrid(get(hx||hz?'highjunction':'i'),x-wideZ/2,z-wideX/2,wideZ,wideX,4,4,.052,'i');else if(roadZ)usaGrid(get(hz?'highway':'z'),x-wideZ/2,z-wideX/2,wideZ,wideX,3,3,.052,'z');else if(roadX)usaGrid(get(hx?'highway':'x'),x-wideZ/2,z-wideX/2,wideZ,wideX,3,3,.052,'x');}
 // Four-lane road with curved slip lanes connecting the parallel service street.
 for(const a of data.ramps||[]){const b=get('highjunction'),v=b.p.length/3;for(const q of [a.a,a.b]){for(const t of [-1,1]){const x=q.x+t*a.width/2,z=q.z;b.p.push(x,usaHeight(x,z)+.085,z);b.uv.push((t+1)/2,z/8);}}b.idx.push(v,v+2,v+1,v+2,v+3,v+1);}

 for(const p of data.paving)usaGrid(get(p.kind),p.x,p.z,p.w,p.d,3,4,.065,'i');
 for(const [kind,b] of batches){if(!b.idx.length)continue;const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.setIndex(b.idx);g.computeVertexNormals();g.computeBoundingSphere();if(kind==='terrain')megaGroundColors(g);const m=new THREE.Mesh(g,kind==='highway'?megaHighwayMat:kind==='highjunction'?megaHighwayJunction:kind==='terrain'?megaGroundMat:kind==='drive'?sideMat:kind==='parking'?darkGround:kind==='i'?roadMatI:usaRoadMat);m.receiveShadow=true;m.userData.megaOwned=true;group.add(m);}
 for(const [kind,m] of [['plain',megaPaint],['siding',usaMaterials.siding],['brick',megaBrickMat],['stucco',megaStuccoMat]])megaInstances(group,megaUnit,m,data.parts.filter(p=>p.kind==='garage'?kind==='siding':p.kind==='house'?kind===(p.style===2||p.style===5?'stucco':p.style===1||p.style===4?'brick':'siding'):kind==='plain'),(o,p,m,n)=>{o.position.set(p.x,p.bottom+p.h/2,p.z);o.scale.set(p.w,p.h,p.d);m.setColorAt(n,megaTint.set(p.color));});
 megaInstances(group,megaRoofGeo,megaRoofMat,data.roofs,(o,p,m,n)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.style?Math.PI/2:0;o.scale.set(p.style?p.d:p.w,p.h,p.style?p.w:p.d);m.setColorAt(n,megaTint.set(p.color));});
 megaInstances(group,megaTrunk,megaPaint,data.trees,(o,p,m,n)=>{o.position.set(p.x,p.y+p.size*1.65,p.z);o.scale.set(p.size,p.size*3.3,p.size);m.setColorAt(n,megaTint.set('#795e40'));});
 megaInstances(group,megaFrondGeo,megaLeafMat,data.trees.filter(p=>p.palm),(o,p,m,n)=>{o.position.set(p.x,p.y+p.size*3.35,p.z);o.rotation.y=(p.x+p.z)*.07;o.scale.setScalar(p.size);m.setColorAt(n,megaTint.set('#537c43'));});
 for(const a of [0,1])megaInstances(group,megaCrown,megaPaint,data.trees.filter(p=>!p.palm),(o,p,m,n)=>{o.position.set(p.x,p.y+p.size*(a?4.05:2.9),p.z);o.scale.set(p.size*(a?.76:1.18),p.size*(a?2.1:2.9),p.size*(a?.76:1.18));m.setColorAt(n,megaTint.set(a?'#52794a':'#416643'));});
 megaInstances(group,megaWaterGeo,pondSurface,data.ponds,(o,p)=>{o.position.set(p.x,p.y,p.z);o.rotation.x=-Math.PI/2;o.scale.set(p.rx,p.rz,1);});
 for(let k=0;k<4;k++)megaInstances(group,megaHighwaySignGeo,megaHighwaySigns[k],(data.highSigns||[]).filter(p=>p.type===k),(o,p)=>{o.position.set(p.x,p.y,p.z);o.rotation.y=p.rot;});
 group.matrixAutoUpdate=false;scene.add(group);return group;}
let megaLastKey='',megaNeeded=new Map(),megaQueue=[];
function megaDistance(p,i,j){const x=i*FredMegaWorld.SIZE,z=j*FredMegaWorld.SIZE;return Math.hypot(Math.max(x-20-p.x,0,p.x-x-FredMegaWorld.SIZE-20),Math.max(z-20-p.z,0,p.z-z-FredMegaWorld.SIZE-20));}
function megaDispose(group){scene.remove(group);group.traverse(m=>{if(m.userData.megaOwned)m.geometry.dispose();if(m.isInstancedMesh&&typeof m.dispose==='function')m.dispose();});}
function megaStream(cam){const positions=split?[camera.position,camera2.position]:[cam.position],r=cityViewDistance+95,key=positions.map(p=>Math.floor(p.x/40)+','+Math.floor(p.z/40)).join('|')+','+r;if(key!==megaLastKey){megaLastKey=key;megaNeeded=new Map();for(const p of positions)for(const {i,j,data} of FredMegaWorld.chunksNear(p.x,p.z,r)){if(!data.roads.length&&!data.parts.length&&!data.trees.length)continue;const dist=Math.min(...positions.map(q=>megaDistance(q,i,j)));if(dist>r)continue;megaNeeded.set(i+','+j,{i,j,data,dist});}for(const [k,g] of megaRenderCache)if(!megaNeeded.has(k)){megaDispose(g);megaRenderCache.delete(k);}megaQueue=[...megaNeeded.entries()].filter(([k])=>!megaRenderCache.has(k)).sort((a,b)=>a[1].dist-b[1].dist);}
 // One base chunk per frame; adjacent chunks have a prefetch margin before entering view.
 if(megaQueue.length){const [k,v]=megaQueue.shift();if(megaNeeded.has(k)&&!megaRenderCache.has(k))megaRenderCache.set(k,megaBuildChunk(v.i,v.j,v.data));}
 let budget=megaQueue.length?0:1;for(const [k,g] of megaRenderCache){const v=megaNeeded.get(k);if(!v)continue;const d=megaDistance(cam.position,v.i,v.j);g.visible=d<cityViewDistance+35;const detailWanted=!!cityDetailLevel&&d<105;if(detailWanted&&!g.userData.detail&&budget>0){megaDecorate(g,v.data);budget--;}if(g.userData.detail)g.userData.detail.visible=detailWanted;}}

function megaMapNear(g,p){if(Math.max(Math.abs(p.x),Math.abs(p.z))<3200&&!FredMegaWorld.inShowcase(p.x,p.z)&&!(p.x>0&&p.x<1100&&p.z< -280&&p.z> -1780))return;const close=(x,z)=>Math.abs(x-p.x)<100&&Math.abs(z-p.z)<100;for(const {data} of FredMegaWorld.chunksNear(p.x,p.z,85)){for(const lot of data.lots){if(!close(lot.x,lot.z))continue;g.fillStyle=lot.kind==='homes'?'#9da28d':lot.kind==='commerce'?'#b4a083':'#63764c';g.fillRect(lot.x-15,lot.z-15,30,30);}g.fillStyle='#82909b';for(const road of data.roads){if(!close(road.x,road.z))continue;g.fillStyle=road.hx?'#d8c08b':'#82909b';if(road.roadX)g.fillRect(road.x-20,road.z-road.wideX/2,40,road.wideX);g.fillStyle=road.hz?'#d8c08b':'#82909b';if(road.roadZ)g.fillRect(road.x-road.wideZ/2,road.z-20,road.wideZ,40);}g.strokeStyle='#c1c2b9';g.lineCap='round';for(const a of data.ramps||[]){g.lineWidth=a.width;g.beginPath();g.moveTo(a.a.x,a.a.z);g.lineTo(a.b.x,a.b.z);g.stroke();}g.fillStyle='#366b96';for(const pond of data.ponds){if(!close(pond.x,pond.z))continue;g.beginPath();g.ellipse(pond.x,pond.z,pond.rx,pond.rz,0,0,Math.PI*2);g.fill();}for(const part of data.parts){if(!close(part.x,part.z)||!['house','garage','store','deck'].includes(part.kind))continue;g.fillStyle=part.kind==='deck'?'#98a2ae':'#48545a';g.fillRect(part.x-part.w/2,part.z-part.d/2,part.w,part.d);}}g.fillStyle='#366b96';g.fillRect(p.x-100,R1.z0,200,R1.z1-R1.z0);g.fillRect(R2.x0,p.z-100,R2.x1-R2.x0,200);g.fillStyle='#98a2ae';for(let i=Math.round(p.x/40)-3;i<=Math.round(p.x/40)+3;i++)g.fillRect(i*40-4.5,R1.z0,9,R1.z1-R1.z0);for(let j=Math.round(p.z/40)-3;j<=Math.round(p.z/40)+3;j++)g.fillRect(R2.x0,j*40-4.5,R2.x1-R2.x0,9);}

const cityCullFrustum=new THREE.Frustum(),cityCullMatrix=new THREE.Matrix4(),cityCullSphere=new THREE.Sphere(new THREE.Vector3(),66);
const cityCullBuckets=new Map(),cityCullLarge=[],cityCullVisible=new Set(),cityCullCell=160;let cityCullRadius=0;
function cityCullRegister(m,b){m.visible=false;m.updateMatrix();m.matrixAutoUpdate=false;scene.remove(m);const item={m,b};if(b.radius>260){cityCullLarge.push(item);return;}cityCullRadius=Math.max(cityCullRadius,b.radius);const k=Math.floor(b.center.x/cityCullCell)+','+Math.floor(b.center.z/cityCullCell);if(!cityCullBuckets.has(k))cityCullBuckets.set(k,[]);cityCullBuckets.get(k).push(item);}
for(const m of cityRenderChunks)cityCullRegister(m,m.geometry.boundingSphere);for(const m of cityInstanceGroups.values())cityCullRegister(m,new THREE.Sphere(m.userData.cityCenter,m.userData.cityRadius||66));
function cityCullChunks(cam){megaStream(cam);cam.updateMatrixWorld();cityCullFrustum.setFromProjectionMatrix(cityCullMatrix.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse));const next=new Set(),p=cam.position,r=cityViewDistance+cityCullRadius+12;const consider=({m,b})=>{if(p.distanceToSquared(b.center)<(cityViewDistance+b.radius+12)**2&&cityCullFrustum.intersectsSphere(b)){next.add(m);if(!cityCullVisible.has(m)){m.visible=true;scene.add(m);}}};for(let i=Math.floor((p.x-r)/cityCullCell);i<=Math.floor((p.x+r)/cityCullCell);i++)for(let j=Math.floor((p.z-r)/cityCullCell);j<=Math.floor((p.z+r)/cityCullCell);j++)for(const item of cityCullBuckets.get(i+','+j)||[])consider(item);for(const item of cityCullLarge)consider(item);for(const m of cityCullVisible)if(!next.has(m)){m.visible=false;scene.remove(m);}cityCullVisible.clear();for(const m of next)cityCullVisible.add(m);}

scene.add(sun.target);
const pedZ=()=>{let z;do{z=-300+Math.random()*600;}while(z>R1.z0-14&&z<R1.z1+14);return z;};
function pedSpot(){for(let i=0;i<100;i++){const x=(Math.floor(Math.random()*15)-7)*40+(Math.random()<.5?-1:1)*5.9,z=pedZ();if(x>R2.x0-3&&x<R2.x1+3)continue;let ok=true;for(let d=-7;d<=7;d+=2){if(Array.from(nearbyCity(x,z+d,.5)).some(b=>(b.bottom||0)<1.9&&circleBoxHit(x,z+d,.45,b))){ok=false;break;}}if(ok)return {x,z};}return{x:5.9,z:-12};}

// Articulated pedestrian rig. Distance-driven gait, rather than a timer-driven sliding pose.
function makeWalkingRig(T,color){
 const root=new T.Group(),torso=new T.Group();root.add(torso);
 const cloth=new T.MeshStandardMaterial({color}),pants=new T.MeshStandardMaterial({color:0x263348}),skin=new T.MeshStandardMaterial({color:0xe2b48c}),shoe=new T.MeshStandardMaterial({color:0x151d27}),hairMat=new T.MeshStandardMaterial({color:0x302722});
 const box=(parent,w,h,d,x,y,z,material)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m;};
 const joint=(parent,x,y,z)=>{const g=new T.Group();g.position.set(x,y,z);parent.add(g);return g;};
 box(torso,.68,.65,.38,0,1.15,0,cloth);box(torso,.57,.23,.36,0,.79,0,pants);
 const head=new T.Mesh(new T.SphereGeometry(.26,16,12),skin);head.position.set(0,1.72,0);head.castShadow=true;torso.add(head);
 const hair=new T.Mesh(new T.SphereGeometry(.265,12,8),hairMat);hair.scale.y=.48;hair.position.set(0,1.87,-.025);torso.add(hair);
 for(const x of [-.085,.085])box(torso,.045,.045,.025,x,1.75,.243,shoe);
 const hips=[],knees=[],ankles=[],shoulders=[],elbows=[];
 for(const side of [-1,1]){
  const hip=joint(torso,side*.18,.78,0),knee=joint(hip,0,-.36,0),ankle=joint(knee,0,-.34,0);
  box(hip,.24,.36,.25,0,-.18,0,pants);box(knee,.22,.34,.23,0,-.17,0,pants);box(ankle,.25,.13,.36,0,-.015,.065,shoe);
  const shoulder=joint(torso,side*.44,1.43,0),elbow=joint(shoulder,0,-.30,0);
  box(shoulder,.22,.29,.24,0,-.145,0,cloth);box(elbow,.18,.26,.20,0,-.13,0,skin);box(elbow,.23,.20,.23,0,-.30,.025,skin);
  hips.push(hip);knees.push(knee);ankles.push(ankle);shoulders.push(shoulder);elbows.push(elbow);
 }
 const held=new T.Group();elbows[1].add(held);held.position.set(0,-.30,.04);held.rotation.x=Math.PI/2;box(held,.13,.15,.46,0,.03,.19,shoe);box(held,.12,.19,.12,0,-.09,.05,shoe);held.visible=false;
 return {root,torso,hips,knees,ankles,shoulders,elbows,held,armed:false,shot:1,phase:0,blend:0,punch:1,hit:1};
}
function startWalkPunch(rig){rig.punch=0;rig.punchSide=1-(rig.punchSide??0);}
function stepWalkingRig(rig,dt,speed,ground=true){
 speed=Math.max(0,Math.min(8,speed||0));
 const running=Math.max(0,Math.min(1,(speed-3.4)/3.2));
 const moving=ground?Math.min(1,speed/.75):0;
 rig.blend+=(moving-rig.blend)*(1-Math.exp(-dt*24));if(!moving&&rig.blend<.015)rig.blend=0;
 if(speed>.04&&ground)rig.phase=(rig.phase+speed*dt*Math.PI*2/(1.75+running*.65))%(Math.PI*2);
 const gait=rig.blend*(.72+running*.40),phase=rig.phase;
 rig.punch=Math.min(1,rig.punch+dt/.46);rig.hit=Math.min(1,rig.hit+dt/.28);
 const punch=rig.punch<.24?0:rig.punch<.48?Math.sin((rig.punch-.24)/.24*Math.PI/2):Math.pow(Math.max(0,(1-rig.punch)/.52),1.2);
 const windup=rig.punch<.24?Math.sin(rig.punch/.24*Math.PI)*.62:0;const side=rig.punchSide??1,other=1-side,sign=side?1:-1;
 const recoil=Math.sin(rig.hit*Math.PI);
 rig.torso.position.y=ground?gait*.035*(1-Math.cos(phase*2)):0;
 rig.torso.rotation.set((ground?running*.09*gait:-.04)-recoil*.16, -sign*(punch*.42-windup*.32), Math.sin(phase)*gait*.035+recoil*.10);
 for(let i=0;i<2;i++){
  const angle=phase+i*Math.PI, swing=Math.sin(angle);
  const hip=ground?swing*gait*.80:(i===0?-.40:.24);
  const knee=ground?Math.max(0,-Math.cos(angle))*gait*.85:(i===0?.60:.30);
  rig.hips[i].rotation.x=hip;rig.knees[i].rotation.x=knee;rig.ankles[i].rotation.x=-hip-knee;
  rig.shoulders[i].rotation.set(ground?-swing*gait*.68:-.24,0,i===0?-.10:.10);
  rig.elbows[i].rotation.x=-.14-running*gait*.30;
 }
 // Local +Z is forward: negative X rotation extends the fist in front of the chest.
 rig.shoulders[side].rotation.x=rig.shoulders[side].rotation.x*(1-punch)-punch*1.53+windup;
 rig.shoulders[side].rotation.z=sign*(.10*(1-punch)-punch*.10);
 rig.elbows[side].rotation.x=rig.elbows[side].rotation.x*(1-punch)-punch*.10-windup*1.7;
 rig.shoulders[other].rotation.x-=punch*.48+windup*.6;
 rig.elbows[other].rotation.x-=punch*.85+windup*.7;
 rig.held.visible=!!rig.armed;rig.shot=Math.min(1,rig.shot+dt/.22);
 if(rig.armed){rig.shoulders[1].rotation.set(-1.43-Math.sin(rig.shot*Math.PI)*.17,0,.02);rig.elbows[1].rotation.x=-.14;rig.shoulders[0].rotation.x=-.78;rig.elbows[0].rotation.x=-.5;}

}
const walkRig=makeWalkingRig(THREE,0x2379cf),player=walkRig.root;scene.add(player);
player.position.set(0,0,-6);
let yaw=0,vertical=0,carVertical=0,onGround=true,inCar=null,carSpeed=0,hits=0,clock=new THREE.Clock(),messageTimer=0;window.FRED_CAR_IS_DRIVING=()=>!!inCar;
let carAirVy=0,carAirborne=false,carSpin=0,carFlightTimer=0,crashes=0;const launchV=new THREE.Vector3();let knockback=0;let policeGrace=0;let walkVel=new THREE.Vector3(),walkPush=new THREE.Vector3(),walkSpeed=0,walkFacing=0,walkJumpHeld=false;let carPunchSend=null,carPeerTick=null;let meleeCooldown=0,pendingPunch=0;const KNOCK_MAX=700;let split=false,type1=0,carSlip=0,boostE=100,launches=0,doomed=false,lastGh=0,deadT=0,smokeT=0,safeT=0,camShake=0,flash=0;const safeP={x:0,z:-6,ry:0,h:0};
const carTypes=[
 {n:'Standaard',cost:0,max:17,acc:18,col:null,s:1,dur:100,smooth:62,power:58,weight:1.00,desc:'Betrouwbare starter'},
 {n:'Sportauto',cost:750,max:29,acc:31,col:0xe8222e,s:.85,dur:82,smooth:88,power:92,weight:.78,desc:'Extreem snel en licht'},
 {n:'Muscle Car',cost:1200,max:24,acc:28,col:0x6b36d9,s:1.08,dur:112,smooth:68,power:88,weight:1.15,desc:'Veel motorkracht en stevig'},
 {n:'SUV',cost:1600,max:21,acc:23,col:0x3d4a5a,s:1.28,dur:145,smooth:58,power:70,weight:1.55,desc:'Zwaar en stabiel'},
 {n:'Supercar',cost:3000,max:34,acc:36,col:0x19b7a5,s:.92,dur:76,smooth:96,power:100,weight:.72,desc:'De snelste, maar licht'},
 {n:'Monster Truck',cost:2200,max:19,acc:21,col:0xe59d21,s:1.55,dur:175,smooth:45,power:78,weight:2.20,desc:'Enorm zwaar en moeilijk te lanceren'},
 {n:'Tank',cost:4500,max:15,acc:16,col:0x516044,s:1.35,dur:260,smooth:45,power:92,weight:2.2,desc:'Zwaar pantservoertuig (bestuurbaar, geen schietfunctie)'}
];
let own={1:[1,0,0,0,0,0,0],2:[1,0,0,0,0,0,0]};

const kc=c=>split?c:({ArrowUp:'KeyW',ArrowDown:'KeyS',ArrowLeft:'KeyA',ArrowRight:'KeyD'}[c]||c);
const cars=[];
function roundedCityBox(w,h,d,r,taper=0){const geo=new THREE.BoxGeometry(w,h,d,4,4,6),p=geo.attributes.position,n=geo.attributes.normal;const hx=w/2-r,hy=h/2-r,hz=d/2-r;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),cx=Math.max(-hx,Math.min(hx,x)),cy=Math.max(-hy,Math.min(hy,y)),cz=Math.max(-hz,Math.min(hz,z));const vx=x-cx,vy=y-cy,vz=z-cz,l=Math.hypot(vx,vy,vz)||1;const yy=cy+vy*r/l,f=1-taper*(yy/h+.5);p.setXYZ(i,(cx+vx*r/l)*f,yy,(cz+vz*r/l)*f);n.setXYZ(i,vx/l,vy/l,vz/l);}p.needsUpdate=n.needsUpdate=true;geo.computeBoundingSphere();return geo;}
const cityBodyGeo=roundedCityBox(2,.75,4,.13),cityCabinGeo=roundedCityBox(1.55,.7,1.9,.12,.17),cityTyreGeo=new THREE.CylinderGeometry(.38,.38,.2,24),cityRimGeo=new THREE.CylinderGeometry(.24,.24,.025,20),cityHubGeo=new THREE.CylinderGeometry(.085,.085,.035,12),cityRimMat=mat(0xb3b6b9,.33),cityHubMat=mat(0x42484e,.4);
function cityPaint(c){return new THREE.MeshStandardMaterial({color:c,roughness:.36,metalness:.18});}
function makeCar(x,z,color){
 const g=new THREE.Group();scene.add(g);g.position.set(x,.72,z);
 const base=new THREE.Mesh(cityBodyGeo,cityPaint(color));base.castShadow=true;base.receiveShadow=true;g.add(base);
 const cabin=new THREE.Mesh(cityCabinGeo,mats.glass);cabin.position.set(0,.68,-.1);cabin.castShadow=true;g.add(cabin);
 for(let sx of [-1,1])for(let sz of [-1,1]){
  let wh=new THREE.Mesh(cityTyreGeo,mats.dark);wh.rotation.z=Math.PI/2;wh.position.set(sx*.98,-.28,sz*1.25);g.add(wh);if(!cityLowGraphics){const rim=new THREE.Mesh(cityRimGeo,cityRimMat);rim.position.y=-sx*.112;wh.add(rim);const hub=new THREE.Mesh(cityHubGeo,cityHubMat);hub.position.y=-sx*.13;wh.add(hub);}
 }
 // Visual additions follow the original body/cabin/wheel indices.
 const details=new THREE.Group();g.add(details);g.userData.roadDetails=details;
 const trim=mat(0x242931,.45),silver=mat(0xa6acb2,.35),headlight=new THREE.MeshStandardMaterial({color:0xfff5dc,emissive:0xffe6aa,emissiveIntensity:.3}),tail=new THREE.MeshStandardMaterial({color:0xb72d34,emissive:0xff2323,emissiveIntensity:.3});
 const part=(w,h,d,x,y,z,m)=>{const a=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);a.position.set(x,y,z);details.add(a);return a;};
 for(const x of [-.65,.65]){part(.48,.16,.07,x,.11,2.025,headlight);part(.48,.16,.07,x,.11,-2.025,tail);}
 part(1.05,.17,.08,0,-.08,2.03,trim);part(.49,.15,.06,0,-.08,-2.04,silver);part(1.78,.13,.12,0,-.26,2.03,trim);part(1.78,.13,.12,0,-.26,-2.03,trim);
 for(const x of [-.79,.79]){part(.05,.46,.065,x,.66,-.13,trim);part(.18,.12,.17,x*1.17,.54,.48,trim);part(.035,.07,.29,x*1.28,.19,-.34,silver);}
 g.userData.headlight=headlight;g.userData.taillight=tail;
 cars.push({g,speed:2+Math.random()*3,dir:Math.random()<.5?-1:1,player:false});
 return g;
}
const carColors=[0xd83d36,0x287bc0,0xe5bd32,0x3e9d65,0x292d36,0xe5e5df,0xe78332];
const laneRoads=[-7,-6,-5,-4,-3,-2,-1,1,2,3,4,5,6,7];
for(let i=0;i<29;i++){const k=laneRoads[i%laneRoads.length],lane=(i%2?1:-1)*2.05,axis=i%3===0?'x':'z',road=k*40+lane,pos=-300+Math.random()*600;makeCar(axis==='x'?pos:road,axis==='x'?road:pos,carColors[i%carColors.length]);const d=cars[cars.length-1];d.dir=(lane>0?1:-1)*(axis==='x'?1:-1);d.axis=axis;d.g.rotation.y=axis==='x'?d.dir*Math.PI/2:d.dir>0?0:Math.PI;d.traffic=true;d.trafficIndex=i;}
const police=[];
const chaseHeli=new THREE.Group(),chaseRotor=new THREE.Group();scene.add(chaseHeli);chaseHeli.visible=false;function heliPart(w,h,d,x,y,z,c,parent=chaseHeli){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);parent.add(m);return m;}heliPart(2.4,1.7,4.1,0,0,0,0x293d55);heliPart(1.9,1.1,1.1,0,.2,1.65,0x7ab5d0);heliPart(.4,.55,4,0,.05,-3.3,0x293d55);heliPart(.25,1.3,1.1,0,.6,-5,0x293d55);chaseHeli.add(chaseRotor);chaseRotor.position.y=1.1;heliPart(8,.08,.23,0,0,0,0x192a38,chaseRotor);heliPart(.23,.08,8,0,0,0,0x192a38,chaseRotor);

let carLobbyPoliceOff=false,carRoomPoliceOff=null,carRunPoliceOff=false,carRoomHost=false,carRoomStarted=false,carPoliceRequest=null;
const carPoliceChoice=document.getElementById('carPoliceChoice'),carPoliceHint=document.getElementById('carPoliceHint');
function renderCarPoliceChoice(){
 const inRoom=carRoomPoliceOff!==null,off=inRoom?carRoomPoliceOff:carLobbyPoliceOff;
 carPoliceChoice.textContent=off?'🚫 Zonder politie · AAN':'🚓 Met politie · AAN';
 carPoliceChoice.setAttribute('aria-pressed',String(off));
 carPoliceChoice.style.background=off?'#20533d':'#233b54';
 carPoliceChoice.disabled=inRoom&&(!carRoomHost||carRoomStarted);
 carPoliceHint.textContent=inRoom?(carRoomStarted?'Politie-instelling van dit potje.':carRoomHost?'Jij kiest voor iedereen in de kamer.':'De host kiest de politie-instelling.'):'Tik om '+(off?'met':'zonder')+' politie te spelen.';
 document.getElementById('play').disabled=inRoom;document.getElementById('playClassic').disabled=inRoom;document.getElementById('play2').disabled=inRoom;
}
carPoliceChoice.onclick=()=>{if(carRoomPoliceOff!==null){if(carRoomHost&&!carRoomStarted)carPoliceRequest?.(!carRoomPoliceOff);}else{carLobbyPoliceOff=!carLobbyPoliceOff;renderCarPoliceChoice();}};
function policeDisabled(){return carRunPoliceOff||(window.FRED_OWNER_AUTHORIZED===true&&window.FRED_ADMIN?.gta?.noPolice===true);}
let policeWasDisabled=false;
function syncPoliceState(){
 const off=policeDisabled();
 if(off){
  policeTimer=0;policeSpawnCount=1;
  for(const c of police.concat(blocks)){if(c.player)continue;c.g.visible=false;hideOfficer(c);c.v=0;c.stuck=0;c.cool=0;}
 }else if(policeWasDisabled){
  policeTimer=0;policeSpawnCount=1;
  for(const c of blocks){if(!c.player)c.g.visible=true;}
 }
 policeWasDisabled=off;
 return off;
}
function makePolice(){
 const g=makeCar(0,-120,0xe9edf2); g.children[0].material=mat(0xf1f3f5); 
 const stripe=new THREE.Mesh(new THREE.BoxGeometry(2.02,.18,2.2),mat(0x172d57));stripe.position.set(0,.12,0);g.add(stripe);
 const bar=new THREE.Mesh(new THREE.BoxGeometry(1.0,.16,.35),new THREE.MeshStandardMaterial({color:0xe52d3a,emissive:0x550000}));bar.position.set(0,1.12,-.1);g.add(bar);
 const data=cars[cars.length-1];data.bar=bar;data.police=true;data.speed=0;data.player=false;data.g.visible=false;police.push(data);return data;
}
for(let i=0;i<4;i++)makePolice();
// pedestrians
const peds=[];
const pedColors=[0xe7a63c,0x42a5a0,0xb45b72,0x6c8bd2,0xd7d0bc,0x68a64e];
for(let i=0;i<26;i++){
 const rig=makeWalkingRig(THREE,pedColors[i%pedColors.length]),g=rig.root;scene.add(g);g.visible=false;g.scale.setScalar(.91+(i%7)*.025);peds.push({g,rig,phase:i*1.7,dir:1,down:0,home:0,axis:'z',speed:1.1});
}
// Reuse a small pool of nearby pedestrians rather than spreading them over the entire map.
let crowdTimer=0;
function crowdSpawn(p,center){
 for(let n=0;n<64;n++){
  const axis=n%2?'x':'z',cross=axis==='x'?'z':'x',q=new THREE.Vector3();
  const road=Math.round((center[cross]+(Math.random()-.5)*68)/40)*40;q[cross]=road+(Math.random()<.5?-1:1)*(Math.abs(road%200)<.1?7.3:5.9);
  q[axis]=center[axis]+(Math.random()-.5)*72;
  q.y=baseHeight(q);
  const d=Math.hypot(q.x-center.x,q.z-center.z);
  if(d<9||d>44||cityBlocked(q,.42,0)||inWater(q)||onRamp(q))continue;
  if(peds.some(o=>o!==p&&o.g.visible&&o.g.position.distanceToSquared(q)<5))continue;
  const ahead=q.clone();ahead[axis]+=2;if(cityBlocked(ahead,.42,0)||inWater(ahead))continue;
  p.g.position.copy(q);p.g.rotation.set(0,0,0);p.g.visible=true;p.axis=axis;p.home=q[axis];p.dir=Math.random()<.5?-1:1;p.speed=.95+Math.random()*.55;p.down=0;p.fly=0;p.mood="calm";p.moodTime=0;p.health=100;p.recoil=0;p.attack=0;p.attackHit=false;p.cooldown=0;return true;
 }
 return false;
}
function alarmCrowd(pos,radius,except=null){for(const p of peds){if(p===except||p.cop||!p.g.visible||p.down>0||p.g.position.distanceToSquared(pos)>radius*radius)continue;p.mood='fear';p.moodTime=6+Math.random()*5;}}
function reactCivilianHit(p,forward){if(p.cop){p.down=1.2;p.fly=0;p.g.rotation.z=1.2;return;}p.health=Math.max(0,(p.health??100)-25);p.recoil=.32;p.mood=p.health<=25||Math.random()<.60?'fear':'angry';p.moodTime=10;p.cooldown=.65;const q=p.g.position.clone().addScaledVector(forward,.30);if(!cityBlocked(q,.38,0)&&!inWater(q))p.g.position.copy(q);if(!p.health){p.down=3;p.fly=0;}alarmCrowd(p.g.position,9,p);}
function civilianDamage(){if(inCar||gameOver)return;footHP=Math.max(0,footHP-8);walkRig.hit=0;say('Voetganger slaat terug! '+footHP+' HP');if(!footHP){footHP=100;player.position.copy(safeCityPosition(new THREE.Vector3(0,0,-6),.48,0,safeP));walkPush.set(0,0,0);walkVel.set(0,0,0);vertical=0;onGround=true;say('Opnieuw gestart · wapens behouden');}}
function crowdTick(dt,center){
 crowdTimer-=dt;
 if(crowdTimer<=0){crowdTimer=.45;const limit=Math.max(2,Math.round((cityFrameAvg>1/30||cityLowGraphics?10:26)*regionDensity(center.x,center.z)));
  const civilians=peds.filter(p=>!p.cop);
  civilians.forEach((p,i)=>{if(i>=limit){if(!p.g.visible||p.g.position.distanceToSquared(center)>52*52)p.g.visible=false;return;}if(!p.g.visible||p.g.position.distanceToSquared(center)>65*65){p.g.visible=false;crowdSpawn(p,center);}});
 }
 for(const p of peds){if(p.cop||!p.g.visible)continue;
  if(p.down>0){p.down-=dt;p.g.rotation.z=1.35;if(p.fly>0&&p.fv){p.fly-=dt;const q=p.g.position.clone().addScaledVector(p.fv,dt);q.y=p.g.position.y;if(!cityBlocked(q,.38,0)&&!inWater(q))p.g.position.copy(q);}if(p.down<=0){p.g.visible=false;crowdSpawn(p,center);}continue;}
  p.moodTime=Math.max(0,(p.moodTime||0)-dt);if(!p.moodTime)p.mood='calm';if(p.mood==='angry'&&inCar)p.mood='fear';
  p.recoil=Math.max(0,(p.recoil||0)-dt);p.cooldown=Math.max(0,(p.cooldown||0)-dt);p.attack=Math.max(0,(p.attack||0)-dt);
  const next=p.g.position.clone(),dx=player.position.x-p.g.position.x,dz=player.position.z-p.g.position.z,dist=Math.hypot(dx,dz);let pace=p.speed,heading=p.axis==='z'?(p.dir>0?0:Math.PI):(p.dir>0?Math.PI/2:-Math.PI/2);
  if(p.mood==='fear'||p.mood==='angry'){const danger=inCar?center:player.position;const angle=Math.atan2(danger.x-p.g.position.x,danger.z-p.g.position.z);heading=angle+(p.mood==='fear'?Math.PI:0);pace=p.mood==='fear'?3.8:dist>1.3?2.45:0;if(p.recoil>0)pace=0;
   if(p.mood==='angry'&&!inCar&&dist<1.6&&!p.cooldown&&npcSight(p.g.position,player.position)){p.attack=.42;p.cooldown=1.15;}if(p.attack>0&&p.attack<=.22&&!p.attackHit){p.attackHit=true;if(!inCar&&dist<1.8&&npcSight(p.g.position,player.position))civilianDamage();}if(!p.attack)p.attackHit=false;
  }
  if(p.mood==='calm'){const cross=p.axis==='x'?'z':'x',line=Math.round(next[p.axis]/40)*40,road=Math.round(next[cross]/40)*40,site=citySignals.get(p.axis==='x'?signalKey(line,road):signalKey(road,line));const d=(line-next[p.axis])*p.dir;if(site&&d>=7.1&&d<8.5&&signalPhase(site,p.axis,Date.now()/1000)!=='green')pace=0;const ahead=peds.some(o=>o!==p&&o.g.visible&&o.down<=0&&Math.abs(o.g.position[cross]-next[cross])<.65&&(o.g.position[p.axis]-next[p.axis])*p.dir>0&&(o.g.position[p.axis]-next[p.axis])*p.dir<1.1);if(ahead)pace=0;}
  next.x+=Math.sin(heading)*pace*dt;next.z+=Math.cos(heading)*pace*dt;next.y=baseHeight(next);
  const moved=!cityBlocked(next,.35,0)&&!inWater(next)&&!onRamp(next);
  if(moved)p.g.position.copy(next);else if(p.mood==='calm')p.dir*=-1;else{const q=p.g.position.clone();q.x+=Math.cos(heading)*pace*dt;q.z-=Math.sin(heading)*pace*dt;q.y=baseHeight(q);if(!cityBlocked(q,.35,0)&&!inWater(q))p.g.position.copy(q);}
  if(p.mood==='calm'&&Math.abs(p.g.position[p.axis]-p.home)>16)p.dir=-Math.sign(p.g.position[p.axis]-p.home);
  p.g.rotation.y+=Math.atan2(Math.sin(heading-p.g.rotation.y),Math.cos(heading-p.g.rotation.y))*(1-Math.exp(-dt*12));p.g.rotation.z=p.recoil*.55;
  stepWalkingRig(p.rig,dt,moved?pace:0);if(p.mood==='angry'){p.rig.shoulders[0].rotation.x=-.8;p.rig.shoulders[1].rotation.x=-.9-(p.attack>0?Math.sin(p.attack/.42*Math.PI)*.65:0);}

 }
}
function policeOfficer(cop){
 if(cop.officer)return cop.officer;
 const rig=makeWalkingRig(THREE,0x243f72);rig.root.visible=false;scene.add(rig.root);
 const p={g:rig.root,rig,cop,down:0,fly:0,foot:false,wait:0};cop.officer=p;peds.push(p);return p;
}
function hideOfficer(cop){const p=cop.officer;if(p){p.g.visible=false;p.foot=false;p.down=0;p.wait=0;}}
function npcSight(pos,target){const a=pos.clone();a.y+=1;const d=target.clone().sub(pos);d.y=0;const len=d.length();return len<.1||carTrace(a,d.normalize(),len)>=len-.35;}
function officerTick(cop,target,dt,playerOnFoot){
 let p=cop.officer;
 const distance=cop.g.position.distanceTo(target);
 if(p?.foot){
  if(!playerOnFoot||distance>38){hideOfficer(cop);return false;}
  if(p.down>0){p.down-=dt;p.g.rotation.z=1.35;stepWalkingRig(p.rig,dt,0);if(p.down<=0){hideOfficer(cop);cop.stuck=3;}return true;}
  const d=target.clone().sub(p.g.position);d.y=0;const len=d.length();
  if(len>.1)p.g.rotation.y=Math.atan2(d.x,d.z);
  const step=Math.min(Math.max(0,len-1.15),dt*3.1),old=p.g.position.clone();
  if(step>0){d.normalize();sweepCity(p.g.position,d.x*step,d.z*step,(q,prev)=>collidesWorld(q,.38,null,prev)||inWater(q)||Math.abs(groundHeightAt(q,0)-q.y)>.6);p.g.position.y=groundHeightAt(p.g.position,0);}
  const moved=Math.hypot(p.g.position.x-old.x,p.g.position.z-old.z);stepWalkingRig(p.rig,dt,dt>0?moved/dt:0);
  p.wait=moved<.005&&len>2?p.wait+dt:0;
  if(p.wait>4){hideOfficer(cop);cop.stuck=3;}
  return true;
 }
 if(!playerOnFoot||distance>20||distance<2.8||(!npcSight(cop.g.position,target)&&cop.stuck<.8))return false;
 // Stop beside the player and leave the car via a clear side, not through its body.
 for(const side of [1,-1]){
  const q=cop.g.position.clone();q.x+=Math.cos(cop.g.rotation.y)*side*3.1;q.z-=Math.sin(cop.g.rotation.y)*side*3.1;q.y=groundHeightAt(q,0);
  if(cityBlocked(q,.42,0)||inWater(q)||collidesWorld(q,.42))continue;
  p=policeOfficer(cop);p.g.position.copy(q);p.g.rotation.set(0,Math.atan2(target.x-q.x,target.z-q.z),0);p.g.visible=true;p.foot=true;p.down=0;p.wait=0;p.rig.blend=0;p.rig.punch=1;cop.v=0;return true;
 }
 return false;
}
const keys={};
let carFlyActive=false;
const p2Walk={active:false,vel:new THREE.Vector3(),yaw:0,onGround:true,vy:0,attackCooldown:0};
// Mission state and objects used by the render/update loop.
let cash=0, damage=0, carrying=false, jobActive=true, gameOver=false, missionTime=0, policeTimer=0, policeSpawnCount=1;
const cityLife=FredCarLife,heatState={heat:0,quiet:0,phase:"clear",delay:0,age:0,last:null},heatState2={heat:0,quiet:0,phase:"clear",delay:0,age:0,last:null};let bankCash=0,cityJob=null,cityJobCount=0,cityWanted=0,cityCaught=0;try{const saved=JSON.parse(localStorage.getItem('fredCityLife')||'{}'),garage=JSON.parse(localStorage.getItem('fredGarage')||'{}');bankCash=Math.max(0,Number(garage.bank??saved.bank)||0);cityJobCount=Math.max(0,Math.floor(Number(garage.cityJobs??saved.jobs)||0));}catch{}
function saveCityLife(){try{localStorage.setItem('fredCityLife',JSON.stringify({bank:bankCash,jobs:cityJobCount}));}catch{}}
function resetPursuit(h){Object.assign(h,{heat:0,quiet:0,phase:'clear',delay:0,age:0,last:null,carrying:false});}
function reportCrime(h,n,pos){h.heat=Math.min(10,h.heat+n);h.last={x:pos.x,y:pos.y,z:pos.z};h.quiet=0;if(h.phase==='clear'){h.phase='report';h.delay=11+Math.random()*5;}else if(h.phase==='search'){h.phase='chase';} }
function raiseCityHeat(n){if(!policeDisabled())reportCrime(heatState,n,(inCar?inCar.g:player).position);}
function pursuitTick(h,dt,{disabled,carrying,seen,pos}){if(disabled){resetPursuit(h);return 0;}if(!h.heat&&h.phase!=='clear')resetPursuit(h);if(carrying&&!h.carrying)reportCrime(h,1.5,pos);h.carrying=carrying;if(h.phase==='clear')return 0;
 if(h.phase==='report'){h.delay-=dt;if(h.delay<=0){h.phase='search';h.quiet=0;h.age=0;}}
 else {h.age+=dt;if(seen){h.last={x:pos.x,y:pos.y,z:pos.z};h.quiet=0;h.phase='chase';}else{h.quiet+=dt;if(h.quiet>3)h.phase='search';const limit=22+Math.ceil(h.heat/2)*5;if(h.quiet>=limit){resetPursuit(h);h.carrying=carrying;return 0;}}}
 return Math.max(1,Math.min(5,Math.ceil(h.heat/2)));}
function pursuitLabel(h,w){if(!w)return '☆☆☆☆☆';const stars='★'.repeat(w)+'☆'.repeat(5-w);return stars+(h.phase==='report'?' · Melding '+Math.ceil(Math.max(0,h.delay))+'s':h.phase==='search'?' · Zoekactie '+Math.ceil(Math.max(0,22+Math.ceil(h.heat/2)*5-h.quiet))+'s':' · Achtervolging');}

try{const saved=JSON.parse(localStorage.getItem('fredGarage')||'null');if(saved&&Number.isFinite(saved.cash))cash=saved.cash;if(saved&&Array.isArray(saved.own1))own[1]=carTypes.map((_,i)=>saved.own1[i]?1:0);}catch(e){}
const carInventory={};let carEquipped='',footHP=100,carShotAt=-Infinity,carShotSend=null,carMapPeers=new Map();
try{const inv=JSON.parse(localStorage.getItem('fredGarage')||'{}').footWeapons||{};for(const id of Object.keys(FredCarWeapons.weapons))if(Number.isFinite(inv[id])&&inv[id]>=0)carInventory[id]=Math.min(999,Math.floor(inv[id]));}catch{}
const tuning=FredCarGarage;let tuningProfiles={},driftRun=0,driftBest=0,dayClock=0;
try{const old=JSON.parse(localStorage.getItem('fredCarTune')||'{}'),saved=JSON.parse(localStorage.getItem('fredGarage')||'{}');for(let n=0;n<carTypes.length;n++)tuningProfiles[n]=tuning.normalize(saved.tuning?.[n]??old);driftBest=Number(localStorage.getItem('fredDriftBest'))||0;if(Number.isInteger(saved.type1)&&own[1][saved.type1])type1=saved.type1;}catch{}
for(let n=0;n<carTypes.length;n++)tuningProfiles[n]??=tuning.normalize();
let tune=tuningProfiles[type1];
function saveTune(){try{localStorage.setItem('fredDriftBest',String(driftBest));}catch{}saveGarage();}
function saveGarage(){try{localStorage.setItem('fredGarage',JSON.stringify({cash,own1:own[1],type1,footWeapons:carInventory,tuning:tuningProfiles,bank:bankCash,cityJobs:cityJobCount}));}catch(e){}}
function applyTunedLook(car,n){if(!car?.g)return;const T=carTypes[n],g=car.g;updateTankLook(g,n===6);g.scale.setScalar(T.s);const cabin=g.children[1];if(cabin){const shape=[[1,1,1],[1,.65,.82],[1,.88,.92],[1.04,1.22,1.05],[.94,.56,.78],[1.03,1.12,.93],[1,1,1]][n]||[1,1,1];cabin.scale.set(...shape);}if(g.userData.roadDetails)g.userData.roadDetails.visible=n!==6;const base=g.children[0];if(base?.material?.color){if(!g.userData.originalColor)g.userData.originalColor=base.material.color.clone();if(tuningProfiles[n].color)base.material.color.set(tuningProfiles[n].color);else if(T.col!==null)base.material.color.setHex(T.col);else base.material.color.copy(g.userData.originalColor);}}
function updateShop(){const el=document.getElementById('shopCash');if(el)el.textContent=Math.floor(cash);const grid=document.getElementById('carShopGrid');if(!grid)return;grid.innerHTML=carTypes.map((T,i)=>{const owned=!!own[1][i]||!!window.FRED_ADMIN?.gta?.unlock,selected=type1===i;return `<div class="car-card ${owned?'owned':''} ${selected?'selected':''}"><h2>${T.n}</h2><div class="car-price">${T.cost?'$'+T.cost:'Gratis'} ${owned?'· BEZIT':''}</div><div style="color:#aebbd0;font-size:13px">${T.desc}</div><div class="car-stat"><div class="car-stat-top"><span>⚡ Snelheid</span><b>${T.max}/34</b></div><div class="car-bar"><i style="width:${T.max/34*100}%"></i></div></div><div class="car-stat"><div class="car-stat-top"><span>💪 Kracht</span><b>${T.power}/100</b></div><div class="car-bar"><i style="width:${T.power}%"></i></div></div><div class="car-stat"><div class="car-stat-top"><span>⚖️ Gewicht</span><b>${Math.round(T.weight*100)}%</b></div><div class="car-bar"><i style="width:${Math.min(100,T.weight/2.2*100)}%"></i></div></div><div class="car-stat"><div class="car-stat-top"><span>🛡️ Schadebestendigheid</span><b>${T.dur}/175</b></div><div class="car-bar"><i style="width:${T.dur/175*100}%"></i></div></div><div class="car-stat"><div class="car-stat-top"><span>🛞 Soepelheid</span><b>${T.smooth}/100</b></div><div class="car-bar"><i style="width:${T.smooth}%"></i></div></div><button data-car="${i}">${selected?'Geselecteerd':owned?'Selecteer auto':'Koop voor $'+T.cost}</button></div>`}).join('');grid.querySelectorAll('button').forEach(b=>b.onclick=()=>{buyCar(+b.dataset.car,1);updateShop();});}
updateShop();
function toggleShop(){const o=document.getElementById('shopOverlay');if(!o)return;o.classList.toggle('open');if(o.classList.contains('open')){updateShop();say('Shop geopend — druk B om te sluiten');}else{say('Shop gesloten');}}
const shopClose=document.getElementById('shopClose');if(shopClose)shopClose.addEventListener('click',toggleShop);
const robber=new THREE.Group();
const robberBody=new THREE.Mesh(new THREE.BoxGeometry(.75,1.15,.5),mat(0x252b35)); robberBody.position.y=.85; robber.add(robberBody);
const robberHead=new THREE.Mesh(new THREE.SphereGeometry(.27,14,10),mat(0xb98261)); robberHead.position.y=1.62; robber.add(robberHead);
const robberHood=new THREE.Mesh(new THREE.SphereGeometry(.29,14,8),mat(0x171b22)); robberHood.scale.y=.55; robberHood.position.y=1.78; robber.add(robberHood);
function makeThiefBeacon(){
 const label=document.createElement('canvas');label.width=256;label.height=96;
 const ctx=label.getContext('2d');ctx.fillStyle='#171d28';ctx.fillRect(8,4,240,64);ctx.strokeStyle='#ffdd46';ctx.lineWidth=5;ctx.strokeRect(8,4,240,64);
 ctx.fillStyle='#ffdd46';ctx.font='bold 43px Arial';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('DIEF',128,36);
 ctx.beginPath();ctx.moveTo(107,67);ctx.lineTo(149,67);ctx.lineTo(128,91);ctx.closePath();ctx.fill();
 const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(label),transparent:true,depthTest:false,depthWrite:false}));
 sprite.scale.set(6,2.25,1);sprite.position.set(0,4.4,0);sprite.renderOrder=10;return sprite;
}
robber.add(makeThiefBeacon());
robber.position.set(40,0,40); scene.add(robber);
const robberMarker=new THREE.Mesh(new THREE.TorusGeometry(2,.14,8,24),new THREE.MeshBasicMaterial({color:0xffd52e}));
robberMarker.rotation.x=Math.PI/2; robberMarker.position.set(40,.25,40); scene.add(robberMarker);
const safehouse=new THREE.Group();
const safePad=new THREE.Mesh(new THREE.CylinderGeometry(4,4,.22,32),new THREE.MeshStandardMaterial({color:0x20b85a,emissive:0x073d1c})); safePad.position.y=.08; safehouse.add(safePad); safehouse.position.set(-40,.15,-40); scene.add(safehouse);
const safeRing=new THREE.Mesh(new THREE.TorusGeometry(4.2,.18,8,32),new THREE.MeshBasicMaterial({color:0x62ff91})); safeRing.rotation.x=Math.PI/2; safeRing.position.set(-40,.35,-40); scene.add(safeRing);
// 3D missiepijlen: wijzen altijd naar de huidige overvaller of diens schuilplaats.
function makeMissionArrow(color){
 const g=new THREE.Group();
 // Duidelijke, echte 3D pijl: rechte steel + grote punt, horizontaal gericht naar het doel.
 const glowMat=new THREE.MeshBasicMaterial({color,transparent:true,opacity:.22,depthWrite:false});
 const coreMat=new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:2.8,metalness:.2,roughness:.2});
 const shaft=new THREE.Mesh(new THREE.BoxGeometry(3.0,.28,.28),coreMat);
 shaft.position.x=-.65; g.add(shaft);
 const head=new THREE.Mesh(new THREE.ConeGeometry(.82,1.45,4),coreMat);
 head.rotation.z=-Math.PI/2; head.position.x=1.55; g.add(head);
 const glow=new THREE.Mesh(new THREE.BoxGeometry(3.35,.42,.42),glowMat);
 glow.position.x=-.65; g.add(glow);
 const halo=new THREE.Mesh(new THREE.TorusGeometry(1.05,.06,8,32),glowMat);
 halo.rotation.x=Math.PI/2; halo.position.y=-.9; g.add(halo);
 g.userData.arrowColor=color;g.userData.baseY=0;scene.add(g); return g;
}
const missionArrow=makeMissionArrow(0xffd52e), safeArrow=makeMissionArrow(0x62ff91);
const missionArrow2=makeMissionArrow(0x42c8ff), safeArrow2=makeMissionArrow(0x62d4ff);
missionArrow.visible=safeArrow.visible=missionArrow2.visible=safeArrow2.visible=false;
function pointArrow(arrow,from,target,visible=true){
 if(!arrow)return; arrow.visible=visible; if(!visible)return;
 arrow.position.set(from.x,from.y+4.2,from.z);
 const d=new THREE.Vector3(target.x-from.x,0,target.z-from.z);
 if(d.lengthSq()<.001){arrow.visible=false;return;}
 d.normalize(); arrow.rotation.y=Math.atan2(-d.z,d.x);
}
function missionSpotClear(x,z){
 const p={x,y:0,z};
 return !nearWater(p,7)&&!onRamp(p)&&!Array.from(nearbyCity(x,z,5)).some(b=>circleBoxHit(x,z,5,b))
  &&!blocks.some(c=>Math.hypot(x-c.g.position.x,z-c.g.position.z)<9);
}
function randomMissionSpot(existing,near=null){
 if(near){for(let n=0;n<100;n++){const a=Math.random()*Math.PI*2,r=64+Math.random()*180,x=Math.round((near.x+Math.sin(a)*r)/40)*40,z=Math.round((near.z+Math.cos(a)*r)/40)*40;if(Math.hypot(x,z)<22||Math.abs(x)>MAP_LIMIT-25||Math.abs(z)>MAP_LIMIT-25||existing&&Math.hypot(x-existing.x,z-existing.z)<55||!missionSpotClear(x,z))continue;if(!FredMegaWorld.roadPresent(Math.round(x/40),Math.round(z/40),'x')&&!FredMegaWorld.roadPresent(Math.round(x/40),Math.round(z/40),'z'))continue;return {x,z};}}
 if(near&&Math.max(Math.abs(near.x),Math.abs(near.z))>3200){for(let n=0;n<120;n++){const x=Math.round((near.x+(Math.random()-.5)*420)/40)*40,z=Math.round((near.z+(Math.random()-.5)*420)/40)*40;if(Math.abs(x)>MAP_LIMIT-25||Math.abs(z)>MAP_LIMIT-25||existing&&Math.hypot(x-existing.x,z-existing.z)<55||!missionSpotClear(x,z))continue;return {x,z};}}
 const candidates=[];
 for(let k=-WORLD_GRID+1;k<WORLD_GRID;k++)for(let m=-WORLD_GRID+1;m<WORLD_GRID;m++){
  const x=k*40,z=m*40;
  if(Math.hypot(x,z)<22||!missionSpotClear(x,z))continue;
  if(existing&&Math.hypot(x-existing.x,z-existing.z)<55)continue;
  candidates.push({x,z});
 }
 if(!candidates.length)throw new Error('Geen vrije missielocatie gevonden');
 const close=near?candidates.filter(p=>Math.hypot(p.x-near.x,p.z-near.z)<=100):[];
 const pool=close.length?close:candidates;
 return pool[Math.floor(Math.random()*pool.length)];
}
function randomizeMission1(){
 const r=randomMissionSpot(null,(inCar?inCar.g:player).position), h=randomMissionSpot(r,r);
 robber.position.set(r.x,terrainHeight(r.x,r.z)+0,r.z); robberMarker.position.set(r.x,terrainHeight(r.x,r.z)+0.25,r.z);
 safehouse.position.set(h.x,terrainHeight(h.x,h.z)+0.15,h.z); safeRing.position.set(h.x,terrainHeight(h.x,h.z)+0.35,h.z);
}
function randomizeMission2(){
 const r=randomMissionSpot(null,p2.car.g.position), h=randomMissionSpot(r,r);
 robber2.position.set(r.x,terrainHeight(r.x,r.z)+0,r.z); marker2.position.set(r.x,terrainHeight(r.x,r.z)+0.25,r.z);
 safe2.position.set(h.x,terrainHeight(h.x,h.z)+0.15,h.z); ring2.position.set(h.x,terrainHeight(h.x,h.z)+0.35,h.z);
}
function updateMissionDistance(id,from,to,loaded,carName){
 const d=Math.round(Math.hypot(to.x-from.x,to.z-from.z));
 const text=(loaded?'Schuilplaats':'Dief (volg de pijl)')+' · '+d+' m ['+carName+']';
 const node=document.getElementById(id);if(node.textContent!==text)node.textContent=text;
}
function updateMissionArrows(){
 const bob=.35+Math.sin(performance.now()*.006)*.25;
 const from=(inCar?inCar.g:player).position;
 pointArrow(missionArrow,from,robber.position,!carrying);
 pointArrow(safeArrow,from,safehouse.position,carrying);
 updateMissionDistance('objective',from,carrying?safehouse.position:robber.position,carrying,carTypes[type1].n);
 if(split && p2.car.g.visible){
  pointArrow(missionArrow2,p2.car.g.position,p2.rb.position,!p2.carrying);
  pointArrow(safeArrow2,p2.car.g.position,p2.sh.position,p2.carrying);
  updateMissionDistance('objective2',p2.car.g.position,p2.carrying?p2.sh.position:p2.rb.position,p2.carrying,carTypes[p2.type].n);
 }else{missionArrow2.visible=safeArrow2.visible=false;}
 [missionArrow,safeArrow,missionArrow2,safeArrow2].forEach(a=>{if(a.visible){a.position.y+=bob; a.rotation.z=0;}});
}

const coins=[];
for(let i=0;i<12;i++){const coin=new THREE.Mesh(new THREE.TorusGeometry(.42,.12,8,16),new THREE.MeshStandardMaterial({color:0xffd34e,emissive:0x5a3900,metalness:.55,roughness:.3}));coin.rotation.x=Math.PI/2;coin.position.set((Math.random()-.5)*260,.7,(Math.random()-.5)*260);scene.add(coin);coins.push(coin);}
  const robber2=robber.clone(),marker2=robberMarker.clone(),safe2=safehouse.clone(),ring2=safeRing.clone();
  marker2.material=new THREE.MeshBasicMaterial({color:0x42c8ff});ring2.material=new THREE.MeshBasicMaterial({color:0x62d4ff});
  safe2.children[0].material=new THREE.MeshStandardMaterial({color:0x2d8cf0,emissive:0x0a2a55});
  robber2.position.set(-40,0,40);marker2.position.set(-40,.25,40);safe2.position.set(40,.15,-40);ring2.position.set(40,.35,-40);
  [robber2,marker2,safe2,ring2].forEach(o=>{o.visible=false;scene.add(o);});
  makeCar(0,-14,0x2d8cf0);const p2car=cars[cars.length-1];p2car.player=true;p2car.speed=0;p2car.g.visible=false;
  const p2={hits:0,boost:100,slip:0,knockback:0,launches:0,doomed:false,gh:0,dead:0,smokeT:0,safeT:0,safe:{x:0,z:-14,ry:0,h:0},car:p2car,speed:0,vy:0,air:false,spin:0,ft:0,v:new THREE.Vector3(),policeGrace:0,cash:0,damage:0,carrying:false,mt:0,type:0,crashes:0,mtimer:0,rb:robber2,mk:marker2,sh:safe2,ring:ring2};
  const blocks=[];
  function makeRoadblock(x,z){for(const sd of [-1,1]){const d=makePolice();police.pop();d.g.position.set(x+sd*2.3,.72,z);d.g.rotation.y=Math.PI/2;d.g.visible=true;d.static=true;blocks.push(d);}}
  for(let i=0;i<9;i++){const k=[-3,-2,-1,1,2,3][Math.floor(Math.random()*6)],m=Math.floor(Math.random()*7)-3;makeRoadblock(k*40,m*40+13);}
  inCar=cars[0];inCar.player=true;inCar.personal=true;inCar.parked=false;applyTunedLook(inCar,type1);inCar.g.position.set(0,.72,-6);inCar.g.rotation.y=0;player.visible=false;
  function updateMissionHud(){
    document.getElementById('cash').textContent=cash;
    document.getElementById('objective').textContent=carrying?'Breng de overvaller naar het groene safehouse!':'Rijd naar de overvaller (gele markering)';
    document.getElementById('objective').textContent+=' ['+carTypes[type1].n+']';
    document.getElementById('shopCash').textContent=Math.floor(cash);
    document.getElementById('damageFill').style.width=damage+'%';
    document.getElementById('damageText').textContent=Math.round(damage)+'%';
    document.getElementById('knockFill').style.width=Math.min(100,knockback/KNOCK_MAX*100)+'%';
    document.getElementById('knockText').textContent=Math.round(knockback)+'%';
    document.getElementById('damageFill').style.background=damage>70?'#ed4545':damage>40?'#f0a52d':'#62d36f';
  }
  function resetRun(){
    footHP=100;pendingPunch=0;resetPursuit(heatState);resetPursuit(heatState2);cityCaught=cityWanted=0;cityJob=null;damage=0;knockback=0;carrying=false;carFlyActive=false;jobActive=true;gameOver=false;missionTime=0;policeTimer=0;policeSpawnCount=1;hits=0;crashes=0;carAirborne=false;carFlightTimer=0;carAirVy=0;launchV.set(0,0,0);carSlip=0;boostE=100;launches=0;doomed=false;deadT=0;lastGh=0;
    if(inCar){inCar.player=false;inCar.parked=true;}inCar=cars[0];inCar.player=true;inCar.personal=true;inCar.parked=false;applyTunedLook(inCar,type1);player.visible=false;walkVel.set(0,0,0);walkPush.set(0,0,0);walkSpeed=0;inCar.g.position.set(0,.72,-6);inCar.g.rotation.y=0;inCar.g.rotation.x=0;inCar.g.rotation.z=0;carSpeed=0;carAirVy=0;carAirborne=false;
    randomizeMission1();
    robberMarker.visible=true;robber.visible=true;safehouse.visible=true;safeRing.visible=true;coins.forEach(c=>c.visible=true);missionArrow.visible=true;safeArrow.visible=false;
    police.forEach((p,i)=>{p.g.position.set(i?5:-5,.72,-120-i*12);p.g.visible=false;hideOfficer(p);});crowdTimer=0;for(const p of peds)if(!p.cop)p.g.visible=false;
    document.getElementById('gameOver').style.display='none';updateMissionHud();say('Pak de overvaller op!');
  }
  document.getElementById('restartGame').addEventListener('click',resetRun);
  randomizeMission1();
  updateMissionHud();
  addEventListener('keydown',e=>{
 if(!document.getElementById('gta').classList.contains('active')||e.target?.closest?.('input,textarea,select')||document.getElementById('fredAdminOverlay')?.getAttribute('aria-hidden')==='false')return;
 if(carDialog?.open)return;
 if(started&&!e.repeat&&e.code==='KeyJ'){openCityActivities();return;}
 if(started&&!e.repeat&&e.code==='KeyN'){openCarMap();return;}
 if(started&&!e.repeat&&e.code==='KeyG'){if(inCar)openTuningGarage();else openCarGunshop();return;}
 if(started&&!e.repeat&&e.code==='KeyQ'&&!inCar){cycleCarWeapon();return;}
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();
 if(e.code==='KeyB'){
  if(!e.repeat && started && document.getElementById('gta').classList.contains('active')) toggleShop();
  return;
 }
 if(e.code==='KeyE'){
  if(!e.repeat && started && document.getElementById('gta').classList.contains('active')) toggleCar();
  return;
 }
 if(e.code==='KeyF'){
  if(!e.repeat && started && document.getElementById('gta').classList.contains('active')) carFootAction();
  return;
 }
 if(e.code==='Numpad0'){
  if(!e.repeat && started && split && document.getElementById('gta').classList.contains('active')) punchPlayer2();
  return;
 }
 if(split&&e.code==='Enter')e.preventDefault();
 if(!e.repeat&&started&&e.target.tagName!=='INPUT'&&document.getElementById('gta').classList.contains('active')){
  const m=/^Digit(\d)$/.exec(e.code);if(m){const n=+m[1];if(window.FRED_ADMIN?.gta?.fly&&inCar&&(n===1||n===2)){}else if(n>=1&&n<=6)buyCar(n-1,1);else if(split&&n>=7&&n<=9)buyCar(n-7,2);}}
 keys[kc(e.code)]=true;
});
addEventListener('keyup',e=>{keys[kc(e.code)]=false;});
function captureCarPointer(){if(matchMedia('(pointer:coarse)').matches)return;try{const p=canvas.requestPointerLock?.();p?.catch?.(()=>{});}catch(e){}}
let cityOrbit=0,cityOrbitTime=0;let mouseDown=false;canvas.addEventListener('click',()=>{if(carDialog?.open)return;if(document.pointerLockElement===canvas&&!inCar)carFootAction();else if(document.pointerLockElement!==canvas&&!split)captureCarPointer();});
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&inCar){cityOrbit-=e.movementX*.003;cityOrbitTime=1.6;}if(document.pointerLockElement===canvas&&!inCar){yaw-=e.movementX*.0025;if(walkSpeed<.1&&walkRig.punch>=1){walkFacing=yaw;player.rotation.y=yaw;}}});
addEventListener('fred-touch-look',e=>{if(e.detail.mode==='car'&&started&&inCar){cityOrbit-=e.detail.dx*.005;cityOrbitTime=1.6;}if(e.detail.mode==='car'&&started&&!inCar){yaw-=e.detail.dx*.005;if(walkSpeed<.1&&walkRig.punch>=1){walkFacing=yaw;player.rotation.y=yaw;}}});
addEventListener('blur',()=>{for(const key in keys)keys[key]=false;});
function say(t){document.getElementById('message').textContent=t;messageTimer=1.7;}
function toggleCar(){
 pendingPunch=0;if(carAirborne||deadT>0)return;if(inCar&&Math.abs(carSpeed)>2.5){say('Rem af om uit te stappen.');return;}
 if(!inCar){let best=null,bd=5;for(const c of cars){if(c===p2.car||!c.g.visible||c.police)continue;let d=c.g.position.distanceTo(player.position);if(d<bd){bd=d;best=c;}}
 if(best){inCar=best;best.player=true;best.parked=false;if(best.traffic&&!best.personal)raiseCityHeat(2);best.personal=true;applyTunedLook(best,type1);damage=best.savedDamage||0;updateMissionHud();carSpeed=0;carSlip=0;best.cool=0;lastGh=groundHeightAt(best.g.position);player.visible=false;walkVel.set(0,0,0);walkPush.set(0,0,0);walkSpeed=0;walkRig.punch=1;say('Je bent ingestapt!');}else say('Ga dichter bij een auto staan en druk E.');}
 else{const exitCar=inCar;player.visible=true;const side=new THREE.Vector3(Math.cos(exitCar.g.rotation.y),0,-Math.sin(exitCar.g.rotation.y));let exit=null;for(const sign of [1,-1]){const q=exitCar.g.position.clone().addScaledVector(side,sign*(carRadius(type1)+1));q.y=groundHeightAt(q,CAR_CLEARANCE);if(!cityBlocked(q,.48,0)&&!inWater(q)){exit=q;break;}}if(!exit){say("Geen ruimte om uit te stappen.");player.visible=false;return;}player.position.copy(exit);vertical=0;onGround=true;yaw=exitCar.g.rotation.y;walkFacing=yaw;player.rotation.y=yaw;walkVel.set(0,0,0);walkPush.set(0,0,0);walkSpeed=0;walkRig.phase=0;walkRig.blend=0;walkRig.punch=1;walkRig.hit=1;walkJumpHeld=!!keys.Space;exitCar.savedDamage=damage;exitCar.player=false;exitCar.parked=true;exitCar.personal=true;inCar=null;carFlyActive=false;carSpeed=0;carSlip=0;policeGrace=1.8;say('Je bent uitgestapt.');}
}
function punchPlayer2(){
 if(!split||p2.attackCooldown>0||p2.air)return;
 p2.attackCooldown=.45;
 const g=p2.car.g;const forward=new THREE.Vector3(Math.sin(g.rotation.y),0,Math.cos(g.rotation.y));
 const d=player.position.clone().sub(g.position);d.y=0;const len=d.length();
 if(player.visible&&len<2.7&&d.normalize().dot(forward)>.05){walkPush.copy(forward).multiplyScalar(4);walkRig.hit=0;say2('👊 Speler 1 geraakt!');}
 else say2('👊 Mis!');
}
function punchPlayer1(){
 if(!started||!document.getElementById('gta').classList.contains('active')||inCar||meleeCooldown>0)return;
 if(window.FRED_ADMIN?.gta?.rpg){
  const forward=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));let tx=player.position.x+forward.x*5,tz=player.position.z+forward.z*5;
  for(const p of peds){if(!p.g.visible)continue;const d=Math.hypot(p.g.position.x-tx,p.g.position.z-tz);if(d<5){p.down=2;p.fly=1.2;p.fv=forward.clone().multiplyScalar(16);p.fv.y=7;}}
  if(split&&p2.car.g.visible&&Math.hypot(p2.car.g.position.x-tx,p2.car.g.position.z-tz)<5){p2.damage=Math.min(100,p2.damage+12);p2.v.copy(forward).multiplyScalar(14);p2.vy=7;p2.air=true;p2.ft=0;updateHud2();}
  boom(tx,.8,tz);say('💥 RPG!');meleeCooldown=.8;return;
 }
 meleeCooldown=.49;
 startWalkPunch(walkRig);player.rotation.y=walkFacing;carPunchSend?.(walkFacing);pendingPunch=.20;
}
function resolveWalkPunch(){if(inCar||!started||gameOver)return;
 const forward=new THREE.Vector3(Math.sin(walkFacing),0,Math.cos(walkFacing));
 let best=null,bestD=1.85;
 for(const p of peds){if(!p.g.visible||p.down>0||Math.abs(p.g.position.y-player.position.y)>1.05)continue;const d=p.g.position.clone().sub(player.position);d.y=0;const len=d.length();if(len<bestD&&len>.05&&d.normalize().dot(forward)>.15&&npcSight(player.position,p.g.position)){best=p;bestD=len;}}
 if(split&&p2.car.g.visible){const d=p2.car.g.position.clone().sub(player.position);d.y=0;const len=d.length();if(len<bestD&&len>.05&&d.normalize().dot(forward)>.05){best={g:p2.car.g,isP2:true};bestD=len;}}
 if(best){const target=best.g;if(best.isP2){p2.damage=Math.min(100,p2.damage+1);p2.v.copy(forward).multiplyScalar(7);p2.vy=3;p2.air=true;p2.ft=0;say('👊 Speler 2 geraakt!');updateHud2();}else{raiseCityHeat(1.5);reactCivilianHit(best,forward);say(best.cop?'Agent geraakt!':'👊 Klap!');}}else say('👊 Mis!');
}
function circleBoxHit(x,z,r,b){
 const px=Math.max(b.x-b.w/2,Math.min(x,b.x+b.w/2));
 const pz=Math.max(b.z-b.d/2,Math.min(z,b.z+b.d/2));
 return (x-px)*(x-px)+(z-pz)*(z-pz)<r*r;
}
// Swept collision, with local spatial lookup and independent axes for wall sliding.
const CAR_GRAVITY=9.81, CAR_CLEARANCE=.72;
function rampLocal(rp,pos){const dx=pos.x-rp.x,dz=pos.z-rp.z,c=Math.cos(rp.rot),si=Math.sin(rp.rot);return {x:dx*c-dz*si,z:dx*si+dz*c};}
function onRamp(pos){for(const rp of ramps){if(rp.base&&pos.y<rp.base-.25)continue;const l=rampLocal(rp,pos);if(Math.abs(l.x)<=rp.width/2&&Math.abs(l.z)<=rp.length/2)return {height:rp.base+Math.max(0,Math.min(rp.rise,(l.z+rp.length/2)*rp.rise/rp.length)),ramp:rp};}return null;}
function cityBlocked(pos,r,offset,previous=pos){
 if(!Number.isFinite(pos.x)||!Number.isFinite(pos.z)||!Number.isFinite(pos.y)||Math.abs(pos.x)>MAP_LIMIT-r||Math.abs(pos.z)>MAP_LIMIT-r)return true;
 const bottom=pos.y-offset,top=bottom+(offset?1.95:1.9);
 for(const b of nearbyCity(pos.x,pos.z,r))if(bottom<b.h-.12&&top>(b.bottom||0)+.03&&circleBoxHit(pos.x,pos.z,r,b)){if(b.driveDeck&&bottom>=b.h-.85&&onRamp(previous))continue;if((b.bottom||0)<bottom+.12&&b.h-bottom<=(offset?.34:.24))continue;return true;}
 for(const rp of ramps){const l=rampLocal(rp,pos),old=rampLocal(rp,previous);if(Math.abs(l.x)>rp.width/2+r||Math.abs(l.z)>rp.length/2+r)continue;
  if(top<=rp.base+.03)continue;const surface=rp.base+Math.max(0,Math.min(rp.rise,(l.z+rp.length/2)*rp.rise/rp.length));
  // Only climb from the front or while already on the slope, not through its side or back.
  const inside=Math.abs(l.x)<=rp.width/2&&Math.abs(l.z)<=rp.length/2;
  const oldInside=Math.abs(old.x)<=rp.width/2&&Math.abs(old.z)<=rp.length/2;
  if(inside&&(oldInside||old.z<=-rp.length/2+.35)&&surface<=bottom+.7)continue;
  if(surface>bottom+.35&&top>0&&(!oldInside||!inside&&Math.abs(l.x)>rp.width/2))return true;
 }
 return false;
}
function collidesWorld(pos,r=.85,ignoreCar=null,previous=pos){
 if(cityBlocked(pos,r,ignoreCar?CAR_CLEARANCE:0,previous))return true;
 for(const c of cars){if(c===ignoreCar||c.player||!c.g.visible||(c.police&&policeDisabled()))continue;const dx=pos.x-c.g.position.x,dz=pos.z-c.g.position.z;if(Math.abs(pos.y-c.g.position.y)<2&&Math.abs(dx)<1.65+r&&Math.abs(dz)<2.55+r){const oldX=previous.x-c.g.position.x,oldZ=previous.z-c.g.position.z;if(Math.abs(oldX)<1.65+r&&Math.abs(oldZ)<2.55+r&&dx*dx+dz*dz>oldX*oldX+oldZ*oldZ+.0001)continue;return true;}}return false;
}
function collidesBuildings(pos,r=2.2){return cityBlocked(pos,r,CAR_CLEARANCE);}
function baseHeight(pos){const ramp=onRamp(pos);return Math.max(terrainHeight(pos.x,pos.z),ramp?ramp.height:0,onBridge(pos.x,pos.z)?.45:0);}
function groundHeightAt(pos,offset=CAR_CLEARANCE,prevBottom=pos.y-offset){
 let h=baseHeight(pos);for(const b of nearbyCity(pos.x,pos.z,0)){if(Math.abs(pos.x-b.x)<=b.w/2&&Math.abs(pos.z-b.z)<=b.d/2&&prevBottom>=b.h-(offset?.34:.24))h=Math.max(h,b.h);}return h;
}
function followGroundStep(next,old){if(onRamp(next)||onRamp(old))return;const h=baseHeight(next),delta=h+CAR_CLEARANCE-old.y;if(Math.abs(delta)<=.35)next.y=h+CAR_CLEARANCE;}
function settleGroundStep(pos,old){const h=groundHeightAt(pos,CAR_CLEARANCE,old.y-CAR_CLEARANCE),delta=h+CAR_CLEARANCE-pos.y;if(delta>=0&&delta<=.35)pos.y=h+CAR_CLEARANCE;}
function sweepCity(pos,dx,dz,blocked,grounded=false){
 const count=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.28)),sx=dx/count,sz=dz/count;
 let hitX=false,hitZ=false;for(let j=0;j<count;j++){const old=pos.clone(),next=pos.clone();next.x+=sx;next.z+=sz;
  if(grounded)followGroundStep(next,old);if(!blocked(next,old)){pos.copy(next);if(grounded)settleGroundStep(pos,old);continue;}
  next.copy(pos);next.x+=sx;if(grounded)followGroundStep(next,pos);if(sx&&!blocked(next,pos)){const prev=pos.clone();pos.copy(next);if(grounded)settleGroundStep(pos,prev);}else if(sx)hitX=true;
  next.copy(pos);next.z+=sz;if(grounded)followGroundStep(next,pos);if(sz&&!blocked(next,pos)){const prev=pos.clone();pos.copy(next);if(grounded)settleGroundStep(pos,prev);}else if(sz)hitZ=true;
 }return {hitX,hitZ,hit:hitX||hitZ};
}
function carRadius(type){return 1.28*carTypes[type].s;}
function vehicleBlocked(pos,type,yaw,previous=pos){const r=carRadius(type);if(cityBlocked(pos,r,CAR_CLEARANCE,previous))return true;const length=carTypes[type].s*1.04,bottom=pos.y-CAR_CLEARANCE,top=bottom+1.6;for(const sign of [-1,1]){const x=pos.x+Math.sin(yaw)*length*sign,z=pos.z+Math.cos(yaw)*length*sign;if(Math.abs(x)>MAP_LIMIT-r*.77||Math.abs(z)>MAP_LIMIT-r*.77)return true;for(const b of nearbyCity(x,z,r*.77)){if(b.h-bottom>.35&&top>(b.bottom||0)+.03&&circleBoxHit(x,z,r*.77,b)&&!(b.driveDeck&&onRamp(previous)))return true;}}return false;}

function rampExitVelocity(oldRamp,vx,vz,pos){if(!oldRamp)return 0;const rp=oldRamp.ramp,l=rampLocal(rp,pos),along=vx*Math.sin(rp.rot)+vz*Math.cos(rp.rot);return l.z>=rp.length/2-.08&&Math.abs(l.x)<=rp.width/2+.1&&along>0?along*rp.rise/rp.length:0;}
function steerFlight(g,v,steer,throttle,dt,spin){
 // Steer the nose and gently redirect momentum; no new upwards impulse.
 const turn=steer*1.35*dt;g.rotation.y+=turn;
 const ang=steer*.85*dt,c=Math.cos(ang),si=Math.sin(ang),x=v.x,z=v.z;v.x=x*c+z*si;v.z=z*c-x*si;
 g.rotation.order='YXZ';g.rotation.x+=(-throttle*.38-g.rotation.x)*Math.min(1,dt*4);g.rotation.z+=(-steer*.25-g.rotation.z)*Math.min(1,dt*4);
 if(spin){g.rotation.x+=spin*dt*.30;g.rotation.z+=spin*dt*.25;}
}
function airCityStep(g,v,vy,dt,r){
 const n=Math.max(1,Math.ceil(Math.max(Math.hypot(v.x,v.z)*dt,Math.abs(vy)*dt)/.28)),step=dt/n;
 for(let j=0;j<n;j++){const oldBottom=g.position.y-CAR_CLEARANCE;const oldVy=vy;vy-=CAR_GRAVITY*step;const y=g.position.y+(oldVy+vy)*.5*step;
  // Keep the old vertical clearance for descending horizontal motion, then catch the roof crossing.
  if(vy>0){const up=g.position.clone();up.y=y;if(!cityBlocked(up,r,CAR_CLEARANCE,g.position))g.position.y=y;else vy=0;}
  const hit=sweepCity(g.position,v.x*step,v.z*step,(q,p)=>cityBlocked(q,r,CAR_CLEARANCE,p));if(hit.hitX)v.x=0;if(hit.hitZ)v.z=0;
  if(vy<=0){const floor=groundHeightAt(g.position,CAR_CLEARANCE,oldBottom);if(y<=floor+CAR_CLEARANCE){g.position.y=floor+CAR_CLEARANCE;return {vy,landed:true,floor};}g.position.y=y;}
 }return {vy,landed:false};
}
function safeCityPosition(pos,r,offset,backup){
 const clear=q=>!cityBlocked(q,r,offset)&&!inWater(q)&&!onRamp(q);
 for(let rad=0;rad<=24;rad+=2)for(let k=0;k<(rad?16:1);k++){const a=k*Math.PI/8,q=pos.clone();q.x+=Math.cos(a)*rad;q.z+=Math.sin(a)*rad;q.y=offset+baseHeight(q);if(clear(q))return q;}
 const q=pos.clone();q.set(backup.x,offset+(backup.h||0),backup.z);if(clear(q))return q;return q.set(0,offset,-10);
}
function vehicleSafe(pos,type,yaw,backup,minMove=0){
 const r=carRadius(type),clear=(q,a)=>!vehicleBlocked(q,type,a)&&!nearWater(q,2.5)&&!onRamp(q)&&!cars.some(c=>c.g.visible&&c.g.position!==pos&&Math.abs(c.g.position.y-q.y)<2&&Math.hypot(c.g.position.x-q.x,c.g.position.z-q.z)<r+1.6);
 const origins=[pos, new THREE.Vector3(backup.x,backup.h+CAR_CLEARANCE,backup.z),new THREE.Vector3(0,CAR_CLEARANCE,-10)];
 for(const origin of origins)for(let radius=0;radius<=32;radius+=2)for(let k=0;k<(radius?16:1);k++){const a=k*Math.PI/8,q=origin.clone();q.x+=Math.cos(a)*radius;q.z+=Math.sin(a)*radius;q.y=CAR_CLEARANCE+baseHeight(q);if(Math.hypot(q.x-pos.x,q.z-pos.z)<minMove)continue;for(const angle of [yaw,backup.ry,0,Math.PI/2])if(Number.isFinite(angle)&&clear(q,angle))return {pos:q,yaw:angle};}return null;
}
function recoverVehicle(car,type,backup,minMove=0){const g=car.g,found=vehicleSafe(g.position,type,g.rotation.y,backup,minMove);if(!found)return false;g.position.copy(found.pos);g.rotation.set(0,found.yaw,0);car.steer=0;car.stuckDrive=0;return true;}
function stuckDriveTick(car,dt,throttle,hit,travel){car.stuckDrive=throttle&&hit&&travel<.025?(car.stuckDrive||0)+dt:0;return car.stuckDrive>3.2;}
function safeSteerVehicle(g,type,turn){const old=g.rotation.y;g.rotation.y+=turn;if(vehicleBlocked(g.position,type,g.rotation.y)&&!vehicleBlocked(g.position,type,old))g.rotation.y=old;}
function bumpMessage(t){say(t);}
// ---------- gedeeld (niet per speler) ----------
const fx=[],fxGeo={s:new THREE.SphereGeometry(1,6,5),b:new THREE.BoxGeometry(1,1,1)},fxMat={fire:new THREE.MeshBasicMaterial({color:0xff7a1a}),yel:new THREE.MeshBasicMaterial({color:0xffd34d}),smoke:new THREE.MeshBasicMaterial({color:0x3a3d42}),gray:new THREE.MeshBasicMaterial({color:0xd5d8dc}),water:new THREE.MeshBasicMaterial({color:0xbfe6ff})};
function spawnFx(kind,m,x,y,z,vx,vy,vz,life,size,grav){if(fx.length>(cityFrameAvg>1/35?55:110))return;const o=new THREE.Mesh(fxGeo[kind],fxMat[m]);o.position.set(x,y,z);o.scale.setScalar(size);scene.add(o);fx.push({o,vx,vy,vz,life,max:life,size,grav});}
function updateFx(dt){for(let i=fx.length-1;i>=0;i--){const f=fx[i];f.life-=dt;if(f.life<=0){scene.remove(f.o);fx.splice(i,1);continue;}f.vy-=f.grav*dt;f.o.position.x+=f.vx*dt;f.o.position.y+=f.vy*dt;f.o.position.z+=f.vz*dt;f.o.scale.setScalar(Math.max(.01,f.size*(f.life/f.max)));}}
function boom(x,y,z){flash=.85;camShake=1;
 for(let i=0;i<16;i++){const a=Math.random()*6.28,u=Math.random()*9;spawnFx('s',i%3?'fire':'yel',x,y+.6,z,Math.cos(a)*u,3+Math.random()*9,Math.sin(a)*u,.8+Math.random()*.5,1.4+Math.random()*1.8,10);}
 for(let i=0;i<12;i++){const a=Math.random()*6.28,u=2+Math.random()*5;spawnFx('s','smoke',x,y+1,z,Math.cos(a)*u,3+Math.random()*5,Math.sin(a)*u,1.8,1.8,-2);}
 for(let i=0;i<10;i++){const a=Math.random()*6.28,u=4+Math.random()*9;spawnFx('b','smoke',x,y+.6,z,Math.cos(a)*u,6+Math.random()*10,Math.sin(a)*u,1.4,.5,26);}}
function dust(p){for(let i=0;i<7;i++){const a=Math.random()*6.28;spawnFx('s','gray',p.x,p.y-.4,p.z,Math.cos(a)*4,1.5+Math.random()*2,Math.sin(a)*4,.55,.6,-1);}}
function flames(g){if(g.userData.fl)return g.userData.fl;const fl=new THREE.Group();
 for(const sx of[-.55,.55]){const c=new THREE.Mesh(new THREE.ConeGeometry(.28,1.8,8),new THREE.MeshBasicMaterial({color:0x58b8ff}));c.rotation.x=-Math.PI/2;c.position.set(sx,.45,-2.9);fl.add(c);
  const c2=new THREE.Mesh(new THREE.ConeGeometry(.16,1.3,8),new THREE.MeshBasicMaterial({color:0xffe07a}));c2.rotation.x=-Math.PI/2;c2.position.set(sx,.45,-2.55);fl.add(c2);}
 fl.visible=false;g.add(fl);g.userData.fl=fl;return fl;}
function flyCar(dt,steer,throttle){
 const g=inCar.g;steerFlight(g,launchV,steer,throttle,dt,carSpin);const step=airCityStep(g,launchV,carAirVy,dt,carRadius(type1));carAirVy=step.vy;
 if(!step.landed)return;if(inWater(g.position)){drown1();return;}lastGh=step.floor;if(doomed){explode1();return;}
 const impact=-carAirVy;if(impact>13){damage=Math.min(100,damage+impact*.035*(1-.12*tune.armor));updateMissionHud();}dust(g.position);
 carAirborne=false;carFlightTimer=0;carAirVy=0;carSpeed=Math.max(-6,Math.min(carTypes[type1].max*1.12+14,launchV.x*Math.sin(g.rotation.y)+launchV.z*Math.cos(g.rotation.y)));carSlip=0;launchV.set(0,0,0);g.rotation.x=g.rotation.z=0;policeGrace=1.8;
}
function roadImpact(g,c,type,speed){
 const dx=g.position.x-c.g.position.x,dz=g.position.z-c.g.position.z,dist=Math.hypot(dx,dz),radius=c.police?3.5:3;
 if(dist>=radius||Math.abs(g.position.y-c.g.position.y)>1.8)return null;
 const away=dist>.01?{x:dx/dist,z:dz/dist}:{x:-Math.sin(g.rotation.y),z:-Math.cos(g.rotation.y)};
 const result=cityLife.roadImpact(speed,carTypes[type].weight,carTypes[type].dur,dist,radius);
 sweepCity(g.position,away.x*result.push,away.z*result.push,(q,p)=>vehicleBlocked(q,type,g.rotation.y,p),true);
 c.cool=.38;return result;
}
function hitCarsCheck(g){
 if(g.position.y>lastGh+3)return;
 for(const c of cars){if(c===inCar||!c.g.visible||c.cool>0||(c.police&&(policeDisabled()||policeGrace>0)))continue;
 const r=roadImpact(g,c,type1,carSpeed);if(!r)continue;carSpeed=r.speed;carSlip*=.2;
 if(r.damage>.15){damage=Math.min(100,damage+r.damage*(1-.12*tune.armor));knockback=Math.min(KNOCK_MAX,knockback+r.damage);camShake=Math.min(.48,r.damage*.04);crashes++;updateMissionHud();say(c.police?'Politie geraakt!':'Botsing!');}break;
 }
}
function explode1(){const g=inCar.g;boom(g.position.x,g.position.y,g.position.z);g.visible=false;deadT=3.2;carAirborne=false;carSpeed=0;carSlip=0;doomed=false;launches=0;launchV.set(0,0,0);
 if(carrying){carrying=false;robber.visible=true;}say('BOEM! Je auto is ontploft!');updateMissionHud();}
function respawn1(){const g=inCar.g;g.visible=true;g.rotation.set(0,safeP.ry,0);g.position.copy(safeCityPosition(g.position.clone().set(safeP.x,.72+safeP.h,safeP.z),carRadius(type1),CAR_CLEARANCE,safeP));lastGh=groundHeightAt(g.position);damage=0;boostE=100;carSpeed=0;carSlip=0;carAirVy=0;carAirborne=false;launchV.set(0,0,0);say('Nieuwe auto! Ga door!');updateMissionHud();}
function drown1(){const g=inCar.g;for(let i=0;i<22;i++)spawnFx('s','water',g.position.x+(Math.random()-.5)*2,.4,g.position.z+(Math.random()-.5)*2,(Math.random()-.5)*6,6+Math.random()*7,(Math.random()-.5)*6,1,.45,22);
 g.rotation.set(0,safeP.ry,0);g.position.copy(safeCityPosition(g.position.clone().set(safeP.x,.72+safeP.h,safeP.z),carRadius(type1),CAR_CLEARANCE,safeP));lastGh=groundHeightAt(g.position);carAirborne=false;carFlightTimer=0;carAirVy=0;launchV.set(0,0,0);knockback=0;carSpeed=0;carSlip=0;doomed=false;say('PLONS! In het water... terug naar de laatste veilige plek');}

function flyCar2(dt,steer,throttle){
 const g=p2.car.g;steerFlight(g,p2.v,steer,throttle,dt,p2.spin);const step=airCityStep(g,p2.v,p2.vy,dt,carRadius(p2.type));p2.vy=step.vy;
 if(!step.landed)return;if(inWater(g.position)){drown2();return;}p2.gh=step.floor;if(p2.doomed){explode2();return;}
 const impact=-p2.vy;if(impact>13){p2.damage=Math.min(100,p2.damage+impact*.035);updateHud2();}dust(g.position);
 p2.air=false;p2.ft=0;p2.vy=0;p2.speed=Math.max(-6,Math.min(carTypes[p2.type].max*1.12+14,p2.v.x*Math.sin(g.rotation.y)+p2.v.z*Math.cos(g.rotation.y)));p2.slip=0;p2.v.set(0,0,0);g.rotation.x=g.rotation.z=0;p2.policeGrace=1.8;
}
function hitCarsCheck2(g){
 if(g.position.y>p2.gh+3)return;
 for(const c of cars){if(c===p2.car||!c.g.visible||c.cool>0||(c.police&&(policeDisabled()||p2.policeGrace>0)))continue;
 const r=roadImpact(g,c,p2.type,p2.speed);if(!r)continue;p2.speed=r.speed;p2.slip*=.2;
 if(r.damage>.15){p2.damage=Math.min(100,p2.damage+r.damage);p2.knockback=Math.min(KNOCK_MAX,p2.knockback+r.damage);p2.crashes++;updateHud2();say2('Botsing!');}break;
 }
}
function explode2(){const g=p2.car.g;boom(g.position.x,g.position.y,g.position.z);g.visible=false;p2.dead=3.2;p2.air=false;p2.speed=0;p2.slip=0;p2.doomed=false;p2.launches=0;p2.v.set(0,0,0);
 if(p2.carrying){p2.carrying=false;p2.rb.visible=true;}say2('BOEM! Je auto is ontploft!');updateHud2();}
function respawn2(){const g=p2.car.g;g.visible=true;g.rotation.set(0,p2.safe.ry,0);g.position.copy(safeCityPosition(g.position.clone().set(p2.safe.x,.72+p2.safe.h,p2.safe.z),carRadius(p2.type),CAR_CLEARANCE,p2.safe));p2.gh=groundHeightAt(g.position);p2.damage=0;p2.knockback=0;p2.boost=100;p2.speed=0;p2.slip=0;p2.vy=0;p2.air=false;p2.v.set(0,0,0);say2('Nieuwe auto! Ga door!');updateHud2();}
function drown2(){const g=p2.car.g;for(let i=0;i<22;i++)spawnFx('s','water',g.position.x+(Math.random()-.5)*2,.4,g.position.z+(Math.random()-.5)*2,(Math.random()-.5)*6,6+Math.random()*7,(Math.random()-.5)*6,1,.45,22);
 g.rotation.set(0,p2.safe.ry,0);g.position.copy(safeCityPosition(g.position.clone().set(p2.safe.x,.72+p2.safe.h,p2.safe.z),carRadius(p2.type),CAR_CLEARANCE,p2.safe));p2.gh=groundHeightAt(g.position);p2.air=false;p2.ft=0;p2.vy=0;p2.v.set(0,0,0);p2.speed=0;p2.slip=0;p2.doomed=false;say2('PLONS! In het water... terug naar de laatste veilige plek');}

function say2(t){document.getElementById('message2').textContent=t;p2.mtimer=1.7;}
function updateHud2(){const $=i=>document.getElementById(i);$('cash2').textContent=p2.cash;$('objective2').textContent=(p2.carrying?'Breng de overvaller naar de blauwe schuilplaats!':'Rijd naar de overvaller (blauwe markering)')+' ['+carTypes[p2.type].n+']';$('damageFill2').style.width=p2.damage+'%';$('damageText2').textContent=Math.round(p2.damage)+'%';$('knockFill2').style.width=Math.min(100,p2.knockback/KNOCK_MAX*100)+'%';$('knockText2').textContent=Math.round(p2.knockback)+'%';}
function initP2(){p2.car.g.visible=true;p2.car.g.position.set(0,.72,-14);p2.car.g.rotation.set(0,0,0);randomizeMission2();[p2.rb,p2.mk,p2.sh,p2.ring].forEach(o=>o.visible=true);missionArrow2.visible=true;safeArrow2.visible=false;updateHud2();say2('Speler 2: pak de overvaller!');}
function updateTankLook(g,enabled){if(enabled&&!g.userData.tankParts){const parts=new THREE.Group();const add=(w,h,d,x,y,z,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);parts.add(m)};add(.48,.52,3.8,-1.02,-.26,0,0x26312a);add(.48,.52,3.8,1.02,-.26,0,0x26312a);add(1.62,.65,1.65,0,.65,0,0x657454);add(.17,.17,2.1,0,.75,1.66,0x657454);g.add(parts);g.userData.tankParts=parts;}if(g.userData.tankParts)g.userData.tankParts.visible=enabled;if(g.userData.roadDetails)g.userData.roadDetails.visible=!enabled;if(g.children[1])g.children[1].visible=!enabled;for(let j=2;j<6;j++)if(g.children[j])g.children[j].visible=!enabled;}
function buyCar(n,who){const T=carTypes[n],car=who===2?p2.car:inCar;if(!T||!car)return;const sy=who===2?say2:say,have=who===2?p2.cash:cash;
 if(!own[who][n]){if(window.FRED_ADMIN?.gta?.unlock){own[who][n]=1;}else{if(have<T.cost){sy('Te weinig cash voor '+T.n+' ($'+T.cost+')');return;}if(who===2)p2.cash-=T.cost;else cash-=T.cost;own[who][n]=1;}}
 if(who===2)p2.type=n;else {type1=n;tune=tuningProfiles[n];saveGarage();updateShop();}
 updateTankLook(car.g,n===6);if(T.col!==null&&car.g.children[0]?.material?.color)car.g.children[0].material.color.setHex(T.col);car.g.scale.setScalar(T.s);if(who===1)applyTunedLook(car,n);car.g.rotation.x=car.g.rotation.z=0;if(who===1){carSpeed=0;carSlip=0;carAirborne=false;carAirVy=0;launchV.set(0,0,0);car.g.visible=true;deadT=0;lastGh=groundHeightAt(car.g.position);car.g.position.y=Math.max(car.g.position.y,lastGh+.72);}else{p2.speed=0;p2.slip=0;p2.air=false;p2.vy=0;}sy(T.n+' gekozen!');(who===2?updateHud2:updateMissionHud)();}
function cityCameraSafe(eye,desired){const d=desired.clone().sub(eye),len=d.length();if(len<.2)return desired;d.normalize();const candidates=nearbyCity((eye.x+desired.x)/2,(eye.z+desired.z)/2,len/2+.24);for(let t=.25;t<len;t+=.25){const x=eye.x+d.x*t,y=eye.y+d.y*t,z=eye.z+d.z*t;for(const b of candidates){if(y>(b.bottom||0)-.12&&y<b.h+.22&&circleBoxHit(x,z,.22,b))return eye.clone().addScaledVector(d,Math.max(.15,t-.4));}}return desired;}
function sunAt(p){sun.position.set(p.x-35,65,p.z+25);sun.target.position.copy(p);sun.target.updateMatrixWorld();}
function renderAll(){window.FredGraphics?.sample(renderer,'Madness');
 const W=canvas.clientWidth||innerWidth,H=canvas.clientHeight||innerHeight-54; const size=renderer.getSize(new THREE.Vector2());if(size.x!==W||size.y!==H)resizeGame();
 if(!split){renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);cityCullChunks(camera);cityDrawSky(camera);renderer.render(scene,camera);return;}
 const hw=Math.floor(W/2);renderer.setScissorTest(true);
 renderer.setViewport(0,0,hw,H);renderer.setScissor(0,0,hw,H);cityCullChunks(camera);cityDrawSky(camera);renderer.render(scene,camera);
 renderer.setViewport(hw,0,W-hw,H);renderer.setScissor(hw,0,W-hw,H);cityCullChunks(camera2);cityDrawSky(camera2);renderer.render(scene,camera2);
}
const carPadEdges=window.FredPad.edgeTracker();
function driveSteering(previous,input,speed,dt,drift=false){const amount=previous+(input-previous)*(1-Math.exp(-dt*(input?6:9)));const v=Math.abs(speed),wheelAngle=amount*.48/(1+v*v/290);return {amount,turn:Math.tan(wheelAngle)*speed/2.65*(drift?1.35:1)*dt};}
function driveVelocity(speed,throttle,brake,drift,acc,max,dt){const v=Math.abs(speed),direction=Math.sign(speed);if(throttle&&direction&&direction!==Math.sign(throttle)&&v>.45){speed=direction*Math.max(0,v-(acc*1.35+4)*dt);}else if(throttle){const cap=throttle>0?max:Math.min(8,max*.4);const power=Math.max(.08,1-(v/cap)**2);speed+=throttle*acc*power*dt;if(throttle<0)speed=Math.max(-cap,speed);}else speed*=Math.exp(-dt*(.20+v*.008));if(brake)speed*=Math.exp(-dt*(drift?.8:5.8));if(Math.abs(speed)<.07&&!throttle)speed=0;return Math.max(-8,Math.min(max,speed));}
function drivePose(g,steer,speed,oldH,newH,dt,ramp){g.rotation.order='YXZ';const pitch=ramp?-Math.atan(ramp.ramp.rise/ramp.ramp.length)*Math.cos(g.rotation.y-ramp.ramp.rot):-Math.atan2((newH-oldH)*Math.sign(speed||1),Math.max(.12,Math.abs(speed)*dt));g.rotation.x+=(Math.max(-.35,Math.min(.35,pitch))-g.rotation.x)*(1-Math.exp(-dt*7));const roll=-steer*Math.min(1,Math.abs(speed)/15)*.065;g.rotation.z+=(roll-g.rotation.z)*(1-Math.exp(-dt*6));const phase=((g.userData.wheelSpin||0)+speed*dt/.38)%(Math.PI*2);g.userData.wheelSpin=phase;for(let i=2;i<6;i++){const w=g.children[i];if(w){w.rotation.order='YXZ';w.rotation.y=i%2===1?steer*.3:0;w.rotation.x=phase;w.rotation.z=Math.PI/2;}}}
function update(dt){
 if(carDialog?.open&&garageSession){for(const k in keys)keys[k]=false;carSpeed=carSlip=0;return;}
 const noPolice=syncPoliceState();
 const gp=window.FredPad.blocked()?window.FredPad.zero:window.FredPad.state();
 const pressed=carPadEdges.sample(gp,[0,1,2,3,4,5,8,9]);
 if(!carDialog?.open&&gp.connected&&pressed(8))toggleShop();
 const menuOpen=carDialog?.open||document.getElementById('shopOverlay').classList.contains('open');if(menuOpen)for(const k in keys)keys[k]=false;const carInput=menuOpen?window.FredPad.zero:gp;
 if(carInput.connected&&pressed(2))toggleCar();if(carInput.connected&&pressed(3))carFootAction();
 if(window.FRED_ADMIN?.gta?.repair)damage=0;if(window.FRED_ADMIN?.gta?.boost)boostE=100;
 policeGrace=Math.max(0,policeGrace-dt);meleeCooldown=Math.max(0,meleeCooldown-dt);p2.attackCooldown=Math.max(0,(p2.attackCooldown||0)-dt);if(pendingPunch>0){pendingPunch-=dt;if(pendingPunch<=0){pendingPunch=0;resolveWalkPunch();}}
 if(!inCar){
  yaw-=carInput.rx*2.0*dt;
  let f=THREE.MathUtils.clamp((keys.KeyW?1:0)-(keys.KeyS?1:0)-carInput.y,-1,1),side=THREE.MathUtils.clamp((keys.KeyD?1:0)-(keys.KeyA?1:0)+carInput.x,-1,1);
  const dir=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw));
  const right=new THREE.Vector3(-Math.cos(yaw),0,Math.sin(yaw));
  const input=dir.clone().multiplyScalar(f).addScaledVector(right,side);
  if(input.lengthSq()>1)input.normalize();
  const moving=input.lengthSq()>.0025;
  const maxWalk=(keys.ShiftLeft||keys.ShiftRight||carInput.b(10))?6.6:3.4;
  if(moving){
   const targetVel=input.clone().multiplyScalar(maxWalk);
   // Grip on ground: no residual lateral momentum on release or reversing.
   walkVel.copy(targetVel); // no inertial drift; camera and gait are smoothed independently
   if(walkRig.punch>=1){const wanted=Math.atan2(input.x,input.z);walkFacing+=Math.atan2(Math.sin(wanted-walkFacing),Math.cos(wanted-walkFacing))*(1-Math.exp(-dt*22));}
  }else{walkVel.set(0,0,0);if(walkRig.punch>=1&&Math.abs(carInput.rx)>.06)walkFacing=yaw;}
  if(cityBlocked(player.position,.48,0)||inWater(player.position)){player.position.copy(safeCityPosition(player.position,.48,0,safeP));vertical=0;onGround=true;walkPush.set(0,0,0);}
  const px=player.position.x,pz=player.position.z,oldY=player.position.y;
  const hit=sweepCity(player.position,(walkVel.x+walkPush.x)*dt,(walkVel.z+walkPush.z)*dt,(q,p)=>collidesWorld(q,.48,null,p));
  if(hit.hitX)walkPush.x=0;if(hit.hitZ)walkPush.z=0;walkPush.multiplyScalar(Math.exp(-dt*11));if(walkPush.lengthSq()<.025)walkPush.set(0,0,0);
  walkSpeed=moving&&dt>0?Math.min(maxWalk,Math.hypot(player.position.x-px,player.position.z-pz)/dt):0;
  player.rotation.y=walkFacing;
  const jump=!!(keys.Space||carInput.b(0));if(jump&&!walkJumpHeld&&onGround){vertical=5.1;onGround=false;}walkJumpHeld=jump;
  const footHeight=groundHeightAt(player.position,0,oldY);if(onGround&&oldY>footHeight+.35)onGround=false;
  if(!onGround){vertical-=CAR_GRAVITY*dt;player.position.y+=vertical*dt;}
  if(player.position.y<=footHeight){player.position.y=footHeight;vertical=0;onGround=true;}
  walkRig.armed=!!carEquipped;stepWalkingRig(walkRig,dt,walkSpeed,onGround);

 }else{
  let g=inCar.g,th=THREE.MathUtils.clamp((keys.KeyW?1:0)-(keys.KeyS?1:0)-carInput.y+(carInput.b(7)?1:0)-(carInput.b(6)?1:0),-1,1),st=THREE.MathUtils.clamp((keys.KeyA?1:0)-(keys.KeyD?1:0)-carInput.x,-1,1);
  if(deadT>0){deadT-=dt;th=0;st=0;if(deadT<=0)respawn1();}
  else{
   const airSteer=st,airThrottle=th;if(carAirborne){th=0;st=0;}
   const T=carTypes[type1],boosting=(keys.ShiftLeft||carInput.b(5))&&boostE>1&&!carAirborne&&carSpeed>1;
   const brake=keys.Space||carInput.b(1)||carInput.b(0);const drift=!carAirborne&&brake&&Math.abs(st)>.25&&Math.abs(carSpeed)>8;
   if(boosting){boostE=Math.max(0,boostE-12*dt);carSpeed+=14*(1+.12*tune.turbo)*dt;}else boostE=Math.min(100,boostE+14*dt);
   carSpeed=driveVelocity(carSpeed,th,brake,drift,T.acc*.52*(1+.10*tune.engine),T.max*1.12*(1+.06*tune.engine)+(boosting?14*(1+.1*tune.turbo):0),dt);if(brake&&!drift)carSpeed*=Math.exp(-dt*.75*tune.brakes);
   const adminCarFly=!!window.FRED_ADMIN?.gta?.fly; if(!adminCarFly&&carFlyActive&&g.position.y>.8+groundHeightAt(g.position)){carAirborne=true;carFlightTimer=0;carAirVy=0;launchV.set(0,0,0);carSpin=0;} carFlyActive=adminCarFly; if(adminCarFly){carAirborne=false;carAirVy=0;}
   if(adminCarFly){
    // 1 en 2 sturen de hoogte direct, ook via de knoppen op mobiel.
    const verticalDir=(keys.Digit1||carInput.b(12)?1:0)-(keys.Digit2||carInput.b(13)?1:0);
    if(verticalDir!==0){let floor=.72;for(const b of buildingColliders)if(b.h&&circleBoxHit(g.position.x,g.position.z,1.15,b)&&g.position.y>=b.h+.6)floor=Math.max(floor,b.h+.72);g.position.y=THREE.MathUtils.clamp(g.position.y+verticalDir*24*dt,floor,80);}
   }
   const steering=driveSteering(inCar.steer||0,st,carSpeed,dt,drift);inCar.steer=steering.amount;if(!carAirborne){if(adminCarFly)g.rotation.y+=steering.turn;else safeSteerVehicle(g,type1,steering.turn);}
   carSlip=THREE.MathUtils.clamp((carSlip+(drift?-st*Math.abs(carSpeed)*.82*dt:0))*Math.max(0,1-(drift?.9:9*(1+.1*tune.tires))*dt),-7,7);
   const bx=Math.sin(g.rotation.y),bz=Math.cos(g.rotation.y),fl=flames(g);fl.visible=boosting;
   if(boosting){fl.children.forEach(c=>c.scale.y=.7+Math.random()*.7);for(let i=0;i<2;i++)spawnFx('s',i?'yel':'fire',g.position.x-bx*2.9+(Math.random()-.5),g.position.y-.1,g.position.z-bz*2.9+(Math.random()-.5),-bx*5,1+Math.random()*1.5,-bz*5,.4,.5,0);}
   if(drift){driftRun+=Math.abs(carSpeed)*dt;if(driftRun>driftBest){driftBest=driftRun;} }else if(driftRun>0){if(driftRun>10)window.FredProgress?.record("drift",{xp:5});saveTune();driftRun=0;}if(drift){for(const sd of[-1,1])spawnFx('s','gray',g.position.x-bx*1.6+bz*sd,g.position.y-.3,g.position.z-bz*1.6-bx*sd,(Math.random()-.5)*2,1,(Math.random()-.5)*2,.6,.7,0);}
   document.getElementById('boostfx').style.opacity=boosting?1:0;document.getElementById('boostFill').style.width=boostE+'%';
   if(damage>60){smokeT-=dt;if(smokeT<=0){smokeT=.12;spawnFx('s',damage>85?'fire':'smoke',g.position.x+bx*1.3,g.position.y+.7,g.position.z+bz*1.3,(Math.random()-.5),2.2,(Math.random()-.5),.8,.6,-1);}}
   if(damage>=100)explode1();
   if(carAirborne){flyCar(dt,airSteer,airThrottle);}
   else if(deadT<=0){
    const r=carRadius(type1),oldRamp=onRamp(g.position),vx=bx*carSpeed+bz*carSlip,vz=bz*carSpeed-bx*carSlip;
    if(!adminCarFly&&vehicleBlocked(g.position,type1,g.rotation.y)){if(recoverVehicle(inCar,type1,safeP)){lastGh=groundHeightAt(g.position);carSpeed=carSlip=0;}}
    const beforeMove=g.position.clone();
    const hit=sweepCity(g.position,vx*dt,vz*dt,(q,p)=>vehicleBlocked(q,type1,g.rotation.y,p),!adminCarFly);const gh=groundHeightAt(g.position);
    if(adminCarFly){lastGh=gh;}
    else if(lastGh-gh>.45&&!usaOnRollingTerrain(g.position)){carAirborne=true;carFlightTimer=0;carSpin=0;doomed=false;launchV.set(hit.hitX?0:vx,0,hit.hitZ?0:vz);carAirVy=rampExitVelocity(oldRamp,launchV.x,launchV.z,g.position);if(oldRamp&&carAirVy>0){g.position.y=oldRamp.ramp.height+CAR_CLEARANCE;say('SCHANS!');}}
    else{g.position.y=CAR_CLEARANCE+gh;drivePose(g,steering.amount,carSpeed,lastGh,gh,dt,onRamp(g.position));lastGh=gh;}
    if(hit.hit){const impact=Math.abs(carSpeed);if(impact>2){damage=Math.min(100,damage+impact*.012*(100/carTypes[type1].dur)*(1-.12*tune.armor));updateMissionHud();camShake=Math.min(.25,impact*.009);}if(hit.hitX&&hit.hitZ)carSpeed*=.25;else carSpeed*=.88;carSlip*=.55;}
    if(!adminCarFly&&!carAirborne&&stuckDriveTick(inCar,dt,Math.abs(th)>.5,hit.hit,Math.hypot(g.position.x-beforeMove.x,g.position.z-beforeMove.z))){if(recoverVehicle(inCar,type1,safeP,4)){carSpeed=carSlip=0;lastGh=groundHeightAt(g.position);say("Auto weer vrijgezet");}inCar.stuckDrive=0;}
    if(!adminCarFly&&!carAirborne&&inWater(g.position))drown1();
    if(!carAirborne&&!adminCarFly)hitCarsCheck(g);
    safeT+=dt;if(safeT>.6&&!carAirborne&&!adminCarFly&&!nearWater(g.position,9)&&!onRamp(g.position)&&!vehicleBlocked(g.position,type1,g.rotation.y)){safeT=0;safeP.x=g.position.x;safeP.z=g.position.z;safeP.ry=g.rotation.y;safeP.h=lastGh;}
    for(const p of peds){if(!p.g.visible||p.down>0)continue;const dx=p.g.position.x-g.position.x,dz=p.g.position.z-g.position.z;
     if(dx*dx+dz*dz<3.2&&Math.abs(carSpeed)>3){p.down=4;p.fly=.7;p.fv=new THREE.Vector3(bx*carSpeed*.9+dx*2,0,bz*carSpeed*.9+dz*2);p.g.rotation.z=1.5;hits+=1;raiseCityHeat(1.5);say('Voetganger aangereden!');}}
   }
   if(!carrying&&g.position.distanceTo(robber.position)<4){carrying=true;robber.visible=false;missionTime=0;missionArrow.visible=false;safeArrow.visible=true;say('Overvaller opgehaald! Volg de groene pijl naar zijn schuilplaats!');updateMissionHud();}
   if(carrying&&g.position.distanceTo(safehouse.position)<5){cash+=500;window.FredProgress?.record("carDelivery",{xp:20,vehicle:carTypes[type1].n});saveGarage();carrying=false;randomizeMission1();robber.visible=true;robberMarker.visible=true;safehouse.visible=true;safeRing.visible=true;missionArrow.visible=true;safeArrow.visible=false;damage=0;launches=0;doomed=false;say('Missie voltooid! +$500 - nieuwe overvaller gevonden!');updateMissionHud();}
   for(const coin of coins){if(coin.visible&&g.position.distanceTo(coin.position)<2.5){coin.visible=false;cash+=25;saveGarage();say('Munt gevonden! +$25');updateMissionHud();}}
  }
   
 }
 if(split){
  p2.policeGrace=Math.max(0,p2.policeGrace-dt);p2.attackCooldown=Math.max(0,p2.attackCooldown-dt);
  let g=p2.car.g,th=(keys.ArrowUp?1:0)-(keys.ArrowDown?1:0),st=(keys.ArrowLeft?1:0)-(keys.ArrowRight?1:0);
  if(p2.dead>0){p2.dead-=dt;th=0;st=0;if(p2.dead<=0)respawn2();}
  else{
   const airSteer2=st,airThrottle2=th;if(p2.air){th=0;st=0;}
   const T=carTypes[p2.type],boosting=keys.ShiftRight&&p2.boost>1&&!p2.air&&p2.speed>1;
   const drift=!p2.air&&keys.Enter&&st!==0&&Math.abs(p2.speed)>5;
   if(boosting){p2.boost=Math.max(0,p2.boost-12*dt);p2.speed+=14*dt;}else p2.boost=Math.min(100,p2.boost+14*dt);
   p2.speed=driveVelocity(p2.speed,th,keys.Enter,drift,T.acc*.52,T.max*1.12*(1+.06*tuningProfiles[p2.type].engine)+(boosting?14*(1+.1*tuningProfiles[p2.type].turbo):0),dt);
   const steering=driveSteering(p2.car.steer||0,st,p2.speed,dt,drift);p2.car.steer=steering.amount;if(!p2.air)safeSteerVehicle(g,p2.type,steering.turn);
   p2.slip=THREE.MathUtils.clamp((p2.slip+(drift?-st*Math.abs(p2.speed)*.68*dt:0))*Math.max(0,1-(drift?.95:9)*dt),-6,6);
   const bx=Math.sin(g.rotation.y),bz=Math.cos(g.rotation.y),fl=flames(g);fl.visible=boosting;
   if(boosting){fl.children.forEach(c=>c.scale.y=.7+Math.random()*.7);for(let i=0;i<2;i++)spawnFx('s',i?'yel':'fire',g.position.x-bx*2.9+(Math.random()-.5),g.position.y-.1,g.position.z-bz*2.9+(Math.random()-.5),-bx*5,1+Math.random()*1.5,-bz*5,.4,.5,0);}
   if(drift){driftRun+=Math.abs(carSpeed)*dt;if(driftRun>driftBest){driftBest=driftRun;} }else if(driftRun>0){if(driftRun>10)window.FredProgress?.record("drift",{xp:5});saveTune();driftRun=0;}if(drift){for(const sd of[-1,1])spawnFx('s','gray',g.position.x-bx*1.6+bz*sd,g.position.y-.3,g.position.z-bz*1.6-bx*sd,(Math.random()-.5)*2,1,(Math.random()-.5)*2,.6,.7,0);}
   document.getElementById('boostfx2').style.opacity=boosting?1:0;document.getElementById('boostFill2').style.width=p2.boost+'%';
   if(p2.damage>60){p2.smokeT-=dt;if(p2.smokeT<=0){p2.smokeT=.12;spawnFx('s',p2.damage>85?'fire':'smoke',g.position.x+bx*1.3,g.position.y+.7,g.position.z+bz*1.3,(Math.random()-.5),2.2,(Math.random()-.5),.8,.6,-1);}}
   if(p2.damage>=100)explode2();
   if(p2.air){flyCar2(dt,airSteer2,airThrottle2);}
   else if(p2.dead<=0){
    const r=carRadius(p2.type),oldRamp=onRamp(g.position),vx=bx*p2.speed+bz*p2.slip,vz=bz*p2.speed-bx*p2.slip;
    if(vehicleBlocked(g.position,p2.type,g.rotation.y)){if(recoverVehicle(p2.car,p2.type,p2.safe)){p2.gh=groundHeightAt(g.position);p2.speed=p2.slip=0;}}
    const beforeMove=g.position.clone();
    const hit=sweepCity(g.position,vx*dt,vz*dt,(q,p)=>vehicleBlocked(q,p2.type,g.rotation.y,p),true);const gh=groundHeightAt(g.position);
    if(p2.gh-gh>.45&&!usaOnRollingTerrain(g.position)){p2.air=true;p2.ft=0;p2.spin=0;p2.doomed=false;p2.v.set(hit.hitX?0:vx,0,hit.hitZ?0:vz);p2.vy=rampExitVelocity(oldRamp,p2.v.x,p2.v.z,g.position);if(oldRamp&&p2.vy>0){g.position.y=oldRamp.ramp.height+CAR_CLEARANCE;say2('SCHANS!');}}
    else{g.position.y=CAR_CLEARANCE+gh;drivePose(g,steering.amount,p2.speed,p2.gh,gh,dt,onRamp(g.position));p2.gh=gh;}
    if(hit.hit){const impact=Math.abs(p2.speed);if(impact>2){p2.damage=Math.min(100,p2.damage+impact*.012*(100/carTypes[p2.type].dur));updateHud2();camShake=Math.min(.25,impact*.009);}if(hit.hitX&&hit.hitZ)p2.speed*=.25;else p2.speed*=.88;p2.slip*=.55;}
    if(!p2.air&&stuckDriveTick(p2.car,dt,!!th,hit.hit,Math.hypot(g.position.x-beforeMove.x,g.position.z-beforeMove.z))){if(recoverVehicle(p2.car,p2.type,p2.safe,4)){p2.speed=p2.slip=0;p2.gh=groundHeightAt(g.position);say2("Auto weer vrijgezet");}p2.car.stuckDrive=0;}
    if(!p2.air&&inWater(g.position))drown2();if(!p2.air)hitCarsCheck2(g);
    p2.safeT+=dt;if(p2.safeT>.6&&!p2.air&&!nearWater(g.position,9)&&!onRamp(g.position)&&!vehicleBlocked(g.position,p2.type,g.rotation.y)){p2.safeT=0;p2.safe.x=g.position.x;p2.safe.z=g.position.z;p2.safe.ry=g.rotation.y;p2.safe.h=p2.gh;}
    for(const p of peds){if(!p.g.visible||p.down>0)continue;const dx=p.g.position.x-g.position.x,dz=p.g.position.z-g.position.z;
     if(dx*dx+dz*dz<3.2&&Math.abs(p2.speed)>3){p.down=4;p.fly=.7;p.fv=new THREE.Vector3(bx*p2.speed*.9+dx*2,0,bz*p2.speed*.9+dz*2);p.g.rotation.z=1.5;p2.hits+=1;if(!noPolice)reportCrime(heatState2,1.5,g.position);say2('Voetganger aangereden!');}}
   }
   if(!p2.carrying&&g.position.distanceTo(p2.rb.position)<4){p2.carrying=true;p2.rb.visible=false;p2.mt=0;missionArrow2.visible=false;safeArrow2.visible=true;say2('Overvaller opgehaald! Volg de blauwe pijl naar de schuilplaats!');updateHud2();}
   if(p2.carrying&&g.position.distanceTo(p2.sh.position)<5){p2.cash+=500;window.FredProgress?.record("carDelivery",{xp:20,vehicle:carTypes[p2.type].n});p2.carrying=false;randomizeMission2();p2.rb.visible=true;p2.mk.visible=true;p2.sh.visible=true;p2.ring.visible=true;missionArrow2.visible=true;safeArrow2.visible=false;p2.damage=0;p2.knockback=0;p2.launches=0;p2.doomed=false;say2('Missie voltooid! +$500 - nieuwe overvaller gevonden!');updateHud2();}
   for(const coin of coins){if(coin.visible&&g.position.distanceTo(coin.position)<2.5){coin.visible=false;p2.cash+=25;say2('Munt gevonden! +$25');updateHud2();}}
  }
 }
 for(const c of cars)if(c.cool>0)c.cool-=dt;
 const roadTrafficValid=(q,axis)=>{const i=Math.round(q.x/40),j=Math.round(q.z/40);if(!FredMegaWorld.roadPresent(i,j,axis))return false;if(axis==='x'&&FredMegaWorld.showcaseNode(i,j)&&i===10&&!FredMegaWorld.access(i,j)&&Math.abs(q.x-400)<14)return false;return true;};
 const trafficCenter=(inCar?inCar.g:player).position,trafficCap=Math.max(5,Math.round((cityDetailLevel?29:19)*regionDensity(trafficCenter.x,trafficCenter.z)));
 for(const c of cars)if(c!==inCar&&!c.police&&!c.player&&!c.parked&&c.traffic){
   if(!split&&c.trafficIndex>=trafficCap&&(!c.g.visible||c.g.position.distanceToSquared(trafficCenter)>100*100)){c.g.visible=false;continue;}
   if(!c.g.visible||c.g.position.distanceToSquared(trafficCenter)>210*210&&(!split||c.g.position.distanceToSquared(p2.car.g.position)>210*210)){const center=split&&cars.indexOf(c)%2?p2.car.g.position:trafficCenter;let ok=false;for(let a=0;a<8;a++){const q=center.clone();q[c.axis]+= (Math.random()<.5?-1:1)*(105+Math.random()*65);const cross=c.axis==='x'?'z':'x';q[cross]=Math.round((center[cross]+(Math.random()-.5)*100)/40)*40+c.dir*(c.axis==='x'?2.05:-2.05);q.y=CAR_CLEARANCE+baseHeight(q);if(roadTrafficValid(q,c.axis)&&!cityBlocked(q,1.05,CAR_CLEARANCE)&&!inWater(q)&&!onRamp(q)&&!cars.some(o=>o!==c&&o.g.visible&&o.g.position.distanceToSquared(q)<36)){c.g.position.copy(q);c.trafficSpeed=0;ok=true;break;}}c.g.visible=ok;if(!ok)continue;}

   const old=c.g.position.clone(),next=old.clone();const lead=cars.some(o=>o!==c&&o.g.visible&&Math.abs(o.g.position[c.axis==='x'?'z':'x']-old[c.axis==='x'?'z':'x'])<2.1&&(o.g.position[c.axis]-old[c.axis])*c.dir>0&&(o.g.position[c.axis]-old[c.axis])*c.dir<8);const stop=signalStopDistance(old,c.axis,c.dir,c.trafficSpeed??c.speed,Date.now()/1000),cross=c.axis==='x'?'z':'x',junction=Math.round(old[c.axis]/40)*40,atJunction=Math.abs(old[c.axis]-junction)<13;
   const crossingTraffic=atJunction&&Math.abs(old[c.axis]-junction)>5&&cars.some(o=>o!==c&&o.g.visible&&o.traffic&&o.axis!==c.axis&&Math.abs(o.g.position[c.axis]-junction)<5&&Math.abs(o.g.position[cross]-Math.round(old[cross]/40)*40)<6);
   const pedestrianAhead=peds.some(p=>p.g.visible&&p.down<=0&&Math.abs(p.g.position[cross]-old[cross])<1.6&&(p.g.position[c.axis]-old[c.axis])*c.dir>0&&(p.g.position[c.axis]-old[c.axis])*c.dir<8);
   const desired=lead||pedestrianAhead||crossingTraffic?0:Math.min(c.speed,Math.sqrt(2*3.2*Math.max(0,stop)));c.trafficSpeed=(c.trafficSpeed??c.speed)+(desired-(c.trafficSpeed??c.speed))*(1-Math.exp(-dt*(desired<c.trafficSpeed?4:1.6)));next[c.axis]+=Math.min(c.trafficSpeed*dt,stop)*c.dir;next.y=CAR_CLEARANCE+baseHeight(next);
   if(!roadTrafficValid(next,c.axis)||Math.abs(next[c.axis])>MAP_LIMIT-5||cityBlocked(next,1.05,CAR_CLEARANCE,old)||inWater(next)||onRamp(next)){const cross=c.axis==='x'?'z':'x',q=old.clone();q[cross]=Math.round(old[cross]/40)*40-c.dir*(c.axis==='x'?2.05:-2.05);if(!cityBlocked(q,1.05,CAR_CLEARANCE)&&!inWater(q)&&!cars.some(o=>o!==c&&o.g.visible&&o.g.position.distanceToSquared(q)<16)){c.dir*=-1;c.g.position.copy(q);c.trafficSpeed=0;c.g.rotation.y=c.axis==='x'?c.dir*Math.PI/2:c.dir>0?0:Math.PI;}else{c.g.visible=false;}continue;}
   if(cars.some(o=>o!==c&&o.g.visible&&(!o.police||!noPolice)&&Math.abs(o.g.position.x-next.x)<2.1&&Math.abs(o.g.position.z-next.z)<4.5))continue;
   if(!inCar&&Math.hypot(player.position.x-next.x,player.position.z-next.z)<2.1)continue;
   c.g.position.copy(next);c.g.position.y=CAR_CLEARANCE+groundHeightAt(next);c.g.rotation.x+=(-Math.atan2(next.y-old.y,Math.max(.15,Math.abs(c.trafficSpeed)*dt))-c.g.rotation.x)*(1-Math.exp(-dt*7));
 }
  // Police become active after repeated pedestrian hits and pursue the player/car.
  hits=Math.max(0,hits-dt*.1);const targetPos=(inCar?inCar.g:player).position;
  const seen=police.some(c=>{if(!c.g.visible||c.g.position.distanceTo(targetPos)>36)return false;const a=c.g.position.clone().add(new THREE.Vector3(0,.6,0)),d=targetPos.clone().sub(a);d.y=0;const len=d.length();return len<.1||carTrace(a,d.normalize(),len)>=len-.35;});
  const wanted=cityWanted=pursuitTick(heatState,dt,{disabled:noPolice,carrying,seen,pos:targetPos});if(carrying)missionTime+=dt;
  if(heatState.phase==='chase'&&wanted&&police.some(c=>inCar?c.g.visible&&c.g.position.distanceTo(targetPos)<3.5:c.officer?.g.visible&&c.officer.down<=0&&c.officer.g.position.distanceTo(targetPos)<2.1&&npcSight(c.officer.g.position,targetPos))&&(!inCar||Math.abs(carSpeed)<2)&&!carAirborne)cityCaught+=dt;else cityCaught=Math.max(0,cityCaught-dt*2);
  if(noPolice)cityCaught=0;
  if(cityCaught>=6){cityCaught=0;resetPursuit(heatState);cityWanted=0;const fine=Math.min(cash,150);cash-=fine;saveGarage();carrying=false;robber.visible=true;randomizeMission1();if(cityJob)cityJob.state='failed';if(inCar)respawn1();else{player.position.copy(safeCityPosition(new THREE.Vector3(0,0,-6),.48,0,safeP));footHP=100;walkVel.set(0,0,0);walkPush.set(0,0,0);vertical=0;onGround=true;}updateMissionHud();say('Opgepakt! Boete $'+fine);}

  if(split)p2.hits=Math.max(0,p2.hits-dt*.1);const seen2=split&&police.some(c=>c.g.visible&&c.g.position.distanceTo(p2.car.g.position)<36&&npcSight(c.g.position,p2.car.g.position));const wanted2=split?pursuitTick(heatState2,dt,{disabled:noPolice,carrying:p2.carrying,seen:seen2,pos:p2.car.g.position}):0;if(split&&p2.carrying)p2.mt+=dt;
  const ready1=heatState.phase!=='report'?wanted:0,ready2=heatState2.phase!=='report'?wanted2:0,W=Math.max(ready1,ready2);const heliTarget=split&&ready2>ready1?p2.car.g:(inCar?inCar.g:player);if(!noPolice&&W>=3&&(heatState.age>20||heatState2.age>20)){if(!chaseHeli.visible)chaseHeli.position.set(heliTarget.position.x-20,25,heliTarget.position.z-15);chaseHeli.visible=true;const hs=split&&ready2>ready1?heatState2:heatState;const hp=hs.last||heliTarget.position;const dest=new THREE.Vector3(hp.x-8,terrainHeight(hp.x,hp.z)+23,hp.z+10);chaseHeli.position.lerp(dest,Math.min(1,dt*1.1));chaseHeli.rotation.y=Math.atan2(heliTarget.position.x-chaseHeli.position.x,heliTarget.position.z-chaseHeli.position.z);chaseRotor.rotation.y+=dt*25;}else chaseHeli.visible=false;
  // Police deployment scales with wanted level; no pursuit of peaceful players.
  for(const c of blocks)c.g.visible=!noPolice&&W>=4&&(heatState.phase==='chase'||heatState2.phase==='chase');
  if(!noPolice){
  policeSpawnCount=W?Math.min(7,W+Math.floor(Math.max(heatState.age,heatState2.age)/12)):0;while(police.length<policeSpawnCount)makePolice();
  police.forEach((cop,i)=>{if(cop.player)return;const active=i<policeSpawnCount,was=cop.g.visible;cop.g.visible=active;if(!active){hideOfficer(cop);return;}
   let target=inCar?inCar.g:player,tp=1;
   if(split&&(ready2>ready1||(ready2&&ready2===ready1&&i%2===1))){target=p2.car.g;tp=2;}
   const pursuit=tp===2?heatState2:heatState,liveTarget=target.position,known=pursuit.last||liveTarget;
   const targetPoint=new THREE.Vector3(known.x,known.y,known.z),visible=was&&cop.g.position.distanceTo(liveTarget)<36&&npcSight(cop.g.position,liveTarget);if(visible)targetPoint.copy(liveTarget);
   const tv=visible?(tp===2?p2.speed:(inCar?carSpeed:0)):0,far=cop.g.position.distanceTo(targetPoint);
   if(was&&officerTick(cop,targetPoint,dt,tp===1&&!inCar&&visible))return;
   if(!was){hideOfficer(cop);let found=false;for(let attempt=0;attempt<24;attempt++){const a=Math.random()*Math.PI*2,r=100+Math.random()*65,q=new THREE.Vector3(Math.round((known.x+Math.sin(a)*r)/40)*40,CAR_CLEARANCE,Math.round((known.z+Math.cos(a)*r)/40)*40);if(FredMegaWorld.showcaseNode(Math.round(q.x/40),Math.round(q.z/40))&&Math.abs(q.x-400)<.1)q.x+=5;q.y=CAR_CLEARANCE+baseHeight(q);if(q.distanceTo(liveTarget)<80||Math.abs(q.x)>MAP_LIMIT-5||Math.abs(q.z)>MAP_LIMIT-5||cityBlocked(q,1.2,CAR_CLEARANCE)||inWater(q))continue;cop.g.position.copy(q);cop.g.rotation.y=Math.atan2(known.x-q.x,known.z-q.z);found=true;break;}if(!found){cop.g.visible=false;return;}cop.stuck=0;cop.v=0;cop.routePoint=null;}
   // Follow roads toward the last reported position; do not respawn next to the player.
   let ax=targetPoint.x,az=targetPoint.z;if(visible){const lead=Math.min(.65,far/28);ax+=Math.sin(target.rotation.y)*tv*lead;az+=Math.cos(target.rotation.y)*tv*lead;}
   if(!visible||cop.stuck>.45){const q=cop.g.position,gx=Math.round(q.x/40)*40,gz=Math.round(q.z/40)*40;if(!cop.routePoint||q.distanceTo(cop.routePoint)<2||cop.stuck>1.3){const options=[[gx+40,gz],[gx-40,gz],[gx,gz+40],[gx,gz-40],[gx,gz]].map(([x,z])=>{if(FredMegaWorld.showcaseNode(Math.round(x/40),Math.round(z/40))&&x===400)x+=5;const p=new THREE.Vector3(x,CAR_CLEARANCE,z);p.y=CAR_CLEARANCE+baseHeight(p);return p;}).filter(p=>p.distanceTo(q)>2&&!cityBlocked(p,1.25,CAR_CLEARANCE)&&!inWater(p));options.sort((a,b)=>a.distanceTo(targetPoint)-b.distanceTo(targetPoint));cop.routePoint=options.find(p=>{const d=p.clone().sub(q),len=d.length();return npcSight(q,p)&&len<58;})||null;cop.stuck=0;}if(cop.routePoint){ax=cop.routePoint.x;az=cop.routePoint.z;}}else cop.routePoint=null;
   const desired=Math.atan2(ax-cop.g.position.x,az-cop.g.position.z);let delta=Math.atan2(Math.sin(desired-cop.g.rotation.y),Math.cos(desired-cop.g.rotation.y));
   cop.g.rotation.y+=THREE.MathUtils.clamp(delta,-3.4*dt,3.4*dt);
   const top=tp===1&&!inCar?Math.min(19,Math.max(3,far-5)):22+W*3.2;cop.v=(cop.v||0)+((Math.abs(delta)>1.3?top*.45:top)-(cop.v||0))*Math.min(1,2.2*dt);
   const fx_=Math.sin(cop.g.rotation.y),fz_=Math.cos(cop.g.rotation.y);let moved=false;
   for(const [mx,mz] of [[fx_,fz_],[fx_,0],[0,fz_]]){const cp=cop.g.position.clone();cp.x+=mx*cop.v*dt;cp.z+=mz*cop.v*dt;cp.y=CAR_CLEARANCE+baseHeight(cp);
    if(!collidesWorld(cp,1.25,cop,cop.g.position)&&!inWater({x:cp.x,y:.7,z:cp.z})){cp.y=CAR_CLEARANCE+groundHeightAt(cp);cop.g.position.copy(cp);moved=true;break;}}
   cop.stuck=moved?Math.max(0,(cop.stuck||0)-dt):(cop.stuck||0)+dt;
   if(visible&&cop.g.position.distanceTo(liveTarget)<3.3){if(tp===2){p2.speed*=.97;p2.damage=Math.min(100,p2.damage+dt*.35);updateHud2();}else if(inCar){carSpeed*=.97;damage=Math.min(100,damage+dt*.35);updateMissionHud();}else{const away=player.position.clone().sub(cop.g.position).setY(0).normalize();const push=player.position.clone().addScaledVector(away,3*dt);if(!collidesWorld(push,.48))player.position.copy(push);}}
  });
  }
  document.getElementById('wanted').style.fontSize='clamp(12px,2.1vw,20px)';document.getElementById('wanted').textContent=noPolice?'🚓 Politie UIT':pursuitLabel(heatState,wanted);document.getElementById('wanted2').textContent=noPolice?'🚓 Politie UIT':wanted2?pursuitLabel(heatState2,wanted2):'';
  updateMissionArrows();
 crowdTick(dt,targetPos);
 // Zeer hoge onzichtbare map-borders: raak je ze, dan ga je automatisch af.
 const SKY_LIMIT=95;
 if(inCar && (!Number.isFinite(inCar.g.position.x+inCar.g.position.y+inCar.g.position.z)||Math.abs(inCar.g.position.x)>MAP_LIMIT || Math.abs(inCar.g.position.z)>MAP_LIMIT || inCar.g.position.y>SKY_LIMIT)){
   respawn1(); say('↩️ World border geraakt — je auto is teruggezet!');
 }
 if(split && p2.car.g.visible && (!Number.isFinite(p2.car.g.position.x+p2.car.g.position.y+p2.car.g.position.z)||Math.abs(p2.car.g.position.x)>MAP_LIMIT || Math.abs(p2.car.g.position.z)>MAP_LIMIT || p2.car.g.position.y>SKY_LIMIT)){
   respawn2(); say2('↩️ World border geraakt — je auto is teruggezet!');
 }
 const target=inCar?inCar.g:player;
 cityOrbitTime=Math.max(0,cityOrbitTime-dt);if(inCar&&Math.abs(carInput.rx)>.08){cityOrbit-=carInput.rx*dt*2;cityOrbitTime=1.6;}if(!inCar)cityOrbit=0;else if(!cityOrbitTime)cityOrbit*=Math.exp(-dt*3.5);cityOrbit=Math.atan2(Math.sin(cityOrbit),Math.cos(cityOrbit));
 const heading=inCar?inCar.g.rotation.y+cityOrbit:yaw;
 const behind=new THREE.Vector3(Math.sin(heading),0,Math.cos(heading));
 const followDistance=inCar?10.5:5.2,eye=target.position.clone().add(new THREE.Vector3(0,1.25,0));const desired=cityCameraSafe(eye,target.position.clone().add(new THREE.Vector3(0,inCar?4.7:2.9,0)).addScaledVector(behind,keys.KeyM?followDistance:-followDistance));
 camera.position.lerp(desired,1-Math.exp(-dt*(inCar?7:13)));camera.position.copy(cityCameraSafe(eye,camera.position));camera.position.x+=(Math.random()-.5)*camShake*.4;camera.position.y+=(Math.random()-.5)*camShake*.35;camera.lookAt(eye);
 const nextFov=THREE.MathUtils.lerp(camera.fov,60+Math.min(34,Math.abs(carSpeed))*.8,1-Math.exp(-dt*7));if(Math.abs(nextFov-camera.fov)>.015){camera.fov=nextFov;camera.updateProjectionMatrix();}
 if(split){const g2=p2.car.g,bh=new THREE.Vector3(Math.sin(g2.rotation.y),0,Math.cos(g2.rotation.y));
  const d2=g2.position.clone().add(new THREE.Vector3(0,6.5,0)).addScaledVector(bh,keys.KeyM?12:-12);
  camera2.position.lerp(d2,1-Math.pow(.001,dt));camera2.position.x+=(Math.random()-.5)*camShake*1.2;camera2.position.y+=(Math.random()-.5)*camShake;camera2.lookAt(g2.position.clone().add(new THREE.Vector3(0,1.2,0)));
  camera2.fov=THREE.MathUtils.lerp(camera2.fov,60+Math.min(34,Math.abs(p2.speed))*.8,.1);camera2.updateProjectionMatrix();}
 const statText=`Botsingen: ${crashes}<br>Voertuig: ${inCar?'in de auto':'te voet'}`;const statEl=document.getElementById('stats');if(statEl.innerHTML!==statText)statEl.innerHTML=statText;
 if(messageTimer>0){messageTimer-=dt;if(messageTimer<=0)document.getElementById('message').textContent='';}
 if(p2.mtimer>0){p2.mtimer-=dt;if(p2.mtimer<=0)document.getElementById('message2').textContent='';}
}
function setupSideRoom(mode,read,draw,root=document.body,onStart=()=>{}){
 const sock=io();const peers=new Map();let room=null,activeCode=null;
 const panel=document.createElement('div');panel.style.cssText='position:absolute;right:12px;top:80px;z-index:1000;background:#102038ed;color:white;padding:12px;border-radius:10px;font:13px Arial;width:260px;max-height:70vh;overflow:auto;pointer-events:auto';
 panel.innerHTML='<b>ONLINE ROOMS</b><br><input placeholder="Naam" maxlength="18"><input placeholder="Kamercode" maxlength="6"><select><option value="public">Openbaar</option><option value="private">Privé</option></select><br><button>Maak</button> <button>Join</button> <button>Verlaat</button><button>Zoek public rooms</button><button disabled>START</button><div></div><div></div>';panel.className='fredSideRoom';const startMenu=document.getElementById('start');(matchMedia('(pointer:coarse)').matches&&startMenu?startMenu:root).appendChild(panel);const syncPanel=()=>{const menu=document.getElementById('start');panel.style.display=menu&&getComputedStyle(menu).display==='none'?'none':'';};setInterval(syncPanel,100);syncPanel();
 const [name,join]=panel.querySelectorAll('input'),[make,enter,leave,search,start]=panel.querySelectorAll('button'),status=panel.children[panel.children.length-2],results=panel.lastChild;
 const racePanel=document.createElement('div');racePanel.id='fredCarRacePanel';racePanel.style.cssText='position:absolute;left:12px;top:125px;z-index:800;background:#102038dd;color:white;padding:8px;max-width:250px;white-space:pre-line';racePanel.hidden=true;const raceButton=document.createElement('button');raceButton.textContent='Start multiplayer race';const raceText=document.createElement('div'),driftButton=document.createElement('button'),driftText=document.createElement('div');driftButton.textContent='Start driftcompetitie (60s)';driftButton.onclick=()=>sock.emit('car-drift-start');racePanel.append(raceButton,raceText,driftButton,driftText);let driftData=null;sock.on('car-drift',d=>{driftData=d;});root.append(racePanel);raceButton.onclick=()=>sock.emit('car-race-start');let raceData=null,raceMarker=null;
 function raceRender(){racePanel.hidden=!room?.started||mode!=='car';raceButton.hidden=room?.host!==sock.id;driftButton.hidden=raceButton.hidden;driftText.textContent=driftData?((Date.now()>=driftData.endAt?'Drift eindstand':'Drift · '+Math.ceil((driftData.endAt-Date.now())/1000)+'s')+'\n'+driftData.players.map(p=>p.name+' · '+p.score+' m').join('\n')):'';if(!raceData){raceText.textContent='Rijd door de checkpoints.';if(raceMarker)raceMarker.visible=false;return;}const expired=Date.now()-raceData.startAt>180000;const p=raceData.players.find(p=>p.id===sock.id),cp=raceData.route[p?.checkpoint||0],remaining=Math.ceil((raceData.startAt-Date.now())/1000);raceText.textContent=(expired?'Race afgelopen':remaining>0?'Start over '+remaining+'s':cp?'Checkpoint '+((p?.checkpoint||0)+1)+'/'+raceData.route.length+' → X '+cp[0]+' Z '+cp[1]:'Finish!')+'\n'+raceData.players.map(p=>p.name+' · '+(p.ms==null?p.checkpoint+'/'+raceData.route.length:(p.ms/1000).toFixed(2)+'s')).join('\n');if(cp&&!raceMarker){raceMarker=new THREE.Mesh(new THREE.TorusGeometry(5,.25,8,36),new THREE.MeshBasicMaterial({color:0x00ffbb,transparent:true,opacity:.8}));raceMarker.rotation.x=-Math.PI/2;scene.add(raceMarker);}if(raceMarker){raceMarker.visible=!!cp&&!racePanel.hidden&&!expired;if(cp)raceMarker.position.set(cp[0],.4,cp[1]);}}
 sock.on('car-race',d=>{raceData=d;raceRender()});setInterval(raceRender,250);
 const heistPanel=document.createElement('details');heistPanel.style.cssText='max-width:250px;white-space:pre-line';const heistSummary=document.createElement('summary');heistSummary.textContent='🚓 Teammissie';heistPanel.append(heistSummary);for(const [role,label] of [['robber','Overvaller'],['police','Politie']]){const b=document.createElement('button');b.textContent=label;b.onclick=()=>sock.emit('car-heist-role',{role});heistPanel.append(b);}const heistStart=document.createElement('button');heistStart.textContent='Start teammissie (90s)';heistStart.onclick=()=>sock.emit('car-heist-start');const heistText=document.createElement('div');heistPanel.append(heistStart,heistText);racePanel.append(heistPanel);let heistData=null;const heistMarkers=[];sock.on('car-heist',d=>{heistData=d;heistPanel.open=true;});setInterval(()=>{heistStart.hidden=room?.host!==sock.id;const d=heistData,active=!!(room?.started&&d&&d.endAt>Date.now());if(!d||!room?.started){heistText.textContent='Kies je rol en laat de host starten.';for(const m of heistMarkers)m.visible=false;return;}const me=d.players.find(p=>p.id===sock.id);heistText.textContent=(active?'Tijd: '+Math.ceil((d.endAt-Date.now())/1000)+'s':d.endAt?'Eindstand':'Kies rol')+'\nJij: '+(me?.role==='police'?'Politie: onderschep overvallers met buit':me?.loot?'Breng buit naar groene ring':'Haal buit bij gele ring')+'\nOvervallers '+d.teamScore+' · Politie '+d.policeScore+'\n'+d.players.map(p=>p.name+' · '+p.role+' · '+p.score).join('\n');if(active&&!heistMarkers.length){for(const [i,[x,z]] of [...d.sites,d.base].entries()){const m=new THREE.Mesh(new THREE.TorusGeometry(4,.3,8,28),new THREE.MeshBasicMaterial({color:i===2?0x33ff99:0xffdd44}));m.rotation.x=-Math.PI/2;m.position.set(x,.5,z);scene.add(m);heistMarkers.push(m);}}for(const m of heistMarkers)m.visible=active;},250);
 panel.addEventListener('keydown',e=>e.stopPropagation());panel.addEventListener('keyup',e=>e.stopPropagation());
 const refresh=()=>{if(sock.connected)sock.emit('side-list',{mode});};
 if(mode==='car'){
  carPoliceRequest=off=>{if(sock.connected)sock.emit('car-police-setting',{off});};
  carPunchSend=facing=>{if(room?.started&&sock.connected)sock.emit('car-punch',{yaw:facing});};
  carPeerTick=dt=>draw.tick?.(dt);carMapPeers=peers;
  carShotSend=(weapon,yaw)=>{if(!room?.started||!sock.connected)return false;sock.emit('car-shot',{weapon,yaw});return true;};
  sock.on('car-shot',d=>{if(!room?.started||!room.members.some(p=>p.id===d?.id)||!Object.hasOwn(FredCarWeapons.weapons,d.weapon))return;
   if(d.id===sock.id){if(d.targetId)say('Schot geregistreerd');return;}
   draw.shoot?.(d.id,d.yaw);const a=new THREE.Vector3(d.x,d.y+1.15,d.z),f=new THREE.Vector3(Math.sin(d.yaw),0,Math.cos(d.yaw));
   const clear=carTrace(a,f,d.range);carTracer(a,f,clear);
   if(d.targetId===sock.id&&!inCar&&carRoot.classList.contains('active')&&clear>=d.range-.15){footHP=Math.max(0,footHP-d.damage);walkRig.hit=0;say('Geraakt! '+footHP+' HP');if(!footHP){footHP=100;player.position.copy(safeCityPosition(new THREE.Vector3(0,0,-6),.48,0,safeP));walkPush.set(0,0,0);walkVel.set(0,0,0);vertical=0;onGround=true;say('Opnieuw gestart · wapens behouden');}}
  });
  sock.on('car-punch',d=>{if(!room?.started||!room.members.some(p=>p.id===d?.id))return;if(d.id!==sock.id)draw.punch?.(d.id,d.yaw);if(d.targetId===sock.id&&!inCar){walkPush.set(Math.sin(d.yaw)*4.5,0,Math.cos(d.yaw)*4.5);walkRig.hit=0;say('👊 Geraakt!');}else if(d.id===sock.id&&d.targetId){say('👊 Speler geraakt!');}if(d.targetId&&d.targetId!==sock.id)draw.hit?.(d.targetId);});
 }
 const render=d=>{room=d;if(mode==='car'){carRoomPoliceOff=d.noPolice===true;carRoomHost=d.host===sock.id;carRoomStarted=d.started===true;renderCarPoliceChoice();}start.disabled=d.started||d.host!==sock.id;status.textContent='Code: '+d.code+' | '+(d.started?'Spelen':'Lobby')+' | '+d.members.map(p=>p.name+(p.id===d.host?' (host)':'')).join(' · ');if(d.started&&activeCode!==d.code){try{onStart();activeCode=d.code;sock.emit('car-heist-sync');}catch(e){console.error(e);status.textContent='Startfout: '+e.message;}}};
 const clear=()=>{room=null;if(mode==='car'){carRoomPoliceOff=null;carRoomHost=false;carRoomStarted=false;renderCarPoliceChoice();}raceData=null;driftData=null;heistData=null;raceRender();activeCode=null;peers.clear();draw(peers);start.disabled=true;status.textContent='Niet verbonden met kamer';};
 make.onclick=()=>sock.emit('side-join',{mode,name:name.value,visibility:panel.querySelector('select').value,...(mode==='car'?{noPolice:carLobbyPoliceOff}:{})});enter.onclick=()=>{if(join.value.trim())sock.emit('side-join',{mode,name:name.value,code:join.value});};leave.onclick=()=>{sock.emit('side-leave');clear();refresh();};search.onclick=refresh;start.onclick=()=>sock.emit('side-start');
 sock.on('connect',()=>{status.textContent='Online verbonden';refresh();});sock.on('connect_error',()=>status.textContent='Server niet bereikbaar');
 sock.on('side-list',rows=>{results.replaceChildren();for(const r of rows){const b=document.createElement('button');b.style.cssText='display:block;width:100%;margin-top:5px';b.textContent=r.code+' · '+r.members[0]?.name+' · '+r.members.length+'/6 · '+(r.started?'Speelt':'Lobby')+' · JOIN';b.disabled=room?.code===r.code;b.onclick=()=>sock.emit('side-join',{mode,name:name.value,code:r.code});results.append(b);}if(!rows.length)results.textContent='Geen openbare kamers';});
 sock.on('side-joined',d=>{raceData=null;driftData=null;heistData=null;peers.clear();draw(peers);activeCode=null;render(d);refresh();});sock.on('side-update',d=>{if(room?.code===d.code)render(d);});sock.on('side-error',d=>status.textContent=d);sock.on('side-state',d=>{if(room?.started&&room.members.some(p=>p.id===d.id)){peers.set(d.id,d);draw(peers);}});sock.on('side-left',id=>{peers.delete(id);draw(peers);});sock.on('disconnect',clear);
 setInterval(refresh,3000);setInterval(()=>{if(!room?.started)return;try{const d=read();if(d&&sock.connected)sock.emit('side-state',d);}catch(e){console.error(e);status.textContent='Synchronisatiefout: '+e.message;}},100);refresh();
}
function namePlate(T,name){const c=document.createElement('canvas');c.width=512;c.height=96;const x=c.getContext('2d');x.fillStyle='#101b2cdd';x.fillRect(0,0,512,96);x.font='bold 38px Arial';x.textAlign='center';x.textBaseline='middle';x.fillStyle='white';x.fillText(String(name).slice(0,18),256,48,490);const m=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),depthTest:true}));m.scale.set(2.5,.47,1);return m;}
function peerModels(T,scene,car){
 const models=new Map();
 const draw=peers=>{
  for(const [id,m] of models)if(!peers.has(id)){scene.remove(m);m.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose();}});models.delete(id);}
  for(const [id,p] of peers){let m=models.get(id);const driving=!!(car&&p.driving);
   if(!m){m=new T.Group();const vehicle=new T.Group(),rig=makeWalkingRig(T,0xe34b50),human=rig.root;
    const part=(g,w,h,d,x,y,z,color)=>{const a=new T.Mesh(new T.BoxGeometry(w,h,d),new T.MeshStandardMaterial({color}));a.position.set(x,y,z);g.add(a);return a;};
    part(vehicle,2,.75,4,0,0,0,0xe34b50);part(vehicle,1.55,.7,1.9,0,.68,-.1,0x263e55);
    for(const x of [-1,1])for(const z of [-1,1]){const w=new T.Mesh(new T.CylinderGeometry(.38,.38,.24,16),new T.MeshStandardMaterial({color:0x171717}));w.rotation.z=Math.PI/2;w.position.set(x*.98,-.28,z*1.25);vehicle.add(w);}
    for(const x of [-.65,.65])part(vehicle,.4,.18,.05,x,.1,-2.02,0xffeeaa);
    m.add(vehicle,human);m.userData={vehicle,human,rig,driving,target:new T.Vector3(p.x,p.y,p.z),yaw:p.yaw,speed:0,ground:true};
    const tag=namePlate(T,p.name);tag.position.y=2.35;m.add(tag);scene.add(m);models.set(id,m);m.position.copy(m.userData.target);m.rotation.y=p.yaw;
   }
   const u=m.userData;u.target.set(p.x,p.y,p.z);u.yaw=p.yaw;u.speed=Number.isFinite(p.walkSpeed)?p.walkSpeed:0;u.ground=p.onGround!==false;
   if(u.driving!==driving||m.position.distanceTo(u.target)>12){m.position.copy(u.target);m.rotation.y=u.yaw;u.rig.blend=0;u.rig.punch=1;u.animSpeed=0;}
   u.driving=driving;u.vehicle.visible=driving;if(car&&u.vehicle.children[0]?.material?.color)u.vehicle.children[0].material.color.set(/^#[0-9a-f]{6}$/i.test(p.carColor||'')?p.carColor:'#e34b50');u.human.visible=!driving;u.rig.armed=!driving&&Object.hasOwn(FredCarWeapons.weapons,p.footWeapon);
  }
 };
 draw.tick=dt=>{for(const m of models.values()){
  const u=m.userData,oldX=m.position.x,oldZ=m.position.z;
  m.position.lerp(u.target,1-Math.exp(-dt*18));m.rotation.y+=Math.atan2(Math.sin(u.yaw-m.rotation.y),Math.cos(u.yaw-m.rotation.y))*(1-Math.exp(-dt*18));
  if(!u.driving){const moved=dt>0?Math.hypot(m.position.x-oldX,m.position.z-oldZ)/dt:0;u.animSpeed=(u.animSpeed||0)+((u.speed>.05?Math.min(8,moved):0)-(u.animSpeed||0))*(1-Math.exp(-dt*16));stepWalkingRig(u.rig,dt,u.animSpeed,u.ground);}
 }};
 draw.punch=(id,yaw)=>{const m=models.get(id);if(m&&!m.userData.driving){m.rotation.y=yaw;m.userData.yaw=yaw;startWalkPunch(m.userData.rig);}};
 draw.shoot=(id,yaw)=>{const m=models.get(id);if(m&&!m.userData.driving){m.rotation.y=yaw;m.userData.yaw=yaw;m.userData.rig.armed=true;m.userData.rig.shot=0;}};
 draw.hit=id=>{const m=models.get(id);if(m&&!m.userData.driving)m.userData.rig.hit=0;};
 return draw;
}

queueMicrotask(()=>{if(window.io)setupSideRoom('car',()=>started&&document.getElementById('gta').classList.contains('active')?{x:(inCar?inCar.g:player).position.x,y:(inCar?inCar.g:player).position.y,z:(inCar?inCar.g:player).position.z,yaw:inCar?inCar.g.rotation.y:walkFacing,score:cash,carColor:inCar?'#'+inCar.g.children[0].material.color.getHexString():'',driving:!!inCar,drifting:!!inCar&&driftRun>0,walkSpeed:inCar?0:walkSpeed,footWeapon:inCar?'':carEquipped,onGround:inCar?!carAirborne:onGround}:null,peerModels(THREE,scene,true),document.getElementById('gta'),()=>{carRunPoliceOff=carRoomPoliceOff===true;if(!started)startGame(false,false);else syncPoliceState();say("Online gestart. Klik in het spel om te sturen.");});});
// Madness weapon shop and street map. Local garage currency is shared with car purchases.
const carRoot=document.getElementById('gta'),carDialog=document.createElement('dialog');carDialog.id='fredCarMapShop';carDialog.style.cssText='background:#142333;color:#fff;border:1px solid #7991a5;border-radius:12px;width:min(92vw,650px);max-height:88dvh;overflow:auto;padding:14px;';carRoot.append(carDialog);
const carMapButton=document.createElement('button');carMapButton.id='fredCarMap';carMapButton.textContent='🗺 Kaart';carMapButton.style.cssText='position:absolute;top:8px;left:50%;transform:translateX(-50%);z-index:7;font-size:13px;padding:8px 13px';carMapButton.hidden=true;carRoot.append(carMapButton);carMapButton.onclick=openCarMap;
const footHUD=document.createElement('div');footHUD.id='fredCarFootHUD';footHUD.style.cssText='position:absolute;top:45px;left:50%;transform:translateX(-50%);z-index:7;display:flex;gap:5px;align-items:center;background:#122335d9;color:white;font-size:12px;border-radius:8px;padding:5px;white-space:nowrap';footHUD.style.display='none';carRoot.append(footHUD);
const footLabel=document.createElement('span'),footCycle=document.createElement('button'),footShop=document.createElement('button');footCycle.textContent='Wissel';footShop.textContent='Gunshop';for(const b of [footCycle,footShop])b.style.cssText='font-size:12px;padding:7px 9px';window.FRED_CAR_WEAPON=()=>!!carEquipped;footCycle.onclick=cycleCarWeapon;footShop.onclick=openCarGunshop;footHUD.append(footLabel,footCycle,footShop);
const carWeapons=FredCarWeapons.weapons;let mapCanvas=null,waypoint=null,mapTick=0;
function carDialogOpen(title){if(carDialog.open)carDialog.close();for(const k in keys)keys[k]=false;if(document.pointerLockElement)document.exitPointerLock();carDialog.replaceChildren();const h=document.createElement('h2');h.textContent=title;const close=document.createElement('button');close.textContent='Sluiten';close.onclick=()=>carDialog.close();carDialog.append(h,close);carDialog.showModal();}
carDialog.addEventListener('close',()=>{mapCanvas=null;garageSession=null;for(const k in keys)keys[k]=false;});carDialog.addEventListener('keydown',e=>e.stopPropagation());

const garageButton=document.createElement('button');garageButton.id='fredCarTuning';garageButton.textContent='🔧 Garage';garageButton.style.cssText='position:absolute;top:48px;left:50%;transform:translateX(-50%);z-index:8;padding:9px 14px;font-size:14px';garageButton.hidden=true;carRoot.append(garageButton);garageButton.onclick=openTuningGarage;
let garageSession=null,garageEntered=null;
function garageEligible(){return started&&!gameOver&&inCar&&!carAirborne&&!deadT&&!carFlyActive&&tuning.inside(inCar.g.position);}
function openTuningGarage(){const site=garageEligible();if(!site){say('Rijd naar binnen bij Fred Customs (T op de kaart).');return;}if(Math.abs(carSpeed)>8){say('Rem af om de garage te openen.');return;}if(carDialog.open||document.getElementById('shopOverlay').classList.contains('open'))return;
 garageEntered=site;carSpeed=carSlip=0;launchV.set(0,0,0);carDialogOpen('🔧 Fred Customs');garageSession={site,car:inCar,type:type1};const content=document.createElement('div');carDialog.append(content);
 const valid=()=>carDialog.open&&garageSession?.car===inCar&&garageSession?.type===type1&&garageEligible()===site;
 function draw(){content.replaceChildren();const h=document.createElement('h3');h.textContent=carTypes[type1].n+' · $'+Math.floor(cash);content.append(h);
 const status=document.createElement('p');status.textContent='Schade: '+Math.round(damage)+'% · Driftrecord: '+Math.floor(driftBest)+' m';content.append(status);
 const row=(title,desc,action,disabled,fn)=>{const r=document.createElement('div');r.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 0;border-bottom:1px solid #536576;';const t=document.createElement('div'),b=document.createElement('button');t.textContent=title;const sub=document.createElement('small');sub.style.cssText='display:block;color:#b5c6d6;margin-top:3px';sub.textContent=desc;t.append(sub);b.textContent=action;b.disabled=disabled;b.style.cssText='min-height:44px;min-width:100px';b.onclick=()=>{if(!valid()){carDialog.close();return;}fn();saveGarage();updateShop();updateMissionHud();draw();};r.append(t,b);content.append(r);};
 const repairPrice=Math.ceil(damage*2);row('Reparatie','Herstel alle autoschade',damage<=0?'In orde':'$'+repairPrice,damage<=0||cash<repairPrice,()=>{if(cash>=repairPrice&&damage>0){cash-=repairPrice;damage=0;showCarDamage(inCar.g,0);}});
 for(const [k,up] of Object.entries(tuning.upgrades)){const cost=tuning.price(tune,k);row(up.name+' · '+tune[k]+'/3',up.desc,cost===null?'MAX':'$'+cost,cost===null||cash<cost,()=>{const left=tuning.purchase(tune,k,cash);if(left!==null)cash=left;});}
 const label=document.createElement('p');label.textContent='Lakkleur · $75';content.append(label);const palette=document.createElement('div');palette.style.cssText='display:flex;flex-wrap:wrap;gap:8px;';for(const color of tuning.colors){const b=document.createElement('button');b.style.cssText='min-width:44px;min-height:44px;background:'+color+';border:2px solid '+(tune.color===color?'#fff':'#8299a9');b.textContent=tune.color===color?'✓':'';b.setAttribute('aria-label','Lak '+color+' voor $75');b.disabled=cash<75||tune.color===color;b.onclick=()=>{if(!valid()||cash<75||tune.color===color)return;cash-=75;tune.color=color;applyTunedLook(inCar,type1);saveGarage();updateShop();updateMissionHud();draw();};palette.append(b);}content.append(palette);
 const hint=document.createElement('p');hint.textContent='Upgrades worden per automodel op dit apparaat opgeslagen. Sluit het menu en rijd verder.';content.append(hint);
 }draw();
}
function garageTick(){const site=garageEligible();garageButton.hidden=!site||carDialog.open||!!document.getElementById('shopOverlay').classList.contains('open');if(!inCar||!tuning.near(inCar.g.position))garageEntered=null;if(garageSession&&!site&&carDialog.open)carDialog.close();if(site&&!garageEntered&&!carDialog.open&&Math.abs(carSpeed)<=8&&!document.getElementById('shopOverlay').classList.contains('open')&&document.getElementById('fredAdminOverlay')?.getAttribute('aria-hidden')!=='false')openTuningGarage();}

function cycleCarWeapon(){if(inCar)return;const choices=['',...Object.keys(carWeapons).filter(k=>Object.hasOwn(carInventory,k))];carEquipped=choices[(choices.indexOf(carEquipped)+1)%choices.length];walkRig.armed=!!carEquipped;say(carEquipped?carWeapons[carEquipped].name:'Vuisten');}
function openCarGunshop(){if(!started||gameOver||inCar||!FredCarWeapons.nearShop(player.position)){say('Stap uit bij een Gunshop (zie kaart · N).');return;}carDialogOpen('Gunshop');const content=document.createElement('div');carDialog.append(content);
 function draw(){content.replaceChildren();const balance=document.createElement('p');balance.textContent='Saldo: $'+Math.floor(cash);content.append(balance);
 for(const [id,w] of Object.entries(carWeapons)){const row=document.createElement('div');row.style.cssText='padding:10px 0;border-bottom:1px solid #526376;display:flex;flex-wrap:wrap;gap:6px;align-items:center';const name=document.createElement('strong');name.textContent=w.name+(Object.hasOwn(carInventory,id)?' · '+carInventory[id]+' munitie':' · $'+w.price);row.append(name);
 const buy=document.createElement('button'),owned=Object.hasOwn(carInventory,id);buy.textContent=owned?'Munitie +'+w.pack+' · $'+w.ammoPrice:'Kopen';buy.disabled=cash<(owned?w.ammoPrice:w.price)||(owned&&carInventory[id]>=999);buy.onclick=()=>{if(inCar||!FredCarWeapons.nearShop(player.position))return carDialog.close();const cost=owned?w.ammoPrice:w.price;if(cash<cost)return;cash-=cost;carInventory[id]=Math.min(999,(owned?carInventory[id]+w.pack:w.ammo));carEquipped=id;saveGarage();updateMissionHud();draw();};row.append(buy);if(owned){const equip=document.createElement('button');equip.textContent='Selecteer';equip.onclick=()=>{carEquipped=id;carDialog.close();};row.append(equip);}content.append(row);}}
 draw();}
function carTrace(a,f,range){for(let d=.35;d<range;d+=.3){const x=a.x+f.x*d,z=a.z+f.z*d;for(const b of nearbyCity(x,z,.1))if(a.y>(b.bottom||0)&&a.y<b.h&&Math.abs(x-b.x)<b.w/2&&Math.abs(z-b.z)<b.d/2)return d;}return range;}
function carTracer(a,f,range){const end=a.clone().addScaledVector(f,range),geo=new THREE.BufferGeometry().setFromPoints([a,end]),m=new THREE.Line(geo,new THREE.LineBasicMaterial({color:0xffda84,transparent:true,opacity:.85}));scene.add(m);setTimeout(()=>{scene.remove(m);geo.dispose();m.material.dispose();},95);}
function carFootAction(){if(!started||inCar||carDialog?.open||!carRoot.classList.contains('active'))return;if(!carEquipped)return punchPlayer1();const w=carWeapons[carEquipped],t=performance.now();if(t-carShotAt<w.delay)return;if(!carInventory[carEquipped]){say('Geen munitie. Bezoek een Gunshop.');return;}carShotAt=t;raiseCityHeat(.8);alarmCrowd(player.position,24);carInventory[carEquipped]--;saveGarage();walkFacing=yaw;player.rotation.y=yaw;walkRig.armed=true;walkRig.shot=0;const a=player.position.clone().add(new THREE.Vector3(0,1.15,0)),f=new THREE.Vector3(Math.sin(yaw),0,Math.cos(yaw)),range=carTrace(a,f,w.range);carTracer(a,f,range);carShotSend?.(carEquipped,yaw);
 let best=null,dist=range;for(const p of peds){if(!p.g.visible||p.down>0||Math.abs(p.g.position.y-player.position.y)>1.3)continue;const dx=p.g.position.x-a.x,dz=p.g.position.z-a.z,d=dx*f.x+dz*f.z;if(d>.1&&d<dist&&Math.abs(dx*f.z-dz*f.x)<.6){best=p;dist=d;}}if(best){best.down=1.5;best.fly=0;best.g.rotation.z=1.35;say(best.cop?'Agent geraakt!':'Treffer');}}
function openCarMap(){if(!started||gameOver||document.getElementById('shopOverlay').classList.contains('open'))return;carDialogOpen('Stadskaart');const legend=document.createElement('p');legend.textContent='▲ Jij  ·  ● Speler  ·  G Gunshop  ·  T Tuninggarage  ·  $ Missie  ·  H Safehouse  ·  J Activiteiten  ·  Bk Bank  ·  + Zorg  ·  D Autodealer  ·  R Schans  ·  S Stuntsnelweg  ·  ▲ Bergen  ·  B Brug  ·  ☆ Routepunt';legend.style.fontSize='12px';carDialog.append(legend);mapCanvas=document.createElement('canvas');mapCanvas.width=620;mapCanvas.height=620;mapCanvas.style.cssText='width:100%;max-height:59dvh;object-fit:contain;touch-action:manipulation;cursor:crosshair;display:block';carDialog.append(mapCanvas);const info=document.createElement('p');info.textContent='Wereld: 16.040 × 16.040 game-eenheden. Tik op de kaart om een routepunt te plaatsen.';carDialog.append(info);const destinations=[['North Coast – vierbaansweg',400,-800],['Pacific Heights – heuvels',240,-680],['Redwood Ridge – bosweg',800,-520]];for(const [name,x,z] of destinations){const b=document.createElement('button');b.textContent='GPS: '+name;b.onclick=()=>{waypoint={x,z};drawCarMap();carDialog.close();};carDialog.append(b);}const clear=document.createElement('button');clear.textContent='Routepunt wissen';clear.onclick=()=>{waypoint=null;drawCarMap();};carDialog.append(clear);mapCanvas.onclick=e=>{const r=mapCanvas.getBoundingClientRect(),size=Math.min(r.width,r.height),x=(e.clientX-r.left-(r.width-size)/2)/size,z=(e.clientY-r.top-(r.height-size)/2)/size;if(x<0||x>1||z<0||z>1)return;waypoint={x:Math.max(-MAP_LIMIT,Math.min(MAP_LIMIT,(x-.5)*WORLD_LEN)),z:Math.max(-MAP_LIMIT,Math.min(MAP_LIMIT,(z-.5)*WORLD_LEN))};drawCarMap();};drawCarMap();}
function drawCarMap(){if(!mapCanvas||!carDialog.open)return;const g=mapCanvas.getContext('2d'),n=mapCanvas.width,k=n/WORLD_LEN,X=x=>n/2+x*k,Z=z=>n/2+z*k;g.drawImage(cityMapBase,0,0,n,n);
 function marker(x,z,label,color,r=9){g.beginPath();g.arc(X(x),Z(z),r,0,Math.PI*2);g.fillStyle=color;g.fill();g.fillStyle='#142333';g.font='bold 12px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(label,X(x),Z(z));}
 g.font="bold 10px Arial";g.fillStyle="#e4eadc";g.textAlign="center";for(const [x,z,label] of regionLandmarks){g.fillText(label,X(x),Z(z)-8);}for(const r of ramps)marker(r.x,r.z,'R','#edaa57',7);for(const m of mountainLots)marker(m.x,m.z,'▲','#a2d4a0',9);marker(16,-320,'S','#a6c8ff',10);for(const i of [-6,-2,2,6]){marker(i*40,(R1.z0+R1.z1)/2,'B','#b5c5ce',6);marker((R2.x0+R2.x1)/2,i*40,'B','#b5c5ce',6);}for(const s of FredCarWeapons.shops)marker(s.x,s.z,'G','#ffcf69',11);for(const s of tuning.sites)marker(s.x,s.z,'T','#65e9e2',11);for(const s of cityServices)marker(s.x,s.z,s.icon,s.color,10);if(cityJob?.state==='active'){const dest=cityJob.points[cityJob.index];marker(dest.x,dest.z,'J','#ffeb86',12);}if(!carrying)marker(robber.position.x,robber.position.z,'$','#ffdf6b');marker(safehouse.position.x,safehouse.position.z,'H','#78e0a1');for(const p of carMapPeers.values())marker(p.x,p.z,'●','#8ed8ff',6);const pos=(inCar?inCar.g:player).position;
 const routeGoal=cityJob?.state==='active'?cityJob.points[cityJob.index]:waypoint;if(routeGoal){g.setLineDash([6,5]);g.strokeStyle='#e2bbff';g.lineWidth=2;g.beginPath();g.moveTo(X(pos.x),Z(pos.z));for(const p of cityRouteCached(pos,routeGoal))g.lineTo(X(p.x),Z(p.z));g.lineTo(X(routeGoal.x),Z(routeGoal.z));g.stroke();g.setLineDash([]);marker(routeGoal.x,routeGoal.z,cityJob?.state==='active'?'J':'☆','#e2bbff');}g.save();g.translate(X(pos.x),Z(pos.z));g.rotate(-(inCar?inCar.g.rotation.y:walkFacing));g.fillStyle='#fff';g.strokeStyle='#182a39';g.beginPath();g.moveTo(0,12);g.lineTo(-8,-8);g.lineTo(0,-4);g.lineTo(8,-8);g.closePath();g.fill();g.stroke();g.restore();}
let carSpeedRecord=0,carWeather='clear',carHudTime=0,stuntActive=false,stuntIndex=0,stuntTime=0,stuntBest=0;try{stuntBest=+localStorage.getItem('fredStuntBest')||0}catch{}try{carSpeedRecord=Number(localStorage.getItem('fredSpeedRecord'))||0;}catch{}
const speedHud=document.createElement('div');speedHud.id='fredCarSpeed';speedHud.style.cssText='position:absolute;bottom:15%;right:12px;z-index:5;background:#111b;color:white;padding:8px;border-radius:8px;pointer-events:none';speedHud.hidden=true;document.getElementById('gta').append(speedHud);
const secretSites=[[-80,-80],[40,120],[120,-40],[-40,-120]].map(([x,z])=>({x,z,y:1.3,name:'Geheime schat'})).concat(secretPlatforms);let secretFound=new Set();try{secretFound=new Set(JSON.parse(localStorage.getItem('fredCarSecrets')||'[]'))}catch{}
const secrets=secretSites.map((site,i)=>{const m=new THREE.Mesh(new THREE.OctahedronGeometry(.65),new THREE.MeshBasicMaterial({color:i<4?0xffcf57:0x9df6ff}));m.position.set(site.x,site.y,site.z);m.visible=!secretFound.has(i);scene.add(m);return m;});
function secretUpdate(dt){if(gameOver)return;const pos=(inCar?inCar.g:player).position;secrets.forEach((m,i)=>{if(!m.visible)return;m.rotation.y+=dt*2;if(Math.hypot(pos.x-m.position.x,pos.z-m.position.z)<2.5&&Math.abs(pos.y-m.position.y)<(i<4?2:1.2)){m.visible=false;secretFound.add(i);const prize=i<4?150:i<8?500:1000;cash+=prize;saveGarage();updateMissionHud();try{localStorage.setItem('fredCarSecrets',JSON.stringify([...secretFound]))}catch{}say(secretSites[i].name+'! +'+prize+' munten · '+secretFound.size+'/'+secrets.length);}});}
function showCarDamage(g,d){if(!g||g.children.length<6)return;const cabin=g.children[1];if(!g.userData.damagePose){g.userData.damagePose={y:cabin.position.y,z:cabin.position.z,rx:cabin.rotation.x};}const p=g.userData.damagePose,t=Math.max(0,Math.min(1,d/100));cabin.position.y=p.y-.22*t;cabin.position.z=p.z+.16*t;cabin.rotation.x=p.rx+.28*t;for(let i=2;i<6;i++)g.children[i].visible=d<(i===2?82:i===3?95:110);}
const weatherButton=document.createElement('button');weatherButton.id='fredCarWeather';window.FredCarWeather=()=>{if(window.FRED_OWNER_AUTHORIZED===true)weatherButton.click();};weatherButton.textContent='Weer: helder';weatherButton.style.cssText='position:absolute;bottom:10%;right:12px;z-index:6';document.getElementById('gta').append(weatherButton);weatherButton.onclick=()=>{const list=['clear','fog','rain','snow','storm'];carWeather=list[(list.indexOf(carWeather)+1)%list.length];weatherButton.textContent='Weer: '+({clear:'helder',fog:'mist',rain:'regen',snow:'sneeuw',storm:'onweer'}[carWeather]);};
const recoveryButton=document.createElement('button');recoveryButton.textContent='Auto vrijzetten';recoveryButton.style.cssText='position:absolute;bottom:12%;right:12px;z-index:6';recoveryButton.hidden=true;document.getElementById('gta').append(recoveryButton);
function manualRecovery(){if(!started||!inCar||carAirborne||carFlyActive||deadT>0||Math.abs(carSpeed)>2||!document.getElementById('gta').classList.contains('active'))return;if(recoverVehicle(inCar,type1,safeP,3)){carSpeed=carSlip=0;lastGh=groundHeightAt(inCar.g.position);say('Auto vrijgezet');}else say('Geen vrije plek gevonden');}
recoveryButton.addEventListener('click',manualRecovery);addEventListener('keydown',e=>{if(e.code==='KeyR'&&!e.repeat&&!carDialog.open&&e.target.tagName!=='INPUT')manualRecovery();});
const stuntButton=document.createElement('button');stuntButton.id='fredCarStunt';stuntButton.textContent='Stuntparcours';stuntButton.style.cssText='position:absolute;bottom:5%;right:12px;z-index:6';document.getElementById('gta').append(stuntButton);const stuntRing=new THREE.Mesh(new THREE.TorusGeometry(4,.13,8,36),new THREE.MeshBasicMaterial({color:0x79f0bd}));scene.add(stuntRing);stuntRing.rotation.x=Math.PI/2;stuntRing.visible=false;stuntButton.onclick=()=>{if(!inCar)return say('Stap eerst in een auto.');stuntActive=!stuntActive;stuntIndex=0;stuntTime=0;stuntRing.visible=stuntActive;stuntButton.textContent=stuntActive?'Stop stuntparcours':'Stuntparcours';};function stuntUpdate(dt){if(!stuntActive)return;if(!inCar||gameOver){stuntActive=false;stuntRing.visible=false;stuntButton.textContent='Stuntparcours';return;}stuntTime+=dt;const rp=ramps[stuntIndex];if(!rp)return;stuntRing.position.set(rp.x,1.2,rp.z);if(Math.hypot(inCar.g.position.x-rp.x,inCar.g.position.z-rp.z)<12&&carAirborne){stuntIndex++;if(stuntIndex===Math.min(4,ramps.length)){stuntActive=false;stuntRing.visible=false;stuntButton.textContent='Stuntparcours';if(!stuntBest||stuntTime<stuntBest){stuntBest=stuntTime;try{localStorage.setItem('fredStuntBest',String(stuntBest))}catch{}}say('Stuntparcours: '+stuntTime.toFixed(1)+' sec · record '+stuntBest.toFixed(1));}else say('Sprong '+stuntIndex+'/4');}}
const weatherCanvas=document.createElement('canvas');weatherCanvas.style.cssText='position:absolute;inset:0;width:100%;height:100%;z-index:3;pointer-events:none';document.getElementById('gta').append(weatherCanvas);const weatherCtx=weatherCanvas.getContext('2d');
let cityWeatherElapsed=0;function drawCarWeather(dt){if(!weatherCtx)return;const wet=['rain','snow','storm'].includes(carWeather);weatherCanvas.style.visibility=wet?'visible':'hidden';if(!wet)return;if((cityWeatherElapsed+=dt)<1/(cityDetailLevel?25:15))return;cityWeatherElapsed=0;const w=Math.max(1,weatherCanvas.clientWidth),h=Math.max(1,weatherCanvas.clientHeight);if(weatherCanvas.width!==w||weatherCanvas.height!==h){weatherCanvas.width=w;weatherCanvas.height=h;}weatherCtx.clearRect(0,0,w,h);if(!['rain','snow','storm'].includes(carWeather))return;if(carWeather==='storm'&&localStorage.getItem('fredPerformance')!=='1'&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&dayClock%9<.10){weatherCtx.fillStyle='rgba(185,205,255,.10)';weatherCtx.fillRect(0,0,w,h);}weatherCtx.strokeStyle=(carWeather==='rain'||carWeather==='storm')?'#abcde866':'#ffffff99';weatherCtx.lineWidth=1;weatherCtx.beginPath();for(let n=0;n<(cityDetailLevel?65:32);n++){const x=((n*197+dayClock*((carWeather==='rain'||carWeather==='storm')?-70:12))%w+w)%w,y=(n*127+dayClock*((carWeather==='rain'||carWeather==='storm')?480:55))%h;weatherCtx.moveTo(x,y);weatherCtx.lineTo(x+((carWeather==='rain'||carWeather==='storm')?-5:2),y+((carWeather==='rain'||carWeather==='storm')?18:2));}weatherCtx.stroke();}
// City activities use the same collision geometry and roads as the existing map.
const cityGraph=cityLife.buildGraph(WORLD_GRID,(x,z)=>{const p=new THREE.Vector3(x,.72,z);p.y=.72+baseHeight(p);return !onRamp(p)&&!inWater(p)&&!cityBlocked(p,1.8,.72);});
const cityCenter=cityGraph.has('0,0')?'0,0':cityGraph.keys().next().value;
const cityConnected=new Set(cityCenter?[cityCenter]:[]),cityQueue=[...cityConnected];for(let i=0;i<cityQueue.length;i++)for(const id of cityGraph.get(cityQueue[i])||[])if(!cityConnected.has(id)){cityConnected.add(id);cityQueue.push(id);}
const cityNodes=[...cityConnected].map(cityLife.point);
function cityService(kind,icon,color,tx,tz){const pool=cityNodes.filter(p=>!nearWater({...p,y:0},10)&&cityServices.every(s=>cityLife.distance(s,p)>65));const p=pool.sort((a,b)=>Math.hypot(a.x-tx,a.z-tz)-Math.hypot(b.x-tx,b.z-tz))[0];if(p)cityServices.push({...p,kind,icon,color});}
const cityServices=[];cityService('jobs','J','#ffd76b',-160,-160);cityService('jobs','J','#ffd76b',160,160);cityService('bank','Bk','#91e7ae',80,-160);cityService('bank','Bk','#91e7ae',-200,200);cityService('health','+','#f4a1ad',240,-200);cityService('health','+','#f4a1ad',-240,80);cityService('dealer','D','#91d5ff',40,240);cityService('jobs','J','#ffd76b',800,160);cityService('jobs','J','#ffd76b',-760,-440);cityService('bank','Bk','#91e7ae',-680,600);cityService('health','+','#f4a1ad',480,-720);cityService('dealer','D','#91d5ff',840,800);cityService('jobs','J','#ffd76b',1440,-520);cityService('jobs','J','#ffd76b',-1400,600);cityService('bank','Bk','#91e7ae',0,-1400);cityService('health','+','#f4a1ad',-1360,-600);cityService('dealer','D','#91d5ff',1240,880);cityService('jobs','J','#ffd76b',120,1440);cityService('jobs','J','#ffd76b',-2200,800);cityService('health','+','#f4a1ad',-2000,2000);cityService('bank','Bk','#91e7ae',1000,2200);cityService('dealer','D','#91d5ff',2200,-400);
const cityServiceRings=cityServices.map(s=>{const ring=new THREE.Mesh(new THREE.TorusGeometry(3,.13,8,32),new THREE.MeshBasicMaterial({color:s.color}));ring.rotation.x=-Math.PI/2;ring.position.set(s.x,terrainHeight(s.x,s.z)+.18,s.z);scene.add(ring);const signCanvas=document.createElement('canvas');signCanvas.width=256;signCanvas.height=64;const ink=signCanvas.getContext('2d');ink.fillStyle='#132334';ink.fillRect(0,0,256,64);ink.strokeStyle=s.color;ink.lineWidth=5;ink.strokeRect(3,3,250,58);ink.fillStyle=s.color;ink.font='bold 25px Arial';ink.textAlign='center';ink.textBaseline='middle';ink.fillText(s.kind==='jobs'?'ACTIVITEITEN':s.kind==='bank'?'FRED BANK':s.kind==='health'?'ZORGPOST':'AUTODEALER',128,32);const sign=new THREE.Sprite(new THREE.SpriteMaterial({map:new THREE.CanvasTexture(signCanvas),transparent:true}));sign.position.set(s.x,4.2,s.z);sign.scale.set(7,1.75,1);scene.add(sign);return ring;});
const cityJobRing=new THREE.Mesh(new THREE.TorusGeometry(4,.22,8,36),new THREE.MeshBasicMaterial({color:0xffe087}));cityJobRing.rotation.x=-Math.PI/2;cityJobRing.visible=false;scene.add(cityJobRing);
const cityJobBeam=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,7,10),new THREE.MeshBasicMaterial({color:0xffe087,transparent:true,opacity:.35}));cityJobBeam.visible=false;scene.add(cityJobBeam);
let fullRouteKey="",fullRouteTarget="",fullRoute=[];function cityRouteCached(a,b){const x=Math.round(a.x/40)*40,z=Math.round(a.z/40)*40,target=b.x+','+b.z,key=x+','+z+'|'+target;if(key!==fullRouteKey){const idx=fullRouteTarget===target?fullRoute.findIndex(p=>p.x===x&&p.z===z):-1;fullRoute=idx>=0?fullRoute.slice(idx):cityRoute(a,b);fullRouteKey=key;fullRouteTarget=target;}return fullRoute;}
function cityRoute(a,b){return FredMegaWorld.route(cityGraph,a,b);}
function startCityJob(kind,site){if(!inCar||!site||!cityConnected.size||cityJob?.state==='active')return;const origin=cityLife.nearest(cityGraph,site);const choose=(from,min,max)=>{const candidates=cityNodes.filter(p=>{const d=cityLife.distance(p,from);return d>=min&&d<=max&&!nearWater({...p,y:0},9);});return candidates[Math.floor(Math.random()*candidates.length)]||null;};let points=[{x:site.x,z:site.z}],last=site;for(let i=0;i<(kind==='race'?4:['delivery','vip'].includes(kind)?3:1);i++){const next=choose(last,kind==='race'?70:100,kind==='race'?145:230);if(!next||!cityLife.path(cityGraph,origin,cityLife.nearest(cityGraph,next)).length){say('Geen vrije route. Probeer opnieuw.');return;}points.push(next);last=next;}cityJob=cityLife.createJob(kind,points);if(cityJob){cityJob.lastDamage=damage;cityJob.damageTaken=0;}carDialog.close();say(cityLife.jobs[kind].label+' gestart! Volg de gele marker.');}
const cityActivityButton=document.createElement('button');cityActivityButton.id='fredCityActivities';cityActivityButton.hidden=true;cityActivityButton.textContent='Activiteit';cityActivityButton.style.cssText='position:absolute;top:82px;left:50%;transform:translateX(-50%);z-index:7;font-size:12px;padding:8px 12px';cityActivityButton.onclick=openCityActivities;carRoot.append(cityActivityButton);
const cityActivityHUD=document.createElement('div');cityActivityHUD.hidden=true;cityActivityHUD.style.cssText='position:absolute;left:50%;top:112px;transform:translateX(-50%);z-index:6;background:#142333da;color:white;border-radius:8px;padding:5px 9px;font-size:12px;max-width:65%;text-align:center;pointer-events:none';carRoot.append(cityActivityHUD);
function cityNearService(){const p=(inCar?inCar.g:player).position;return cityServices.find(s=>cityLife.distance(p,s)<8&&p.y<2.1)||null;}
function openCityActivities(){if(!started||gameOver||carDialog.open||split)return;const site=cityNearService();carDialogOpen(site?.kind==='bank'?'Fred Bank':site?.kind==='health'?'Zorgpost':site?.kind==='dealer'?'Autodealer':'Stadsactiviteiten');const body=document.createElement('div');carDialog.append(body);
 const button=(label,action,disabled=false)=>{const b=document.createElement('button');b.textContent=label;b.disabled=disabled;b.style.cssText='display:block;width:100%;margin:8px 0;padding:12px';b.onclick=action;body.append(b);};const text=t=>{const p=document.createElement('p');p.textContent=t;body.append(p);};const valid=()=>cityNearService()===site&&carDialog.open;
 function render(){body.replaceChildren();if(cityJob?.state==='active'){text(cityLife.jobs[cityJob.kind].label+' · '+cityJob.index+'/'+cityJob.points.length+' checkpoints · '+Math.ceil(cityJob.left)+' sec');button('Activiteit stoppen',()=>{cityJob.state='failed';carDialog.close();});}if(!site){text('Rijd naar een J (activiteit), Bk (bank), + (zorg) of D (autodealer) op de kaart.');return;}if(site.kind==='jobs'){text('Voltooide activiteiten: '+cityJobCount+'. Start met een auto en rem af bij de gele markering. VIP: vermijd schade en politie.');for(const [id,j] of Object.entries(cityLife.jobs))button(j.label,()=>{if(valid())startCityJob(id,site);},!inCar||cityJob?.state==='active'||Math.abs(carSpeed)>4);}else if(site.kind==='bank'){text('Contant: $'+Math.floor(cash)+' · Bank: $'+Math.floor(bankCash));const input=document.createElement('input');input.type='number';input.min='1';input.step='1';input.value='100';input.style.cssText='width:100%;font-size:18px;padding:9px';body.append(input);for(const dep of [true,false])button(dep?'Storten':'Opnemen',()=>{if(!valid())return;const result=cityLife.bankTransfer(cash,bankCash,Number(input.value),dep);if(!result){say('Ongeldig bedrag of onvoldoende saldo.');return;}cash=result.cash;bankCash=result.bank;saveGarage();saveCityLife();updateMissionHud();render();});}else if(site.kind==='health'){text('Volledig herstellen · $60');button('Genezen',()=>{if(!valid()||inCar||cash<60||footHP>=100)return;cash-=60;footHP=100;saveGarage();updateMissionHud();render();},!!inCar||cash<60||footHP>=100);}else if(site.kind==='dealer'){text('Bekijk en koop voertuigen met je bestaande saldo.');button('Voertuigen bekijken',()=>{if(valid()&&inCar){carDialog.close();toggleShop();}},!inCar);}}render();}
const cityMini=document.createElement('canvas');cityMini.width=cityMini.height=180;cityMini.id='fredCityMinimap';cityMini.hidden=true;cityMini.style.cssText='position:absolute;left:12px;bottom:22px;width:clamp(90px,18vmin,158px);height:auto;aspect-ratio:1;border:2px solid #d5e0e5;border-radius:12px;z-index:5;cursor:pointer;background:#17252e;touch-action:manipulation';cityMini.setAttribute('aria-label','Open stadskaart');cityMini.tabIndex=0;cityMini.onclick=openCarMap;cityMini.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();e.stopPropagation();openCarMap();}};carRoot.append(cityMini);const miniStyle=document.createElement('style');miniStyle.textContent='body.fred-mobile-playing #fredCityMinimap{bottom:calc(118px + env(safe-area-inset-bottom))!important;width:clamp(84px,16vmin,120px)!important}';document.head.append(miniStyle);
const cityMapBase=document.createElement('canvas');cityMapBase.width=cityMapBase.height=Math.min(2048,WORLD_LEN/2);const cityBG=cityMapBase.getContext('2d');cityBG.scale(cityMapBase.width/WORLD_LEN,cityMapBase.height/WORLD_LEN);const cityX=x=>x+WORLD_LEN/2;cityBG.fillStyle='#455a48';cityBG.fillRect(0,0,WORLD_LEN,WORLD_LEN);const regionMapColors={farm:'#788251',forest:'#365a3e',park:'#658754',homes:'#8a9179',office:'#78848b',industry:'#858079'};for(const [x,z,k] of regionLots){cityBG.fillStyle=regionMapColors[k];cityBG.fillRect(cityX(x-15),cityX(z-15),30,30);}for(let x=-8000;x<8000;x+=400)for(let z=-8000;z<8000;z+=400){if(Math.max(Math.abs(x+200),Math.abs(z+200))<3500)continue;const d=FredMegaWorld.district(x+200,z+200);cityBG.fillStyle=/Desert|Canyon/.test(d)?'#a69a6b':/Hills|Farms/.test(d)?'#637b4c':'#929884';cityBG.fillRect(cityX(x),cityX(z),400,400);}cityBG.fillStyle='#82909b';for(let i=-FredMegaWorld.GRID;i<=FredMegaWorld.GRID;i++){const rw=Math.abs(i)>42&&i%5===0?12:ROAD;cityBG.fillRect(cityX(i*40-rw/2),0,rw,WORLD_LEN);cityBG.fillRect(0,cityX(i*40-rw/2),WORLD_LEN,rw);}cityBG.fillStyle='#366b96';cityBG.fillRect(0,cityX(R1.z0),WORLD_LEN,R1.z1-R1.z0);cityBG.fillRect(cityX(R2.x0),0,R2.x1-R2.x0,WORLD_LEN);cityBG.fillStyle='#98a2ae';for(let i=-FredMegaWorld.GRID;i<=FredMegaWorld.GRID;i++)cityBG.fillRect(cityX(i*40-ROAD/2),cityX(R1.z0),ROAD,R1.z1-R1.z0);for(let i=-FredMegaWorld.GRID;i<=FredMegaWorld.GRID;i++)cityBG.fillRect(cityX(R2.x0),cityX(i*40-ROAD/2),R2.x1-R2.x0,ROAD);usaDrawMap(cityBG,cityX);cityBG.fillStyle='#728557';cityBG.fillRect(cityX(60),cityX(-1660),920,1280);for(let i=2;i<=24;i++)for(let j=-41;j<=-10;j++){const x=i*40,z=j*40;cityBG.fillStyle=FredMegaWorld.highwayCross(i,j)?'#d2b778':'#89939a';if(FredMegaWorld.roadPresent(i,j,'x'))cityBG.fillRect(cityX(x-20),cityX(z-4.5),40,9);cityBG.fillStyle=FredMegaWorld.highway(i,j)?'#d2b778':'#89939a';if(FredMegaWorld.roadPresent(i,j,'z'))cityBG.fillRect(cityX(x-4.5),cityX(z-20),9,40);}cityBG.fillStyle='#d2b778';cityBG.fillRect(cityX(388),cityX(-1660),24,1280);cityBG.strokeStyle='#b8b8ab';cityBG.lineWidth=7;cityBG.beginPath();for(let z=-1480;z<=-520;z+=8){const x=FredMegaWorld.scenicX(z);if(z===-1480)cityBG.moveTo(cityX(x),cityX(z));else cityBG.lineTo(cityX(x),cityX(z));}cityBG.stroke();cityBG.fillStyle='#27343f';for(const b of buildingColliders)cityBG.fillRect(cityX(b.x-b.w/2),cityX(b.z-b.d/2),b.w,b.d);
let cityMiniTime=0,cityRouteKey='',cityCachedRoute=[];function zonedArea(p){const n=regionName(p.x,p.z);return (americanDistrictNames[n]||n)|| (p.z>440?"Zuidelijke landerijen":p.x>440?"Industriepark":p.x< -440?"Bosdistrict":p.z< -440?"Noordstad":Math.abs(p.x)>340||Math.abs(p.z)>340?"Buitenwijken":"");}
function drawCityMini(){const g=cityMini.getContext('2d'),p=(inCar?inCar.g:player).position,scale=1.35,cx=90-p.x*scale,cz=90-p.z*scale;g.fillStyle='#455a48';g.fillRect(0,0,180,180);g.save();g.translate(cx,cz);g.scale(scale,scale);g.drawImage(cityMapBase,-WORLD_LEN/2,-WORLD_LEN/2,WORLD_LEN,WORLD_LEN);megaMapNear(g,p);const target=cityJob?.state==='active'?cityJob.points[cityJob.index]:waypoint; if(target){const key=Math.round(p.x/40)+','+Math.round(p.z/40)+'|'+target.x+','+target.z;if(key!==cityRouteKey){cityRouteKey=key;cityCachedRoute=cityRouteCached(p,target);}g.strokeStyle='#e2b4ff';g.lineWidth=2;g.beginPath();g.moveTo(p.x,p.z);for(const q of cityCachedRoute)g.lineTo(q.x,q.z);g.lineTo(target.x,target.z);g.stroke();}const marker=(s,c,label)=>{g.fillStyle=c;g.beginPath();g.arc(s.x,s.z,4.2,0,Math.PI*2);g.fill();g.fillStyle='#142333';g.font='bold 6px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(label,s.x,s.z);};for(const s of cityServices)marker(s,s.color,s.icon);for(const s of tuning.sites)marker(s,'#65e9e2','T');for(const s of FredCarWeapons.shops)marker(s,'#ffd76b','G');for(const s of carMapPeers.values())marker(s,'#8bd9ff','');if(target)marker(target,'#ffec92','!');for(const c of police)if(c.g.visible&&!c.player)marker(c.g.position,'#ff7777','');g.restore();g.save();g.translate(90,90);g.rotate(-(inCar?inCar.g.rotation.y:walkFacing));g.fillStyle='white';g.strokeStyle='#152332';g.beginPath();g.moveTo(0,8);g.lineTo(-5,-5);g.lineTo(0,-2);g.lineTo(5,-5);g.closePath();g.fill();g.stroke();g.restore();const hour=(12+dayClock/(Math.PI*150)*24)%24,minute=Math.floor(hour%1*60),area=zonedArea(p)|| (Math.abs(p.x)<90&&Math.abs(p.z)<90?'Centrum':p.z<-90?(p.x<0?'Westelijke woonwijk':'Noordoost'):p.z>90?(p.x<0?'Havenkwartier':'Zuidelijke wijk'):p.x<0?'Westzijde':'Oostzijde');g.fillStyle='#101a22dd';g.fillRect(0,164,180,16);g.fillStyle='white';g.font='10px Arial';g.textAlign='left';g.textBaseline='middle';g.fillText(area,5,172,125);g.textAlign='right';g.fillText(String(Math.floor(hour)).padStart(2,'0')+':'+String(minute).padStart(2,'0'),175,172);}
// Start traffic on safe stretches and keep pedestrians clear of obstacles.
for(const c of cars)if(c.traffic&&!c.player){let ok=false;for(let n=0;n<40;n++){const q=c.g.position.clone();q[c.axis]=-300+Math.random()*600;q.y=.72+baseHeight(q);if(!cityBlocked(q,1.05,.72)&&!inWater(q)&&!onRamp(q)&&!cars.some(o=>o!==c&&o.g.visible&&Math.abs(o.g.position.x-q.x)<2.1&&Math.abs(o.g.position.z-q.z)<5)){c.g.position.copy(q);ok=true;break;}}if(!ok){c.g.visible=false;}}
function cityLifeTick(dt){const menu=carDialog.open||document.getElementById('shopOverlay').classList.contains('open');cityMini.hidden=!!(menu||gameOver||split);const site=cityNearService();cityActivityButton.hidden=!!(menu||gameOver||split||(!site&&cityJob?.state!=='active'));cityActivityButton.textContent=site?.kind==='bank'?'Bank':site?.kind==='health'?'Zorg':site?.kind==='dealer'?'Autodealer':'Activiteit';const active=cityJob?.state==='active';cityJobRing.visible=cityJobBeam.visible=!!(active&&!gameOver&&!split);cityActivityHUD.hidden=!!(menu||gameOver||split||(!active&&!cityCaught));if(active){const p=(inCar?inCar.g:player).position,q=cityJob.points[cityJob.index];cityJobRing.position.set(q.x,terrainHeight(q.x,q.z)+.2,q.z);cityJobBeam.position.set(q.x,terrainHeight(q.x,q.z)+3.6,q.z);if(!menu&&!split){const result=cityLife.stepJob(cityJob,{x:p.x,z:p.z,y:p.y-baseHeight(p)},dt,!!inCar,carSpeed,!gameOver&&!deadT,{damage,wanted:cityWanted});if(result==='complete'){cash+=cityJob.reward;cityJobCount++;saveGarage();saveCityLife();updateMissionHud();say('Activiteit voltooid! +$'+cityJob.reward);}else if(result==='failed')say('Activiteit mislukt. Probeer opnieuw.');else if(result==='checkpoint')say(cityJob.kind==='race'?'Checkpoint!':'Stop voltooid! Volg de volgende marker.');}cityActivityHUD.textContent=cityLife.jobs[cityJob.kind].label+' · '+Math.min(cityJob.index+1,cityJob.points.length)+'/'+cityJob.points.length+' · '+Math.ceil(cityJob.left)+'s';}else if(cityCaught)cityActivityHUD.textContent='Politie in de buurt · ontsnap!';if(!cityMini.hidden&&(cityMiniTime+=dt)>.15){cityMiniTime=0;drawCityMini();}}
const cityNightLights=[]; // Street lamps retain their visible emissive bulbs.
const cityHeadBeams=[]; // Emissive vehicle lamps remain; no full-scene spotlight shader cost.
function cityBeamTick(night){for(const {light,side} of cityHeadBeams){const car=inCar?.g;light.intensity=car&&car.visible&&localStorage.getItem('fredPerformance')!=='1'?Math.max(0,night-.2)*2.1:0;if(!car||light.intensity===0)continue;const a=car.rotation.y,px=car.position.x+Math.cos(a)*side+Math.sin(a)*2,pz=car.position.z-Math.sin(a)*side+Math.cos(a)*2;light.position.set(px,car.position.y+.16,pz);light.target.position.set(px+Math.sin(a)*15,Math.max(.15,car.position.y-.5),pz+Math.cos(a)*15);light.target.updateMatrixWorld();}}
let cityLightTimer=0;function cityLighting(dt,daylight){cityAmbient.intensity=.35+.75*daylight;sun.intensity=.04+1.38*daylight*(carWeather==='storm'?.43:carWeather==='rain'?.63:1);sun.color.setRGB(1,.80+.14*daylight,.61+.29*daylight);const night=1-daylight;cityBeamTick(night);for(const c of cars){if(c.g.userData.roadDetails)c.g.userData.roadDetails.visible=!c.g.userData.tankParts?.visible&&(c===inCar||split&&c===p2.car||c.g.position.distanceTo((inCar?inCar.g:player).position)<(cityDetailLevel?65:24));if(c.g.userData.headlight)c.g.userData.headlight.emissiveIntensity=.3+night*1.9;if(c.g.userData.taillight)c.g.userData.taillight.emissiveIntensity=.3+(c===inCar&&keys.Space?2:night*.8);}if((cityLightTimer+=dt)<.35)return;cityLightTimer=0;const pos=(inCar?inCar.g:player).position;const near=cityNightLights.length?[...lampSpots,...detailLamps].map(p=>({p,d:(p[0]-pos.x)**2+(p[1]-pos.z)**2})).sort((a,b)=>a.d-b.d):[];cityNightLights.forEach((l,i)=>{const q=near[i];l.intensity=q&&q.d<1600&&localStorage.getItem('fredPerformance')!=='1'?night*2.8:0;if(q)l.position.set(q.p[0],4.6,q.p[1]);});}
function animate(){requestAnimationFrame(animate);const rawDt=clock.getDelta();let dt=Math.min(rawDt,.05);const gtaOn=document.getElementById('gta').classList.contains('active');if(!gtaOn||!started||document.hidden){speedHud.hidden=weatherButton.hidden=weatherCanvas.hidden=stuntButton.hidden=recoveryButton.hidden=true;carMapButton.hidden=garageButton.hidden=true;cityMini.hidden=cityActivityButton.hidden=cityActivityHUD.hidden=true;garageEntered=null;footHUD.style.display='none';if(carDialog.open)carDialog.close();return;}cityAdapt(rawDt);recoveryButton.hidden=!inCar||gameOver||carAirborne||carFlyActive||Math.abs(carSpeed)>2||carDialog.open;signalVisualTick(dt,(inCar?inCar.g:player).position);carMapButton.hidden=gameOver||document.getElementById('shopOverlay').classList.contains('open');footHUD.style.display=inCar||gameOver||carMapButton.hidden?'none':'flex';footLabel.textContent=(carEquipped?carWeapons[carEquipped].name+' · '+carInventory[carEquipped]:'Vuisten')+' · '+footHP+' HP';footCycle.hidden=!Object.keys(carInventory).length;footShop.hidden=!!inCar||!FredCarWeapons.nearShop(player.position);if(carDialog.open&&mapCanvas&&(mapTick+=dt)>.15){mapTick=0;drawCarMap();}speedHud.hidden=!inCar;weatherButton.hidden=weatherCanvas.hidden=stuntButton.hidden=false;stuntUpdate(dt);secretUpdate(dt);if(inCar)showCarDamage(inCar.g,damage);if(split)showCarDamage(p2.car.g,p2.damage);carHudTime+=dt;if(carHudTime>.25){carHudTime=0;const kmh=Math.round(Math.abs(carSpeed)*3.6);if(kmh>carSpeedRecord){carSpeedRecord=kmh;try{localStorage.setItem('fredSpeedRecord',String(kmh))}catch{}}speedHud.textContent=kmh+' km/h · '+Math.round(inCar?baseHeight(inCar.g.position):baseHeight(player.position))+' m hoogte · Record '+carSpeedRecord; }dayClock+=dt;drawCarWeather(dt);const daylight=.5+.5*Math.cos(dayClock/75);cityLighting(dt,daylight);citySkyLight(daylight);realisticWeather(dt,daylight);scene.background.copy(citySkyUniforms.horizon.value);scene.fog.color.copy(scene.background);if(scene.fog.isFog){scene.fog.near=carWeather==='fog'?7:['rain','snow','storm'].includes(carWeather)?25:Math.min(105,cityViewDistance*.6);scene.fog.far=carWeather==='fog'?48:['rain','snow','storm'].includes(carWeather)?100:cityViewDistance;scene.fog.near=Math.min(scene.fog.near,scene.fog.far*.52);}if(!gameOver){try{update(dt);}catch(e){started=false;document.getElementById("start").style.display="flex";window.fredError(e,"Autospel update");}}robberMarker.visible=!carrying;robberMarker.rotation.z+=dt*.8;safeRing.rotation.z+=dt*.8;coins.forEach(c=>{if(c.visible)c.rotation.z+=dt*1.8;});updateFx(dt);flash=Math.max(0,flash-dt*1.6);document.getElementById('flash').style.opacity=flash;camShake=Math.max(0,camShake-dt*2.2);wt1.offset.x+=dt*.03;wt2.offset.y+=dt*.03;wheels.forEach(w=>{w.g.rotation.z+=dt*.22;w.pods.forEach(p=>p.rotation.z=-w.g.rotation.z);});rotors.forEach(r=>r.rotation.y+=dt*18);
 if(split){p2.mk.visible=!p2.carrying;p2.mk.rotation.z+=dt*.8;p2.ring.rotation.z+=dt*.8;}
 const fl=(performance.now()/160|0)%2;police.concat(blocks).forEach(c=>{if(c.bar){c.bar.material.emissive.setHex(fl?0xff0010:0x0030ff);c.bar.material.color.setHex(fl?0xff2030:0x2a50ff);}});
 garageTick();cityLifeTick(dt);if(gtaOn){carPeerTick?.(dt);try{renderAll();}catch(e){window.fredError(e,"Autospel 3D");}}}
let started=false;
function startGame(two, capture=true){if(!window.fredPlayerName||carRoomPoliceOff!==null&&!carRoomStarted)return;carRunPoliceOff=carRoomPoliceOff??carLobbyPoliceOff;split=two;document.body.classList.toggle('split',two);if(two)initP2();else{[p2.rb,p2.mk,p2.sh,p2.ring,p2.car.g].forEach(o=>o.visible=false);}syncPoliceState();resizeGame();try{renderAll();}catch(e){window.fredError(e,'Autospel start');return;}started=true;crowdTimer=0;document.getElementById('start').style.display='none';
 document.getElementById('help').innerHTML=two?'SPELER 1: WASD, Shift = boost, spatie + sturen = DRIFT/SLIDE, M = achterom, B = shop, F = slaan, 1/2/3 = auto &nbsp;|&nbsp; SPELER 2: pijltjes, rechter Shift = boost, Enter + sturen = driften, M = achterom, 7/8/9 = auto':'WASD / pijltjes = rijden &nbsp;|&nbsp; SHIFT = boost &nbsp;|&nbsp; A/D = sturen in de lucht &nbsp;|&nbsp; W/S = neus kantelen &nbsp;|&nbsp; SPATIE = DRIFT / SLIDE (met sturen) &nbsp;|&nbsp; M = achterom &nbsp;|&nbsp; B = shop &nbsp;|&nbsp; F = slaan / schieten · Q = wapen wisselen · G = Gunshop / tuninggarage · N = kaart · J = activiteiten &nbsp;|&nbsp; 1/2/3 = auto kopen (Sport $500, Truck $1000)';
 if(!two&&capture)captureCarPointer();}

document.getElementById('playClassic').addEventListener('click',()=>startGame(false));
document.getElementById('play2').addEventListener('click',()=>startGame(true));
addEventListener('resize',resizeGame);
camera.position.set(0,7,-18);camera.lookAt(0,1,0);
resizeGame();
requestAnimationFrame(resizeGame);
animate();
})();
