/* Peer-to-peer rooms: the host's browser runs the original room simulation.
   PeerJS Cloud brokers connections, not game state. No Node/Render endpoints. */
(function(root){
"use strict";
const Engine=root.HairballRoomEngine, PREFIX="freds-hairball-rush-v8-", MAX=6;
let active=null,loading=null;
const clone=x=>JSON.parse(JSON.stringify(x));
const err=message=>new Error(message);
function library(){
 if(root.Peer)return Promise.resolve(root.Peer);
 if(loading)return loading;
 loading=(async()=>{for(const url of [
  "https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js",
  "https://unpkg.com/peerjs@1.5.5/dist/peerjs.min.js"
 ]){try{await new Promise((ok,no)=>{const s=document.createElement("script");let timer=setTimeout(()=>{s.remove();no(err("Timeout"))},6500);s.src=url;s.async=true;s.onload=()=>{clearTimeout(timer);root.Peer?ok():no(err("PeerJS ontbreekt"))};s.onerror=()=>{clearTimeout(timer);s.remove();no(err("Script niet geladen"))};document.head.append(s)});return root.Peer}catch{}}throw err("Verbindingsdienst kon niet laden. Controleer internet of probeer opnieuw.")})().catch(e=>{loading=null;throw e});
 return loading;
}
function ready(peer,timeout=14000){return new Promise((ok,no)=>{const t=setTimeout(()=>no(err("Verbindingsdienst reageert niet. Probeer opnieuw.")),timeout);let done=false;const finish=(error)=>{if(done)return;done=true;clearTimeout(t);peer.off?.("open",opened);peer.off?.("error",failed);error?no(error):ok()};const opened=()=>finish();const failed=e=>finish(err(e.type==="unavailable-id"?"Kamer-code bezet. Probeer opnieuw.":"Verbindingsdienst niet bereikbaar: "+(e.type||"netwerkfout")));peer.on("open",opened);peer.on("error",failed);if(peer.open)finish()})}
function openConnection(conn,peer,timeout=18000){return new Promise((ok,no)=>{let done=false,t=setTimeout(()=>finish(err("Geen verbinding met de host. Controleer de code en laat de host zijn tabblad openhouden.")),timeout);function finish(e){if(done)return;done=true;clearTimeout(t);conn.off?.("open",opened);conn.off?.("error",failed);conn.off?.("close",closed);peer.off?.("error",peerError);e?no(e):ok()}const opened=()=>finish(),failed=()=>finish(err("Directe verbinding mislukt. Probeer een ander netwerk.")),closed=()=>finish(err("Host heeft de verbinding gesloten.")),peerError=e=>{if(e.type==="peer-unavailable")finish(err("Kamer niet gevonden. Controleer de code."));else finish(err("Verbindingsdienst: "+(e.type||"netwerkfout")))};conn.on("open",opened);conn.on("error",failed);conn.on("close",closed);peer.on("error",peerError);if(conn.open)finish()})}
function encode(bytes){let s="";for(let i=0;i<bytes.length;i+=8192)s+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(s)}
function dispatch(method,d){switch(method){case "api/input":return Engine.controls(d);case "api/respawn":return Engine.respawn(d);case "api/voice/set":return Engine.setVoice(d);case "api/voice/clear":return Engine.clearVoice(d);case "api/voice/get":return {data:encode(Engine.getVoice(d))};case "api/leave":Engine.leave(d.token);return {ok:true};default:throw err("Onbekende aanvraag.")}}
function remember(code){try{localStorage.setItem("hairball-last-p2p",code)}catch{}}
function recent(){try{return localStorage.getItem("hairball-last-p2p")||""}catch{return ""}}
function closeSession(s){if(!s||s.closed)return;s.closed=true;if(active===s)active=null;clearInterval(s.timer);for(const p of s.pending?.values()||[]){clearTimeout(p.timer);p.no(err("Verbinding met host verlopen."))}s.pending?.clear();if(s.host){for(const [conn,m] of s.guests){if(m.token)Engine.leave(m.token);try{conn.close()}catch{}}if(s.token)Engine.leave(s.token);s.guests.clear()}try{s.conn?.close()}catch{}try{s.peer?.destroy()}catch{}}
function bindGuest(s,conn){
 if(s.closed||s.guests.size>=MAX+2){conn.close();return}
 let member={token:null,last:0,joinTimer:null,rateAt:Date.now(),rate:0};s.guests.set(conn,member);
 function cleanup(){clearTimeout(member.joinTimer);if(member.token)Engine.leave(member.token);s.guests.delete(conn)}
 member.joinTimer=setTimeout(()=>{if(!member.token){cleanup();conn.close()}},18000);
 conn.on("close",cleanup);conn.on("error",()=>{cleanup();conn.close()});
 conn.on("data",msg=>{
  if(s.closed||!msg||msg.v!==8||msg.type!=="request"||!Number.isSafeInteger(msg.id)||msg.id<1||typeof msg.method!=="string"||!msg.data||typeof msg.data!=="object"||Array.isArray(msg.data))return;
  const now=Date.now();if(now-member.rateAt>=1000){member.rateAt=now;member.rate=0}if(++member.rate>45){cleanup();conn.close();return}
  let value,error;try{
   if(msg.method==="api/join"){
    if(member.token)throw err("Je zit al in de kamer.");
    if(Engine.sessions.size>=MAX)throw err("Kamer is vol (maximaal "+MAX+" spelers).");
    let d=msg.data;value=Engine.join({code:s.room,name:typeof d.name==="string"?d.name.slice(0,18):"",skin:d.skin,style:d.style});member.token=value.token;clearTimeout(member.joinTimer);
   }else{
    if(!member.token||!Engine.sessions.has(member.token))throw err("Verbinding verlopen. Join opnieuw.");
    // Ignore any client-supplied token/room: a peer may only control its own ball.
    const d={...msg.data,token:member.token};value=dispatch(msg.method,d);
   }
  }catch(e){error=e.message||"Aanvraag mislukt."}
  try{conn.send({v:8,type:"response",id:msg.id,value:error?null:clone(value),error:error||null})}catch{cleanup();conn.close()}
  if(msg.method==="api/leave"&&!error){cleanup();setTimeout(()=>conn.close(),120)}
 });
}
function rpc(s,method,data,timeout=5000){
 if(s.closed||!s.conn?.open)return Promise.reject(err("Verbinding met host verlopen."));
 if(s.pending.size>24)return Promise.reject(err("Te veel openstaande aanvragen."));
 const id=++s.seq;
 return new Promise((ok,no)=>{let timer=setTimeout(()=>{s.pending.delete(id);no(err("Host reageert niet. Houd het spel open."))},timeout);s.pending.set(id,{ok,no,timer});try{s.conn.send({v:8,type:"request",id,method,data:data||{}})}catch(e){clearTimeout(timer);s.pending.delete(id);no(e)}})
}
async function join(data){
 if(active)closeSession(active);
 const Peer=await library();
 let s={host:!data.code,peer:null,conn:null,token:null,room:null,closed:false,guests:new Map(),pending:new Map(),seq:0};active=s;
 try{
  if(s.host){
   const initial=Engine.join({...data,private:true});s.token=initial.token;s.room=initial.room;
   s.peer=new Peer(PREFIX+s.room,{secure:true,debug:0});
   s.peer.on("connection",conn=>bindGuest(s,conn));await ready(s.peer);
   if(s.closed)throw err("Kamer geannuleerd.");
   // Tick only while hosting. The browser remains the world's authority.
   Engine.pulse();s.timer=setInterval(()=>{Engine.pulse();for(let [conn,g] of s.guests){if(g.token&&!Engine.sessions.has(g.token)){s.guests.delete(conn);conn.close()}}},50);
   s.peer.on("error",()=>{});s.peer.on("disconnected",()=>{if(!s.closed)try{s.peer.reconnect()}catch{}});
   remember(s.room);return clone(initial);
  }
  s.room=String(data.code).trim().toUpperCase();if(!/^[A-F0-9]{6}$/.test(s.room))throw err("Ongeldige kamer-code.");
  s.peer=new Peer({secure:true,debug:0});await ready(s.peer);
  if(s.closed)throw err("Kamer geannuleerd.");
  s.conn=s.peer.connect(PREFIX+s.room,{reliable:true,serialization:"binary"});
  s.conn.on("data",msg=>{if(msg?.v!==8||msg.type!=="response")return;const p=s.pending.get(msg.id);if(!p)return;s.pending.delete(msg.id);clearTimeout(p.timer);msg.error?p.no(err(msg.error)):p.ok(msg.value)});
  await openConnection(s.conn,s.peer);
  s.conn.on("close",()=>closeSession(s));s.conn.on("error",()=>closeSession(s));s.peer.on("error",()=>{});
  const result=await rpc(s,"api/join",data,10000);s.token=result.token;remember(s.room);return result;
 }catch(e){closeSession(s);throw e}
}
async function request(method,data,timeout){
 if(method==="api/rooms")return {rooms:[]};
 if(method==="api/join")return join(data);
 const s=active;if(!s||s.closed||!s.token||data?.token!==s.token)throw err("Verbinding verlopen. Join opnieuw.");
 if(method==="api/leave"){try{if(!s.host)await rpc(s,method,data,Math.min(timeout||1500,1500));}catch{}finally{closeSession(s)}return {ok:true}}
 if(s.host)return clone(dispatch(method,{...data,token:s.token}));
 return rpc(s,method,data,timeout);
}
root.HairballP2P={request,recent,isHost:()=>!!active?.host,close:()=>closeSession(active),max:MAX};
})(globalThis);
