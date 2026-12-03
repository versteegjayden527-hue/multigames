'use strict';
const fs=require('node:fs');
const path=require('node:path');
const {gzip}=require('node:zlib');
const core=require('./krillion-extra.js');
const manifest=require('./krillion-answer-shards/manifest.json');
const shards=new Map();
function read(id){
 const file=manifest[id];
 if(typeof file!=='string'||!/^answers-[0-9]+\.json$/.test(file))return null;
 let shard=shards.get(file);
 if(shard)shards.delete(file);
 else shard=JSON.parse(fs.readFileSync(path.join(__dirname,'krillion-answer-shards',file),'utf8'));
 shards.set(file,shard);
 while(shards.size>3)shards.delete(shards.keys().next().value);
 return Object.hasOwn(shard,id)?shard[id]:null;
}
function find(q,input){
 if(!Number.isInteger(q?.extra))return null;
 try{return core.exact(read(q.extra)||core.empty,input)}
 catch(error){console.error('Could not read the Krillion answer supplement:',error.code||error.message);return null}
}
function register(app){
 app.get('/api/krillion/extra/:id', (req,res,next)=>{
  if(!/^(0|[1-9][0-9]{0,3})$/.test(req.params.id))return res.sendStatus(404);
  try{
   const answers=read(Number(req.params.id));
   if(!answers)return res.sendStatus(404);
   res.set('Cache-Control','private, no-cache').vary('Accept-Encoding');
   if(req.acceptsEncodings('gzip','identity')!=='gzip'||answers.length<250)
    return res.json(answers);
   gzip(JSON.stringify(answers),{level:3},(err,data)=>{
    if(res.destroyed)return;
    if(err)return next(err);
    res.type('application/json').set('Content-Encoding','gzip').send(data);
   });
  }catch(error){next(error);}
 });
}
module.exports={read,find,register};
