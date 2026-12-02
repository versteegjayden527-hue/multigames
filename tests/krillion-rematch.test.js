const test=require('node:test');const assert=require('node:assert/strict');
const install=require('../krillion-race');const packs=require('../krillion-packs.json');
// In-memory Socket.IO interface: exercise real server event handlers with two clients.
function harness(){const sockets=[];let connect;const n={on:(ev,fn)=>{if(ev==='connection')connect=fn},to:code=>({emit:(ev,data)=>{for(const s of sockets)if(s.groups.has(code))s.events.push({ev,data})}})};install({of:()=>n},{roundMs:1000,transitionMs:1,openingMs:1});function add(id){const handlers={},s={id,data:{},groups:new Set(),events:[],on:(ev,fn)=>handlers[ev]=fn,join:c=>s.groups.add(c),leave:c=>s.groups.delete(c),send:(ev,data)=>{let response;handlers[ev](data,r=>response=r);return response},state:()=>s.events.filter(e=>e.ev==='state').at(-1)?.data,question:()=>s.events.filter(e=>e.ev==='question').at(-1)?.data};sockets.push(s);connect(s);return s;}return {add};}
const wait=async(fn)=>{for(let i=0;i<150;i++){const x=fn();if(x)return x;await new Promise(r=>setTimeout(r,3));}throw Error('timed out')};
test('same room: Classic -> Brawl Stars -> Clash Royale -> Classic, host/guest sync, stale answers rejected',async()=>{
 const h=harness(),a=h.add('host'),b=h.add('guest');assert.ok(a.send('create',{mode:'Classic',name:'A'}).ok);const code=a.state().code;assert.ok(b.send('join',{code,name:'B'}).ok);
 for(const [idx,mode] of ['Classic','Brawl Stars','Clash Royale','Classic'].entries()){
  assert.equal(a.state().phase,'lobby');assert.ok(b.send('setMode',{mode:'Clash Royale'}).error);assert.ok(a.send('setMode',{mode:'not a mode'}).error);assert.ok(a.send('setMode',{mode}).ok);assert.equal(b.state().mode,mode);assert.equal(b.state().code,code);assert.equal(a.state().players.length,2);
  a.send('start');assert.ok(a.send('setMode',{mode:'Brawl Stars'}).error);let matchId=a.state().matchId;assert.equal(matchId,idx+1);
  for(let i=0;i<7;i++){
   const question=await wait(()=>{const q=a.question();return q?.matchId===matchId&&q.i===i?q:null});assert.equal(b.question().q,question.q);const row=packs[mode].find(q=>q.q===question.q);assert.ok(row,mode+' '+question.q);
   assert.ok(a.send('answer',{i,matchId:matchId-1,skip:true}).error);const gold=Object.keys(row.a).find(k=>row.a[k]===100);
   const r=a.send('answer',{i,matchId,answer:gold});assert.equal(r.score,100,row.q);assert.ok(a.send('answer',{i,matchId,skip:true}).error);assert.equal(b.send('answer',{i,matchId,skip:true}).score,0);
  }
  await wait(()=>a.state().phase==='finished');assert.equal(a.state().players.find(p=>p.id==='host').depth,7000);assert.equal(b.state().phase,'finished');b.send('rematch');assert.equal(a.state().phase,'lobby');assert.equal(b.state().code,code);assert.ok(a.state().players.every(p=>p.depth===0&&!p.done));
 }
 a.send('leave');assert.equal(b.state().host,'guest');assert.ok(b.send('setMode',{mode:'Clash Royale'}).ok);b.send('leave');
});
