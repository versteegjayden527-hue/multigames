'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
// Separate namespace: does not change classic rooms, accounts or other games.
module.exports=function installRegions(io,app,root=__dirname){
 const liberty=require('./fred-liberty-online.cjs')(io);
 const ns=io.of('/regions'),rooms=new Map(),cap=12;
 const name=v=>typeof v==='string'?v.replace(/[<>\x00-\x1f]/g,'').trim().slice(0,18)||'Speler':'Speler';
 const cleanCode=v=>typeof v==='string'?v.trim().toUpperCase().slice(0,6):'';
 const safeAck=fn=>typeof fn==='function'?fn:()=>{};
 const info=r=>({code:r.code,visibility:r.visibility,count:r.members.size,capacity:cap,host:r.members.get(r.host)?.name||'Speler',spawn:r.spawn});
 const members=r=>[...r.members].map(([id,v])=>({id,name:v.name}));
 function publish(r){ns.to('region:'+r.code).emit('members',{...info(r),members:members(r)});}
 function leave(s){const r=rooms.get(s.data.regionCode);delete s.data.regionCode;if(!r)return;s.leave('region:'+r.code);r.members.delete(s.id);if(!r.members.size){rooms.delete(r.code);return;}if(r.host===s.id)r.host=r.members.keys().next().value;publish(r);}
 function join(s,r,n,ack){if(!r)return ack({ok:false,error:'Room niet gevonden.'});if(r.members.size>=cap&&!r.members.has(s.id))return ack({ok:false,error:'Room is vol.'});leave(s);rooms.set(r.code,r);if(!r.members.size)r.host=s.id;r.members.set(s.id,{name:name(n),state:null,last:0});s.data.regionCode=r.code;s.join('region:'+r.code);ack({ok:true,...info(r),members:members(r),id:s.id});publish(r);}
 ns.on('connection',s=>{
  let lastAction=0;function allowed(ack){const now=Date.now();if(now-lastAction<350){ack({ok:false,error:'Probeer het over een moment opnieuw.'});return false;}lastAction=now;return true;}
  s.on('create',(d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;d=d&&typeof d==='object'?d:{};if(rooms.size>=250)return ack({ok:false,error:'Roomlimiet bereikt.'});let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));const r={code,visibility:d.visibility==='public'?'public':'private',spawn:Number.isInteger(d.spawn)&&d.spawn>=0&&d.spawn<9?d.spawn:1,host:s.id,members:new Map()};join(s,r,d.name,ack);});
  s.on('join',(d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;d=d&&typeof d==='object'?d:{};join(s,rooms.get(cleanCode(d.code)),d.name,ack);});
  s.on('list',(_d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;ack({ok:true,rooms:[...rooms.values()].filter(r=>r.visibility==='public'&&r.members.size<cap).slice(0,50).map(info)});});
  s.on('leave',(_d,cb)=>{leave(s);safeAck(cb)({ok:true});});
  s.on('pose',d=>{const r=rooms.get(s.data.regionCode),p=r?.members.get(s.id),now=Date.now();if(!p||now-p.last<40||!d||typeof d!=='object')return;
   if(!['x','y','z','a','pitch','speed'].every(k=>typeof d[k]==='number'&&Number.isFinite(d[k])))return;
   if(Math.abs(d.x)>1000||d.z< -750||d.z>1600||d.y< -100||d.y>400||Math.abs(d.speed)>40||Math.abs(d.pitch)>1.6)return;
   p.last=now;p.state={x:d.x,y:d.y,z:d.z,a:Math.atan2(Math.sin(d.a),Math.cos(d.a)),pitch:d.pitch,speed:d.speed,at:now};
  });
  s.on('disconnect',()=>leave(s));
 });
 const timer=setInterval(()=>{const now=Date.now();for(const r of rooms.values()){const states=[];for(const [id,p] of r.members)if(p.state&&now-p.last<4000)states.push({id,name:p.name,...p.state});if(states.length)ns.to('region:'+r.code).volatile.emit('snapshot',states);}},67);timer.unref?.();
 // The map is a single independently compressed asset archive. Only requested ranges
 // are streamed; the whole map is never loaded into server memory.
 const packPath=path.join(root,'regions-map.pack'); let pack=null;
 try {
  const fd=fs.openSync(packPath,'r');try{const size=fs.fstatSync(fd).size,b=Buffer.alloc(4);if(fs.readSync(fd,b,0,4,0)!==4)throw Error('short header');const n=b.readUInt32LE(0);if(n<2||n>65536||n+4>size)throw Error('bad header');const h=Buffer.alloc(n);if(fs.readSync(fd,h,0,n,4)!==n)throw Error('short index');const meta=JSON.parse(h.toString('utf8'));if(meta.version!==1||!meta.files||!meta.hash)throw Error('bad index');for(const [k,v] of Object.entries(meta.files)){if(!/^[a-zA-Z0-9_.-]+$/.test(k)||!Number.isSafeInteger(v.o)||!Number.isSafeInteger(v.n)||!Number.isSafeInteger(v.raw)||v.o<0||v.n<1||v.raw<1||v.o+v.n>size-4-n)throw Error('bad asset '+k);}pack={base:4+n,files:meta.files,hash:meta.hash};}finally{fs.closeSync(fd);}
 }catch(err){console.warn('Regions map pack unavailable:',err.message);}
 const mime={'.bin':'application/octet-stream','.webp':'image/webp','.png':'image/png','.json':'application/json; charset=utf-8','.js':'application/javascript; charset=utf-8'};
 app.get(/^\/regions\/([a-zA-Z0-9_.-]+)$/, (req,res,next)=>{
  const key=req.params[0];if(!pack)return next();if(!Object.hasOwn(pack.files,key))return next();const a=pack.files[key];
  const gz=a.gz&&req.acceptsEncodings('gzip');const etag='W/"regions-'+pack.hash+'-'+key+(gz?'-gz':'-raw')+'"';
  res.set({'Content-Type':mime[path.extname(key)]||'application/octet-stream','Cache-Control':'public, max-age=3600','ETag':etag,'Content-Length':String(gz?a.n:a.raw)});
  if(a.gz)res.vary('Accept-Encoding');if(gz)res.set('Content-Encoding','gzip');
  if(req.fresh)return res.status(304).end();if(req.method==='HEAD')return res.end();
  const stream=fs.createReadStream(packPath,{start:pack.base+a.o,end:pack.base+a.o+a.n-1});let decoded=null;
  res.on('close',()=>{stream.destroy();decoded?.destroy();});stream.on('error',()=>res.destroy());
  if(a.gz&&!gz){decoded=zlib.createGunzip();decoded.on('error',()=>res.destroy());stream.pipe(decoded).pipe(res);}else stream.pipe(res);
 });
 return {rooms,ns,close:()=>{clearInterval(timer);liberty.close();}};
};
