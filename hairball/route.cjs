"use strict";
const http=require("node:http"),fs=require("node:fs"),path=require("node:path"),zlib=require("node:zlib"),game=require("./online-room");
const assets=new Map([["/","index.html"],["/index.html","index.html"],["/style.css","style.css"],["/game.js","game.js"],["/online-room.js","online-room.js"],["/p2p.js","p2p.js"],["/madness-rules.js","madness-rules.js"],["/upgrade-rules.js","upgrade-rules.js"],["/tegel.js","tegel.js"],["/brainrot-data.js","brainrot-data.js"],["/voice-codec.js","voice-codec.js"],["/voice-studio.js","voice-studio.js"],["/assets/final-ball.webp","assets/final-ball.webp"]]);
for(const c of require("./brainrot-data").characters)assets.set("/assets/sounds/"+c.id+".mp3","assets/sounds/"+c.id+".mp3");
const types={".html":"text/html; charset=utf-8",".css":"text/css; charset=utf-8",".js":"application/javascript; charset=utf-8",".webp":"image/webp",".mp3":"audio/mpeg"};
const JSONHeaders={"Content-Type":"application/json; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff"};
function json(res,status,body){if(res.writableEnded)return;let bytes=Buffer.from(JSON.stringify(body));if(bytes.length>1600&&/\bgzip\b/.test(res.req.headers["accept-encoding"]||"")){bytes=zlib.gzipSync(bytes,{level:3});res.writeHead(status,{...JSONHeaders,"Content-Encoding":"gzip","Vary":"Accept-Encoding","Content-Length":bytes.length})}else res.writeHead(status,{...JSONHeaders,"Content-Length":bytes.length});res.end(bytes)}
function read(req,max=4096){return new Promise((resolve,reject)=>{let buf="",size=0;req.on("data",chunk=>{size+=chunk.length;if(size>max){reject(Error("Bericht te groot"));req.resume();return}buf+=chunk});req.on("end",()=>{try{let b=JSON.parse(buf||"{}");if(!b||typeof b!=="object"||Array.isArray(b))throw Error();resolve(b)}catch{reject(Error("Ongeldig bericht"))}});req.on("error",reject)})}
const createLimits=new Map();
async function handler(req,res){
 let pathname;try{pathname=new URL(req.url,"http://localhost").pathname}catch{res.writeHead(400);res.end();return}
 if(pathname.startsWith("/api/")){
  if(pathname==="/api/health"&&req.method==="GET")return json(res,200,{online:true,version:8});
  if(pathname==="/api/rooms"&&req.method==="GET")return json(res,200,{rooms:game.list()});
  if(req.method!=="POST")return json(res,405,{error:"Ongeldige aanvraag"});
  try{const b=await read(req,pathname==="/api/voice/set"?360000:4096);
   if(pathname==="/api/join"){const ip=req.socket.remoteAddress,now=Date.now();let limit=createLimits.get(ip)||{time:now,count:0};if(now-limit.time>60000)limit={time:now,count:0};if(++limit.count>45)return json(res,429,{error:"Te veel aanvragen. Probeer straks opnieuw."});createLimits.set(ip,limit);return json(res,200,game.join(b))}
   if(pathname==="/api/voice/set")return json(res,200,game.setVoice(b));
   if(pathname==="/api/voice/clear")return json(res,200,game.clearVoice(b));
   if(pathname==="/api/voice/get"){const bytes=game.getVoice(b);res.writeHead(200,{"Content-Type":"audio/wav","Content-Length":bytes.length,"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"});res.end(bytes);return}
   if(pathname==="/api/input")return json(res,200,game.controls(b));
   if(pathname==="/api/respawn")return json(res,200,game.respawn(b));
   if(pathname==="/api/leave"){game.leave(b.token);return json(res,200,{ok:true})}
   return json(res,404,{error:"Onbekende aanvraag"});
  }catch(e){return json(res,400,{error:e.message||"Online server niet beschikbaar."})}
 }
 if(!["GET","HEAD"].includes(req.method)){res.writeHead(405,{"Allow":"GET, HEAD"});res.end("Method not allowed");return}
 const file=assets.get(pathname);if(!file){res.writeHead(404,{"Content-Type":"text/plain; charset=utf-8"});res.end("Not found");return}
 const full=path.join(__dirname,file);
 fs.stat(full,(err,stat)=>{if(err){res.writeHead(404);res.end();return}res.writeHead(200,{"Content-Type":types[path.extname(full)],"Content-Length":stat.size,"Cache-Control":"no-cache","X-Content-Type-Options":"nosniff"});if(req.method==="HEAD")res.end();else fs.createReadStream(full).pipe(res)})
}

setInterval(()=>{let now=Date.now();for(let [ip,v] of createLimits)if(now-v.time>120000)createLimits.delete(ip)},60000).unref();
module.exports=handler;
