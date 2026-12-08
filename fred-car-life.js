/* Independent city gameplay rules, shared with the regression tests. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredCarLife=v;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const jobs={taxi:{label:'Taxi',base:90,rate:.65,limit:105,color:0xffd76b},delivery:{label:'Bezorgdienst',base:130,rate:.8,limit:115,color:0x7cead2},race:{label:'Tijdrit',base:160,rate:.9,limit:105,color:0xd9a5ff},vip:{label:'VIP-chauffeur (schadevrij)',base:250,rate:1.1,limit:145,color:0x84e7ac}};
 const chapters=[
 {name:'1 · Een nieuwe start',contact:'Mila',intro:'Mila heeft een eerste bezorgklus voor je. Breng haar pakket naar de andere kant van de stad.',kind:'delivery',bonus:200},
 {name:'2 · De chauffeur',contact:'Noah',intro:'Noah vraagt je om een VIP veilig te vervoeren. Vermijd schade en politie.',kind:'vip',bonus:250},
 {name:'3 · Op eigen benen',contact:'Mila',intro:'Haal een achtergelaten tas op en breng hem te voet naar het ontmoetingspunt.',kind:'courier',bonus:300},
 {name:'4 · De grote klus',contact:'Noah',intro:'Haal de gemarkeerde buit op en bereik de vluchtpunten in de stad.',kind:'heist',bonus:450},
 {name:'5 · De laatste ronde',contact:'Mila & Noah',intro:'Voltooi de laatste tijdrit door de stad.',kind:'race',bonus:600}
 ];
 chapters.push({name:'6 · Nachtelijke sprint',contact:'Noah',intro:'Rijd alle checkpoints op tijd af.',kind:'sprint',bonus:750},{name:'7 · De stadsronde',contact:'Mila',intro:'Bezoek de controlepunten verspreid door de stad.',kind:'patrol',bonus:850},{name:'8 · De grote finale',contact:'Mila & Noah',intro:'Voltooi de laatste ontsnappingsroute.',kind:'heist',bonus:1000});
 const people=[{name:'Mila',color:0x366e83,skin:0xc58c67},{name:'Noah',color:0x4c5140,skin:0xe2b48c}];
 const outfits=[{name:'Standaard',price:0,color:null},{name:'Streetwear',price:100,color:0x45495b},{name:'Sport',price:180,color:0xb34b38},{name:'Zakelijk',price:250,color:0x263344}];
 const homes=[{name:'Studio West',price:650},{name:'Appartement Oost',price:1250}];
 jobs.sprint={label:'Straatrace · sprint',base:220,rate:1.0,limit:85,color:0xff9b58};
 jobs.patrol={label:'Stadsronde',base:180,rate:.9,limit:155,color:0x9fe0ff};
 jobs.courier={label:'Koeriersklus te voet',base:110,rate:.8,limit:130,color:0x8fe5b4};
 jobs.heist={label:'Buit & ontsnapping',base:350,rate:1.2,limit:145,color:0xf3b171};
 function normalizeStory(raw={}){raw=raw&&typeof raw==='object'?raw:{};const int=(n,max)=>Number.isInteger(n)?Math.max(0,Math.min(max,n)):0;return {chapter:int(raw.chapter,chapters.length),person:int(raw.person,people.length-1),outfit:int(raw.outfit,outfits.length-1),ownedOutfits:[...new Set([0,...(Array.isArray(raw.ownedOutfits)?raw.ownedOutfits:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<outfits.length)])],homes:[...new Set((Array.isArray(raw.homes)?raw.homes:[]).filter(n=>Number.isInteger(n)&&n>=0&&n<homes.length))],activities:int(raw.activities,1e9)};}
 function buy(s,kind,id,cash){const list=kind==='home'?homes:kind==='outfit'?outfits:null,owned=kind==='home'?s.homes:s.ownedOutfits;const item=list?.[id];if(!item||!Number.isInteger(id)||owned.includes(id)||!Number.isFinite(cash)||cash<item.price)return null;owned.push(id);return cash-item.price;}
 function completeChapter(s,j){if(j?.state!=='complete'||j.story!==s.chapter||chapters[s.chapter]?.kind!==j.kind)return 0;return chapters[s.chapter++].bonus;}
 function challenge(kind,now){return {kind,index:0,last:now,done:false,misses:0};}
 function challengeTap(c,now){if(c.done||!Number.isFinite(now)||now<c.last)return 'ignored';const elapsed=now-c.last,range=c.kind==='gym'?[450,1100]:[950,1900];if(elapsed<range[0])return 'early';c.last=now;if(elapsed>range[1]){c.misses++;return 'late';}c.index++;if(c.index>=5){c.done=true;return 'complete';}return 'hit';}
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
 function path(graph,a,b){if(!graph.has(a)||!graph.has(b))return [];const q=[a],prev=new Map([[a,null]]);for(let i=0;i<q.length;i++){const u=q[i];if(u===b){const out=[];for(let p=b;p!==null;p=prev.get(p))out.push(p);return out.reverse();}for(const v of graph.get(u)||[])if(!prev.has(v)){prev.set(v,u);q.push(v);}}return [];}
 function buildGraph(grid,clear){const graph=new Map();const key=(x,z)=>x+','+z;for(let x=-grid;x<=grid;x++)for(let z=-grid;z<=grid;z++)if(clear(x*40,z*40))graph.set(key(x,z),[]);for(const [id,edges] of graph){const [x,z]=id.split(',').map(Number);for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1]]){const next=key(x+dx,z+dz);if(!graph.has(next))continue;let ok=true;for(let n=1;n<40;n+=2)if(!clear(x*40+dx*n,z*40+dz*n)){ok=false;break;}if(ok)edges.push(next);}}return graph;}
 const point=id=>{const [x,z]=id.split(',').map(Number);return{x:x*40,z:z*40};};
 function nearest(graph,p){let k=null,best=Infinity;for(const id of graph.keys()){const d=distance(point(id),p);if(d<best){best=d;k=id;}}return k;}
 function createJob(kind,points){const spec=jobs[kind];if(!spec||!Array.isArray(points)||points.length<2||points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)))return null;const length=points.slice(1).reduce((sum,p,i)=>sum+distance(p,points[i]),0);return {kind,points:points.map(p=>({x:p.x,z:p.z})),index:0,left:spec.limit+Math.ceil(length/5),reward:Math.round(spec.base+length*spec.rate),state:'active'};}
 function stepJob(j,p,dt,driving,speed,alive=true,conditions={}){if(!j||j.state!=='active')return '';if(j.kind==='vip'){const damage=Number.isFinite(conditions.damage)?conditions.damage:0;j.damageTaken=(j.damageTaken||0)+Math.max(0,damage-(j.lastDamage??damage));j.lastDamage=damage;if(j.damageTaken>8||conditions.wanted>0)alive=false;}if(!alive){j.state='failed';return 'failed';}j.left=Math.max(0,j.left-clamp(dt,0,.1));if(!j.left){j.state='failed';return 'failed';}if((j.kind==='courier'?driving:!driving)||distance(p,j.points[j.index])>(j.kind==='courier'?3:6)||p.y>2.2)return '';if(j.kind!=='race'&&j.kind!=='sprint'&&j.kind!=='courier'&&Math.abs(speed)>3.5)return 'slow';j.index++;if(j.index===j.points.length){j.state='complete';return 'complete';}return 'checkpoint';}
 function wantedTick(s,dt,{disabled=false,carrying=false,seen=false}={}){if(disabled){s.heat=0;s.quiet=0;return 0;}if(carrying){s.heat=Math.max(2,s.heat);s.quiet=0;}else if(seen){s.quiet=0;}else if(s.heat>0){s.quiet+=dt;if(s.quiet>8)s.heat=Math.max(0,s.heat-dt*.24);}return clamp(Math.ceil(s.heat/2),0,5);}
 function crime(s,amount){s.heat=clamp(s.heat+amount,0,10);s.quiet=0;}
 function bankTransfer(cash,bank,amount,deposit){if(![cash,bank,amount].every(Number.isFinite)||cash<0||bank<0||!Number.isSafeInteger(amount)||amount<=0||amount>(deposit?cash:bank))return null;return deposit?{cash:cash-amount,bank:bank+amount}:{cash:cash+amount,bank:bank-amount};}
 function roadImpact(speed,weight,dur,dist,radius){const impact=Math.abs(speed);return {speed:impact<.3?0:-Math.sign(speed)*Math.min(2.2,impact*.16),damage:clamp((impact-1.5)*.45*100/Math.max(50,dur),0,13),push:clamp(radius-dist+.12,.12,.85)/Math.max(.85,Math.min(1.35,weight))};}
 return {jobs,chapters,people,outfits,homes,normalizeStory,buy,completeChapter,challenge,challengeTap,distance,path,buildGraph,point,nearest,createJob,stepJob,wantedTick,crime,bankTransfer,roadImpact};
});
