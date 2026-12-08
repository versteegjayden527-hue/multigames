'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
// Separate namespace: does not change classic rooms, accounts or other games.
module.exports=function installRegions(io,app,root=__dirname){
 const ns=io.of('/regions'),rooms=new Map(),cap=12;let spawnCount=5,bounds={minX:-1000,maxX:1000,minZ:-1100,maxZ:2050,minY:-100,maxY:400};try{const manifest=JSON.parse(fs.readFileSync(path.join(root,'regions','manifest.json'),'utf8'));if(Array.isArray(manifest.spawns)&&manifest.spawns.length)spawnCount=manifest.spawns.length;if(manifest.bounds){bounds.minX=Number.isFinite(manifest.bounds.minX)?manifest.bounds.minX:bounds.minX;bounds.maxX=Number.isFinite(manifest.bounds.maxX)?manifest.bounds.maxX:bounds.maxX;bounds.minZ=Number.isFinite(manifest.bounds.minZ)?manifest.bounds.minZ:bounds.minZ;bounds.maxZ=Number.isFinite(manifest.bounds.maxZ)?manifest.bounds.maxZ:bounds.maxZ;}}catch(_){};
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
  s.on('create',(d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;d=d&&typeof d==='object'?d:{};if(rooms.size>=250)return ack({ok:false,error:'Roomlimiet bereikt.'});let code;do{code=crypto.randomBytes(3).toString('hex').toUpperCase();}while(rooms.has(code));const r={code,visibility:d.visibility==='public'?'public':'private',spawn:Number.isInteger(d.spawn)&&d.spawn>=0&&d.spawn<spawnCount?d.spawn:crypto.randomInt(spawnCount),host:s.id,members:new Map()};join(s,r,d.name,ack);});
  s.on('join',(d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;d=d&&typeof d==='object'?d:{};join(s,rooms.get(cleanCode(d.code)),d.name,ack);});
  s.on('list',(_d,cb)=>{const ack=safeAck(cb);if(!allowed(ack))return;ack({ok:true,rooms:[...rooms.values()].filter(r=>r.visibility==='public'&&r.members.size<cap).slice(0,50).map(info)});});
  s.on('leave',(_d,cb)=>{leave(s);safeAck(cb)({ok:true});});
  s.on('pose',d=>{const r=rooms.get(s.data.regionCode),p=r?.members.get(s.id),now=Date.now();if(!p||now-p.last<40||!d||typeof d!=='object')return;
   if(!['x','y','z','a','pitch','speed'].every(k=>typeof d[k]==='number'&&Number.isFinite(d[k])))return;
   if(d.x<bounds.minX-120||d.x>bounds.maxX+120||d.z<bounds.minZ-120||d.z>bounds.maxZ+120||d.y<bounds.minY||d.y>bounds.maxY||Math.abs(d.speed)>40||Math.abs(d.pitch)>1.6)return;
   p.last=now;p.state={x:d.x,y:d.y,z:d.z,a:Math.atan2(Math.sin(d.a),Math.cos(d.a)),pitch:d.pitch,speed:d.speed,at:now};
  });
  s.on('disconnect',()=>leave(s));
 });
 const timer=setInterval(()=>{const now=Date.now();for(const r of rooms.values()){const states=[];for(const [id,p] of r.members)if(p.state&&now-p.last<4000)states.push({id,name:p.name,...p.state});if(states.length)ns.to('region:'+r.code).volatile.emit('snapshot',states);}},67);timer.unref?.();
 // Compress the large existing triangle buffers in transit, no duplicate assets needed.
 // Install before express.static; clients that do not accept gzip use the original file.
 app.get(/^\/regions\/(-?\d+_-?\d+|global)\.bin$/, (req,res,next)=>{
  if(!/\bgzip\b/i.test(req.headers['accept-encoding']||'')||!req.acceptsEncodings('gzip'))return next();
  const file=path.join(root,'regions',req.params[0]+'.bin');
  fs.stat(file,(err,st)=>{if(err||!st.isFile())return next();
   const etag='W/"regions-gz-'+st.size+'-'+Math.floor(st.mtimeMs)+'"';
   res.set({'Content-Type':'application/octet-stream','Content-Encoding':'gzip','Cache-Control':'public, max-age=86400','ETag':etag});res.vary('Accept-Encoding');
   if(req.fresh)return res.status(304).end();if(req.method==='HEAD')return res.end();
   const input=fs.createReadStream(file),gzip=zlib.createGzip({level:1});
   res.on('close',()=>{input.destroy();gzip.destroy();});input.on('error',()=>res.destroy());gzip.on('error',()=>res.destroy());input.pipe(gzip).pipe(res);
  });
 });
 return {rooms,ns,close:()=>clearInterval(timer)};
};
