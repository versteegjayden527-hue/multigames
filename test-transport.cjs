const assert=require('node:assert/strict'),fs=require('fs'),vm=require('vm'),R=require('./fred-city-transport.js'),L=require('./fred-car-life.js');
const free={floor:()=>0,allowed:()=>true};
let count=0;
for(const hz of [20,30,60,120])for(const kind of Object.keys(R.types)){
 const t=R.types[kind],s=R.state(kind,0,0,t.clear);
 for(let i=0;i<hz*3;i++){assert(R.step(s,{throttle:1,lift:1},1/hz,free));count++;}
 assert(s.v>1,kind);
 if(t.mode==='plane'||t.mode==='heli')assert(s.y>t.clear+1,kind+' lift');
 else assert.equal(s.y,t.clear);
 for(let i=0;i<hz*2;i++){assert(R.step(s,{throttle:1,steer:1,lift:0,wheelie:true},1/hz,free));count++;}
 assert(Math.abs(s.yaw)>.2);
 for(let i=0;i<hz*12;i++){assert(R.step(s,{brake:true,lift:-1},1/hz,free));count++;}
 assert(Math.abs(s.v)<.1);if(t.mode==='plane'||t.mode==='heli')assert(s.y<=t.clear+.03,kind+' landing '+s.y);
 assert(Number.isFinite(s.roll+s.pitch+s.wheel));
}
console.log('Vehicle simulation steps:',count);
for(const kind of Object.keys(R.types)){
 const t=R.types[kind],s=R.state(kind,0,0,t.clear);
 const env={floor:()=>0,allowed:(_,p)=>p.z<4};
 for(let i=0;i<500;i++)assert(R.step(s,{throttle:1},.02,env));
 assert(s.z<4&&s.z>=0);assert(s.hit);
 const boundary=R.state(kind,0,330-t.r,t.clear);
 for(let i=0;i<500;i++)assert(R.step(boundary,{throttle:1},.02,free));
 assert(boundary.z<=331-t.r);
}
console.log('Obstacle and boundary tests: 12');
assert.equal(R.state('bad',0,0,0),null);assert.equal(R.state('motor',NaN,0,0),null);
const stopped=R.state('motor',0,0,.66);const copy=JSON.stringify(stopped);assert(R.step(stopped,{throttle:1},0,free));assert.equal(JSON.stringify(stopped),copy);
for(let i=0;i<=100;i++){const p=R.recovery(i/100);assert(Number.isFinite(p.roll+p.knees+p.arms)&&p.roll>=0&&p.roll<=1.35);}
assert.equal(R.recovery(1).roll,0);console.log('Recovery pose samples: 101');
// Same selection and bridge functions from game, with exact recorded solid rectangles and an approximation of the connected nodes.
const solids=JSON.parse(fs.readFileSync('fred-car-city-solids.json','utf8'));const hit=(x,z,r,b)=>((x-Math.max(b.x-b.w/2,Math.min(x,b.x+b.w/2)))**2+(z-Math.max(b.z-b.d/2,Math.min(z,b.z+b.d/2)))**2)<r*r;
const blocked=(p,r,offset)=>Math.abs(p.x)>335-r||Math.abs(p.z)>335-r||solids.some(b=>p.y-offset<b.h-.12&&p.y-offset+(offset?1.95:1.9)>(b.bottom||0)+.03&&hit(p.x,p.z,r,b));
const graph=L.buildGraph(8,(x,z)=>!blocked({x,y:.72,z},3.34,.72));const nodes=[...graph.keys()].map(L.point);
class V{constructor(x=0,y=0,z=0){Object.assign(this,{x,y,z});}}
const h=fs.readFileSync('index.html','utf8');function take(a,b){const x=h.indexOf(a),y=h.indexOf(b,x);assert(x>=0&&y>x);return h.slice(x,y);}
const ctx={Math,THREE:{Vector3:V},transportRules:R,cityNodes:nodes,cars:[],player:{position:{x:0,z:-6}},inCar:null,cityBlocked:blocked,baseHeight:p=>ctx.onBridge(p.x,p.z)?.45:0,R1:{z0:53,z1:70,br:Array.from({length:17},(_,i)=>i-8)},R2:{x0:-107,x1:-90,br:Array.from({length:17},(_,i)=>i-8)}};
vm.createContext(ctx);vm.runInContext(take('function onBridge(','function nearWater(')+take('function cityTransportFloor(','function cityTransportModel('),ctx);
for(const x of [-240,-80,0,80,240])for(const z of [-240,-80,0,80,240]){ctx.player.position={x,z};for(const kind of Object.keys(R.types)){const p=ctx.cityTransportSite(kind);assert(p,kind+' site '+x+' '+z);assert(ctx.cityTransportAllowed(R.types[kind],p,p));}}
console.log('Start site checks in collider-only map: 150');

const vaultEnv={top:(x,z,y)=>z>=.6&&z<=3&&Math.abs(x)<1?1.2:-Infinity,clear:p=>!(p.z>.12&&p.z<3.48&&p.y<1.08)&&p.y<3,support:p=>p.z>=.6&&p.z<=3};
const to=R.vaultPlan({x:0,y:0,z:0},0,vaultEnv);assert(to&&to.y===1.2);for(let n=0;n<=100;n++)assert(vaultEnv.clear(R.vaultPoint({x:0,y:0,z:0},to,n/100)));
assert.equal(R.vaultPlan({x:0,y:0,z:0},0,{...vaultEnv,clear:p=>vaultEnv.clear(p)&&p.y<.8}),null);
assert.equal(R.vaultPlan({x:0,y:0,z:0},0,{...vaultEnv,top:()=>5}),null);
assert.equal(R.vaultPlan({x:0,y:0,z:0},Math.PI,vaultEnv),null);
console.log('Vault path, overhead, height and direction checks passed');
