"use strict";
const vm=require("node:vm"),fs=require("node:fs"),path=require("node:path"),assert=require("node:assert/strict"),{EventEmitter}=require("node:events"),crypto=require("node:crypto");
const registry=new Map();
class Connection extends EventEmitter{
 constructor(){super();this.open=false}
 send(message){if(!this.open)throw Error("closed");const value=structuredClone(message);setImmediate(()=>{if(this.other.open)this.other.emit("data",value)})}
 close(){if(!this.open)return;this.open=false;this.other.open=false;this.emit("close");this.other.emit("close")}
}
class Peer extends EventEmitter{
 constructor(id){super();this.id=typeof id==="string"?id:crypto.randomUUID();this.connections=[];setImmediate(()=>{if(registry.has(this.id))return this.emit("error",{type:"unavailable-id"});registry.set(this.id,this);this.open=true;this.emit("open",this.id)})}
 connect(id){const a=new Connection(),b=new Connection();a.other=b;b.other=a;this.connections.push(a);setImmediate(()=>{const host=registry.get(id);if(!host){this.emit("error",{type:"peer-unavailable"});return}host.connections.push(b);host.emit("connection",b);a.open=b.open=true;a.emit("open");b.emit("open")});return a}
 destroy(){registry.delete(this.id);this.open=false;for(const c of this.connections)c.close()}
}
function browser(){let storage=new Map(),ctx=vm.createContext({crypto:crypto.webcrypto,Peer,setTimeout,clearTimeout,setInterval,clearInterval,btoa,atob,console,localStorage:{getItem:k=>storage.get(k),setItem:(k,v)=>storage.set(k,v)}});for(const file of ["brainrot-data.js","voice-codec.js","madness-rules.js","upgrade-rules.js","online-room.js","p2p.js"])vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"),ctx,{filename:file});return ctx}
(async()=>{const h=browser(),g=browser(),g2=browser();try{
 let host=await h.HairballP2P.request("api/join",{name:"Host",mode:"knal",botCount:0});
 assert.match(host.room,/^[A-F0-9]{6}$/);assert(h.HairballP2P.isHost());
 let guest=await g.HairballP2P.request("api/join",{name:"Guest",code:host.room});
 let other=await g2.HairballP2P.request("api/join",{name:"Other",code:host.room});
 assert.equal(guest.room,host.room);assert.equal(other.state.players,3);assert.equal(h.HairballRoomEngine.sessions.size,3);
 let result=await g.HairballP2P.request("api/input",{token:guest.token,x:1,z:0,round:0,rev:-1,ack:0,actions:{jump:1}});
 assert.equal(result.players,3);assert(result.balls.some(b=>b.id===host.id));assert.equal(result.me.stats.jumps,1);
 const r=[...h.HairballRoomEngine.rooms.values()][0],p=r.players.get(guest.id);p.jump=p.jumpV=0;r.brains=[{id:"barg",x:p.x,z:p.z,r:1.55}];h.HairballRoomEngine.tick(r,.01);
 result=await g.HairballP2P.request("api/input",{token:guest.token,x:0,z:0,round:0,rev:-1,ack:0});
 assert.equal(result.me.upgrades.barg,1);
 await assert.rejects(g.HairballP2P.request("api/input",{token:host.token,x:1,z:1}),/verlopen/);
 // Test guest voice upload and a second guest retrieval through host.
 const clip=vm.runInContext("VoiceCodec.encode([Float32Array.from({length:16000},(_,i)=>Math.sin(i/9)*.3)],16000)",g);
 const encoded=Buffer.from(clip).toString("base64");
 const voice=await g.HairballP2P.request("api/voice/set",{token:guest.token,id:"melk",data:encoded});
 const received=await g2.HairballP2P.request("api/voice/get",{token:other.token,key:voice.key});assert.equal(received.data,encoded);
 await g.HairballP2P.request("api/leave",{token:guest.token});assert.equal(h.HairballRoomEngine.sessions.size,2);
 await h.HairballP2P.request("api/leave",{token:host.token});
 await assert.rejects(g2.HairballP2P.request("api/input",{token:other.token,x:0,z:0}),/verlopen/);
 console.log("PASS host + 2 guests, snapshots, upgrades, voice transfer, token isolation, guest leave and host closure (simulated PeerJS transport)");
}finally{h.HairballP2P.close();g.HairballP2P.close();g2.HairballP2P.close()}})().catch(e=>{console.error(e);process.exitCode=1});
