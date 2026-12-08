/* Deterministic streamed American outskirts. Same geometry data on browser and server. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredMegaWorld=v;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
const CORE=82,GRID=200,LEN=GRID*80+40,LIMIT=LEN/2-5,CHUNK=8,SIZE=CHUNK*40;
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t);};
function hash(i,j,k=0){let h=Math.imul(i+719,374761393)^Math.imul(j+911,668265263)^Math.imul(k+1,1274126177);h=Math.imul(h^(h>>>13),1274126177);return ((h^(h>>>16))>>>0)/4294967296;}
// North Coast is rebuilt close to downtown, not only kilometres away.
const showcaseNode=(i,j)=>i>=2&&i<=24&&j>=-41&&j<=-10;
const showcaseLot=(i,j)=>i>=2&&i<24&&j>=-41&&j<-10;
const inShowcase=(x,z)=>x>=60&&x<=980&&z>=-1660&&z<=-380;
const highway=(i,j)=>showcaseNode(i,j)&&i===10 || (Math.abs(i)>CORE||Math.abs(j)>CORE)&&i%20===0&&Math.abs(i*40+98.5)>35;
const highwayCross=(i,j)=>showcaseNode(i,j)&&j===-20 || (Math.abs(i)>CORE||Math.abs(j)>CORE)&&j%20===0&&Math.abs(j*40-61.5)>35;
const access=(i,j)=>!showcaseNode(i,j)||i!==10||j%5===0||j===-41||j===-10;
const forestGrid=(i,j)=>showcaseNode(i,j)&&i>=18&&i<=23&&j<=-21&&j>=-39;
function roadPresent(i,j,axis){if(!forestGrid(i,j))return true;return axis==='x'?j%3===0||j===-39||j===-21:i%3===0||i===18||i===23;}
function edgeAllowed(i,j,ni,nj){if(i!==ni){if(!roadPresent(i,j,'x')||!roadPresent(ni,nj,'x'))return false;if((i===10&&!access(i,j))||(ni===10&&!access(ni,nj)))return false;}else if(!roadPresent(i,j,'z')||!roadPresent(ni,nj,'z'))return false;return true;}
const scenicX=z=>800+62*Math.sin(Math.PI*(z+1480)/960*2)+28*Math.sin(Math.PI*(z+1480)/960*4);
function localHills(x,z){if(!inShowcase(x,z))return 0;const envelope=smooth(80,280,x)*smooth(960,760,x)*smooth(-400,-680,z)*smooth(-1640,-1360,z);const hills=26+9*Math.sin((-z-400)/210)+6*Math.sin(x/200+z/300)+4*Math.cos(x/160-z/280);const t=Math.max(0,Math.min(1,(-z-400)/1240)),profile=30*Math.sin(Math.PI*t)**2+5*Math.sin(2*Math.PI*t)**2,base=envelope*Math.max(0,hills),blend=1-smooth(18,115,Math.abs(x-400));return base*(1-blend)+profile*blend;}
// Gentle enough for driving; the same function is used for road meshes and physics.
function height(x,z){const edge=smooth(1700,2050,Math.max(Math.abs(x),Math.abs(z))),north=smooth(1700,2050,-z),east=smooth(1700,2050,x)*smooth(450,850,z),rivers=smooth(14,310,Math.abs(x+98.5))*smooth(14,310,Math.abs(z-61.5));const ridge=29+13*Math.sin(x/235+z/340)+8*Math.cos(z/190-x/390)+4*Math.sin(x/105+z/160),desert=20+10*Math.sin(x/260+z/290)+6*Math.cos(z/170);const ext=smooth(3300,4300,Math.max(Math.abs(x),Math.abs(z))),west=smooth(3500,5100,-x),south=smooth(4000,5800,z);return localHills(x,z)+rivers*(edge*(north*Math.max(0,ridge)+east*Math.max(0,desert))+ext*(west*(13+10*Math.sin(z/430+x/600))+south*(9+7*Math.cos(x/420+z/620))));}
function district(x,z){if(inShowcase(x,z))return x<300?'Pacific Heights':x>680?'Redwood Ridge Hills':z>-760?'North Coast Suburbs':z<-1220?'Pine Ridge Hills':'North Coast Commerce';if(z< -4200)return x<0?'Cascade Pine Hills':'Eagle Mountain Hills';if(x>4500&&z>500)return 'Sonora High Desert';if(x< -4400&&z<1000)return 'Pacific Redwood Hills';if(z>4400)return x< -1000?'Golden Valley Farms':x>3300?'Mesa Canyon':'San Paloma Suburbs';if(x>4000)return 'Interstate Commerce';if(x< -3600)return 'West Coast Suburbs';return 'Liberty County Suburbs';}
const outerNode=(i,j)=>showcaseNode(i,j)||Math.abs(i)>CORE||Math.abs(j)>CORE;
const outerLot=(i,j)=>showcaseLot(i,j)||i< -CORE||i>=CORE||j< -CORE||j>=CORE;
const validNode=(i,j)=>Math.abs(i)<=GRID&&Math.abs(j)<=GRID;
const validLot=(i,j)=>i>=-GRID&&i<GRID&&j>=-GRID&&j<GRID;
const signal=(i,j)=>validNode(i,j)&&outerNode(i,j)&&!highway(i,j)&&!highwayCross(i,j)&&!(showcaseNode(i,j)&&j*40>=-1510&&j*40<=-490&&Math.abs(i*40-scenicX(j*40))<25)&&i%5===0&&j%5===0&&!/Hills|Desert|Canyon|Farms/.test(district(i*40,j*40))&&Math.abs(i*40+98.5)>28&&Math.abs(j*40-61.5)>28?{x:i*40,z:j*40,offset:Math.floor(hash(i,j,96)*48)}:null;
const cache=new Map();
function make(cx,cz){const roads=[],parts=[],solids=[],trees=[],roofs=[],ponds=[],lots=[],signals=[],paving=[],ramps=[],highSigns=[];const add=(kind,x,z,w,d,h,bottom,color,solid=true)=>{parts.push({kind,x,z,w,d,h,bottom,color});if(solid)solids.push({x,z,w,d,h:bottom+h,bottom,type:kind});};
function tree(x,z,size,palm){const y=height(x,z);trees.push({x,z,y,size,palm});solids.push({x,z,w:.44*size,d:.44*size,h:y+size*5,bottom:y,type:'tree'});}
for(let i=cx*CHUNK;i<(cx+1)*CHUNK;i++)for(let j=cz*CHUNK;j<(cz+1)*CHUNK;j++){
 if(validNode(i,j)&&outerNode(i,j)){const x=i*40,z=j*40;const hz=highway(i,j)&&Math.abs(z-61.5)>80,hx=highwayCross(i,j)&&Math.abs(x+98.5)>80;roads.push({x,z,wideX:hx?24:j%5===0?12:9,wideZ:hz?24:i%5===0?12:9,hx,hz,roadX:roadPresent(i,j,'x'),roadZ:roadPresent(i,j,'z'),access:access(i,j)});
 // The center divider is interrupted at signed access junctions, never across the driving lanes.
 if(showcaseNode(i,j)&&hz){for(let a=-18;a<20;a+=4){const zz=z+a+2;if(Math.abs(zz+400)<30||Math.abs(zz+1640)<30||Math.abs(zz-Math.round(zz/200)*200)<20)continue;const y=height(x,zz);add('median',x,zz,.68,3.8,.65,y,'#b8b8b1');}
 if(j%5===-2){const px=x-16,pz=z+1,y=height(px,pz);add('highSignPost',px,pz,.32,.32,5.2,y,'#717a78');highSigns.push({x:px,z:pz,y:y+4.4,rot:0,type:j<-30?2:j<-20?1:0});}
 }
const s=signal(i,j);if(s){signals.push(s);for(const [dx,dz] of [[-7.8,7.8],[7.8,-7.8],[7.8,7.8],[-7.8,-7.8]]){const px=x+dx,pz=z+dz,y=height(px,pz);add('signal',px,pz,.23,.23,4.6,y,'#485052');}}
 if(!s&&!hz&&!hx&&i%2===0&&j%2===0&&hash(i,j,92)>.48&&Math.abs(x+98.5)>28&&Math.abs(z-61.5)>28){const px=x+8,pz=z+8,y=height(px,pz);if(!(showcaseNode(i,j)&&pz>=-1500&&pz<=-500&&Math.abs(px-scenicX(pz))<13)){add('lamp',px,pz,.23,.23,4.8,y,'#50575a');add('lampTop',px-.45,pz,1.1,.24,.14,y+4.65,'#fff0bb',false);}}
 if(j===2&&Math.abs(i)>CORE){const zz=61.5;add('deck',x,zz,9.4,21,.45,0,'#444a4e',false);for(const a of [-1,1])add('rail',x+a*4.55,zz,.3,21,.9,.3,'#cccfc8');}
 if(i===-2&&Math.abs(j)>CORE){const xx=-98.5;add('deck',xx,z,21,9.4,.45,0,'#444a4e',false);for(const a of [-1,1])add('rail',xx,z+a*4.55,21,.3,.9,.3,'#cccfc8');}
 }
 if(!validLot(i,j)||!outerLot(i,j))continue;const x=i*40+20,z=j*40+20;if(Math.abs(x+98.5)<25||Math.abs(z-61.5)<25)continue;
 const verge=highway(i,j)||highway(i+1,j)||highwayCross(i,j)||highwayCross(i,j+1);
 if(verge||showcaseLot(i,j)&&z>=-1510&&z<=-490&&Math.abs(x-scenicX(z))<38){lots.push({x,z,kind:'verge'});continue;}
 const name=district(x,z),r=hash(i,j,10),rural=/Hills|Desert|Canyon|Farms/.test(name),desert=/Desert|Canyon/.test(name),commerce=!rural&&((i%5===0||j%5===0)&&r>.55||name.includes('Commerce')&&r>.42);
 const corners=[height(x-14,z-14),height(x+14,z-14),height(x-14,z+14),height(x+14,z+14),height(x,z)],lo=Math.min(...corners),hi=Math.max(...corners);
 if((rural&&r<.84)||(!rural&&r<.13)||hi-lo>(showcaseLot(i,j)?5.6:2.9)){lots.push({x,z,kind:rural?'nature':'park'});const count=desert?1:name.includes('Farms')?1:3;for(let t=0;t<count;t++){const tx=x+(hash(i,j,30+t)-.5)*22,tz=z+(hash(i,j,40+t)-.5)*22;tree(tx,tz,.65+hash(i,j,50+t)*.85,desert);}if(!rural&&r<.035&&hi<.1){ponds.push({x,z,rx:9,rz:7,y:.10});for(let t=trees.length-1;t>=0;t--){const a=trees[t];if(Math.abs(a.x-x)<12&&Math.abs(a.z-z)<12){const idx=solids.findIndex(b=>b.type==='tree'&&b.x===a.x&&b.z===a.z);if(idx>=0)solids.splice(idx,1);trees.splice(t,1);}}}continue;}
 const style=Math.floor(hash(i,j,91)*6),ground=hi+.08,palette=['#e6d7bd','#c7d4d7','#e3e1d5','#d1b09c','#ece1cf','#c69b78','#b9bec5','#c6c7ad'],color=palette[Math.floor(hash(i,j,12)*palette.length)],bz=z-4+(hash(i,j,93)-.5)*3,w=commerce?20+style*.75:[17,13,16,19,14,16][style],d=commerce?11+style*.5:[10,13,12,10,14,12][style],h=commerce?[4.2,5.4,8.3,4,10.5,6.2][style]:[3.1,6.3,4.2,3.8,7.2,4.7][style];
 lots.push({x,z,kind:commerce?'commerce':'homes'});add('foundation',x-2,bz,w,d,ground-lo+.1,lo-.1,'#a9a69a');add(commerce?'store':'house',x-2,bz,w,d,h,ground,color);parts[parts.length-1].style=style;if(!commerce&&style!==5)roofs.push({x:x-2,z:bz,w:w+.6,d:d+.6,y:ground+h,h:[1.15,2.4,1.8,1.25,2.15,1][style],color:['#62564e','#554e49','#a65e43','#79746d','#4c5052'][style%5],style:style%2});else add('roof',x-2,bz,w+.5,d+.5,.25,ground+h,'#544e49',false);
 for(const a of [-1,1])add('window',x-2+a*4.5,bz+d/2+.065,2.4,.13,1.65,ground+1.1,'#52778a',false);add('door',x-2,bz+d/2+.08,1.2,.16,2.25,ground,'#5e493a',false);
 if(h>5.5)for(const a of [-1,1])add('window',x-2+a*4.5,bz+d/2+.065,2.4,.13,1.4,ground+3.9,'#496579',false);
 if(!commerce&&style%3!==1){const f=bz+d/2;add('porch',x-2,f+1.05,5.5,2,.19,ground,'#b8b2a7');add('awning',x-2,f+1.05,6,2.35,.2,ground+2.8,'#68594e');for(const a of [-1,1])add('post',x-2+a*2.35,f+1.8,.18,.18,2.65,ground+.15,'#ece3d4');}
 if(commerce&&style===0){for(const a of [-1,1]){add('pump',x+a*5,z+6,.75,1,1.6,ground,'#c7c9c4');add('post',x+a*7.5,z+6,.23,.23,3.7,ground,'#d7d2c8');}add('awning',x,z+6,16,6,.35,ground+3.6,'#a53b30');}
 if(commerce&&style===2)for(let k=0;k<4;k++)add('window',x-9+k*4.6,bz+d/2+.1,2.8,.14,1.5,ground+5.9,'#496579',false);
 if(commerce){paving.push({x:x-14,z:z+3,w:28,d:12,kind:'parking'});paving.push({x:x-3,z:z+12,w:6,d:5,kind:'drive'});add('sign',x-2,bz+d/2+.14,5.5,.15,.65,ground+3.45,['#a13e31','#365e7b','#497455'][Math.floor(hash(i,j,13)*3)],false);}
 else{const gx=x+10.5,gz=z+1,ghs=[height(gx-2.9,gz-3.5),height(gx+2.9,gz-3.5),height(gx-2.9,gz+3.5),height(gx+2.9,gz+3.5)],gy=Math.max(...ghs)+.06;add('foundation',gx,gz,5.8,7,gy-Math.min(...ghs)+.1,Math.min(...ghs)-.1,'#a9a69a');paving.push({x:gx-2.9,z:gz+3.5,w:5.8,d:11.5,kind:'drive'});paving.push({x:x-2.8,z:bz+d/2,w:1.6,d:Math.max(1,15-bz+z-d/2),kind:'drive'});add('garage',gx,gz,5.8,7,3.0,gy,color);add('garageDoor',gx,gz+3.57,4.9,.13,2.45,gy+.15,'#d7d4ca',false);roofs.push({x:gx,z:gz,w:6.2,d:7.4,y:gy+3,h:1,color:'#62564e'});add('mailbox',x+5,z+11,.35,.55,1.25,height(x+5,z+11),'#555d60');tree(x-11,z+9,.85+hash(i,j,14)*.3,true);}
 }
 // Service road slip lanes: smooth curves connecting the main route to x=440.
 const strip=(from,to,step,fn,width)=>{for(let zz=from;zz<to;zz+=step){const a={x:fn(zz),z:zz},b={x:fn(Math.min(zz+step,to)),z:Math.min(zz+step,to)};if(Math.floor((a.x+b.x)/2/SIZE)===cx&&Math.floor((a.z+b.z)/2/SIZE)===cz)ramps.push({a,b,width});}};
 if(cx>=1&&cx<=3&&cz>=-6&&cz<=-2){strip(-760,-600,4,z=>408+32*smooth(-760,-600,z),5.4);strip(-600,-440,4,z=>440-32*smooth(-600,-440,z),5.4);strip(-1480,-520,5,scenicX,7.2);}
 // Spatial index: every solid is filed in all overlapping 40-unit cells.
 const solidCells=new Map();for(const b of solids){for(let i=Math.floor((b.x-b.w/2)/40);i<=Math.floor((b.x+b.w/2)/40);i++)for(let j=Math.floor((b.z-b.d/2)/40);j<=Math.floor((b.z+b.d/2)/40);j++){const k=i+','+j;if(!solidCells.has(k))solidCells.set(k,[]);solidCells.get(k).push(b);}}
 return {roads,parts,solids,solidCells,trees,roofs,ponds,lots,signals,paving,ramps,highSigns};}
function chunk(cx,cz){const key=cx+','+cz;if(cache.has(key)){const v=cache.get(key);cache.delete(key);cache.set(key,v);return v;}const v=make(cx,cz);cache.set(key,v);if(cache.size>96)cache.delete(cache.keys().next().value);return v;}
function chunksNear(x,z,r){const result=[];for(let i=Math.floor((x-r-40)/SIZE);i<=Math.floor((x+r+40)/SIZE);i++)for(let j=Math.floor((z-r-40)/SIZE);j<=Math.floor((z+r+40)/SIZE);j++){if(i*CHUNK>=-CORE&&j*CHUNK>=-CORE&&(i+1)*CHUNK<=CORE&&(j+1)*CHUNK<=CORE&&((i+1)*CHUNK<2||i*CHUNK>24||(j+1)*CHUNK< -41||j*CHUNK> -10))continue;if(i*CHUNK>GRID||j*CHUNK>GRID||(i+1)*CHUNK< -GRID||(j+1)*CHUNK< -GRID)continue;result.push({i,j,data:chunk(i,j)});}return result;}
function nearby(x,z,r=0){if(Math.max(Math.abs(x),Math.abs(z))+r<CORE*40-20&&(x+r<60||x-r>980||z+r< -1660||z-r> -380))return [];const out=[];const seen=new Set();for(const {data} of chunksNear(x,z,r))for(let i=Math.floor((x-r)/40);i<=Math.floor((x+r)/40);i++)for(let j=Math.floor((z-r)/40);j<=Math.floor((z+r)/40);j++)for(const b of data.solidCells.get(i+','+j)||[]){if(seen.has(b))continue;seen.add(b);if(Math.abs(x-b.x)<=r+b.w/2&&Math.abs(z-b.z)<=r+b.d/2)out.push(b);}return out;}
function pondAt(x,z,m=0){if(Math.max(Math.abs(x),Math.abs(z))+m<CORE*40-20&&(x+m<60||x-m>980||z+m< -1660||z-m> -380))return false;for(const {data} of chunksNear(x,z,m))for(const p of data.ponds)if(((x-p.x)/(p.rx+m))**2+((z-p.z)/(p.rz+m))**2<1)return true;return false;}
// Decorative surfaces and facade fittings, generated only for rendered chunks.
// Flat marks follow the terrain. Facade fittings stay on existing walls/roofs.
function details(data){const boxes=[],flats=[],signs=[],foliage=[];
 const box=(x,z,w,d,h,bottom,color)=>boxes.push({x,z,w,d,h,bottom,color});
 const flat=(x,z,w,d,kind,lift=.075)=>flats.push({x,z,w,d,kind,lift});
 for(const p of data.parts){const {x,z,w,d,h,bottom,kind}=p,i=Math.floor(x/40),j=Math.floor(z/40),r=hash(i,j,153);
  if(kind==='house'||kind==='store'){
   const front=z+d/2,back=z-d/2,trim=r>.5?'#eee5d3':'#d7c9b8',glass=r>.5?'#536e7c':'#38515e';
   // fascia, corner boards, foundation trim and side/back windows
   for(const a of [-1,1]){box(x+a*(w/2-.09),front+.025,.18,.12,h,bottom,trim);box(x+a*(w/2-.09),back-.025,.18,.12,h,bottom,trim);}
   for(const face of [-1,1]){const xx=x+face*(w/2+.065);for(const off of [-d*.24,d*.24]){box(xx,z+off,.13,2.1,1.55,bottom+1.15,trim);box(xx+face*.075,z+off,.06,1.82,1.29,bottom+1.28,glass);box(xx+face*.11,z+off,.045,.075,1.29,bottom+1.28,trim);}}
   if(kind==='house'){
    for(const a of [-1,1]){box(x+a*4.5,front+.16,2.7,.16,.12,bottom+1.02,trim);box(x+a*4.5,front+.16,.085,.09,1.65,bottom+1.1,trim);}
    box(x,front+.17,1.46,.13,.14,bottom+2.25,trim);box(x+.39,front+.19,.10,.10,.12,bottom+1.04,'#b69a63');
    // Chimney sits inside roof footprint, safely above the original building collision.
    if(r>.37)box(x+w*.28,z-d*.18,.7,.76,1.65,bottom+h+.12,r>.7?'#98694e':'#a88e78');
   }else{
    box(x,front+.17,w*.79,.28,.18,bottom+3.16,trim);box(x,front+.15,w*.79,.14,.12,bottom+.85,trim);
    signs.push({x,z:front+.24,y:bottom+3.81,type:Math.floor(hash(i,j,154)*5)});
   }
  }else if(kind==='garageDoor'){for(let a=1;a<5;a++)box(x,z+.075,w,.045,.035,bottom+h*a/5,'#aaa9a1');box(x,z+.09,.24,.055,.08,bottom+.85,'#777d80');}
 }
 for(const l of data.lots){const {x,z,kind}=l,i=Math.floor(x/40),j=Math.floor(z/40),r=hash(i,j,162);
  if(kind==='homes'){flat(x-14,z+8,4,6,'lawn');flat(x-9,z+11,4,2,'flower');flat(x+2,z+13,3,1.3,'walk');}
  if(kind==='commerce'){for(let a=0;a<7;a++)flat(x-13+a*3.65,z+4,.12,6.6,'white',.087);flat(x-14,z+10,25.7,.13,'white',.09);}
  if(kind==='park'){flat(x-13,z-1,26,2,'walk');flat(x-1,z-13,2,26,'walk');flat(x-9,z-9,6,6,'lawn');}
  if(kind==='nature'&&r>.40){const desert=/Desert|Canyon/.test(district(x,z));for(let a=0;a<3;a++){const xx=x+(hash(i,j,170+a)-.5)*22,zz=z+(hash(i,j,180+a)-.5)*22;foliage.push({x:xx,z:zz,y:height(xx,zz),size:.23+hash(i,j,190+a)*.42,desert});}}
 }
 for(const p of data.roads){const {x,z,wideX,wideZ}=p;if(p.hx||p.hz)continue;const i=Math.round(x/40),j=Math.round(z/40);if(Math.abs(x+98.5)<32||Math.abs(z-61.5)<32)continue;const rural=/Hills|Desert|Canyon|Farms/.test(district(x,z));
  if(!rural){for(const a of [-1,1]){flat(x+wideZ/2+1.4,z+a*12-7,1.65,14,'walk');flat(x-wideZ/2-3.05,z+a*12-7,1.65,14,'walk');flat(x+a*12-7,z+wideX/2+1.4,14,1.65,'walk');flat(x+a*12-7,z-wideX/2-3.05,14,1.65,'walk');}if(hash(i,j,200)>.55)flat(x-0.45,z+8.8,.9,.9,'drain',.067);}
  else if(hash(i,j,201)>.45){flat(x+wideZ/2+.25,z+7,1,13,'gravel');flat(x-13,z-wideX/2-1.25,13,1,'gravel');}
  if(signal(i,j)){for(let a=0;a<7;a++){const off=-wideZ/2+.7+a*(wideZ-1.4)/6;flat(x+off-.2,z+wideX/2+.35,.4,1.7,'white',.079);flat(x+off-.2,z-wideX/2-2.05,.4,1.7,'white',.079);}}
 }
 return {boxes,flats,signs,foliage};
}
// A* on the implicit outer grid, connecting to the existing validated core graph.
function route(graph,a,b){const key=(i,j)=>i+','+j,parse=k=>k.split(',').map(Number),valid=(i,j)=>validNode(i,j)&&(outerNode(i,j)?roadPresent(i,j,'x')||roadPresent(i,j,'z'):graph.has(key(i,j)));function nearest(p){const i=Math.max(-GRID,Math.min(GRID,Math.round(p.x/40))),j=Math.max(-GRID,Math.min(GRID,Math.round(p.z/40)));for(let r=0;r<=10;r++)for(let dx=-r;dx<=r;dx++)for(let dz=-r;dz<=r;dz++)if(valid(i+dx,j+dz))return key(i+dx,j+dz);return null;}
const start=nearest(a),end=nearest(b);if(!start||!end)return [];const [ei,ej]=parse(end),heap=[],g=new Map([[start,0]]),prev=new Map(),heur=(i,j)=>Math.abs(i-ei)+Math.abs(j-ej);function push(v){heap.push(v);for(let n=heap.length-1;n>0;){const p=(n-1)>>1;if(heap[p][0]<=v[0])break;heap[n]=heap[p];heap[p]=v;n=p;}}function pop(){const a=heap[0],v=heap.pop();if(heap.length){heap[0]=v;for(let i=0;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1][0]<heap[j][0])j++;if(heap[i][0]<=heap[j][0])break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}}return a;}
const [si,sj]=parse(start);push([heur(si,sj),0,start]);while(heap.length){const [,cost,k]=pop();if(cost!==g.get(k))continue;if(k===end){const out=[];for(let p=end;p;p=prev.get(p)){const [i,j]=parse(p);out.push({x:i*40,z:j*40});}return out.reverse();}const [i,j]=parse(k),outer=outerNode(i,j);for(const [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){const ni=i+di,nj=j+dj,nk=key(ni,nj);if(!valid(ni,nj)||!edgeAllowed(i,j,ni,nj)||(!outer&&!outerNode(ni,nj)&&!graph.get(k)?.includes(nk)))continue;const c=cost+1;if(c>=(g.get(nk)??Infinity))continue;g.set(nk,c);prev.set(nk,k);push([c+heur(ni,nj)*1.001,c,nk]);}}return [];}
return {CORE,GRID,LEN,LIMIT,CHUNK,SIZE,showcaseNode,showcaseLot,inShowcase,highway,highwayCross,roadPresent,edgeAllowed,access,scenicX,height,hash,district,outerNode,outerLot,signal,chunk,chunksNear,nearby,pondAt,details,route,cacheSize:()=>cache.size};});
