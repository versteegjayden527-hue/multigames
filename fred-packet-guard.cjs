"use strict";
// Reject malformed network input before existing handlers dereference it.
function safeData(v,depth=0){
  if(v===null||typeof v==='string'||typeof v==='boolean')return true;
  if(typeof v==='number')return Number.isFinite(v);
  if(typeof v!=='object'||depth>10)return false;
  if(Array.isArray(v))return v.length<=2048&&v.every(x=>safeData(x,depth+1));
  const keys=Object.keys(v);
  return keys.length<=256&&keys.every(k=>!['__proto__','constructor','prototype','toString','valueOf'].includes(k)&&safeData(v[k],depth+1));
}
function installPacketGuard(socket){
  socket.use((packet,next)=>{
    const args=packet.slice(1),ack=typeof args.at(-1)==='function'?args.pop():null;
    // All current game events take either no argument or a plain object.
    if(args.length===0||(args.length===1&&args[0]!==null&&typeof args[0]==='object'&&!Array.isArray(args[0])&&safeData(args[0])))return next();
    if(ack)ack({error:'Ongeldig netwerkbericht'});
  });
}
module.exports={installPacketGuard,safeData};
