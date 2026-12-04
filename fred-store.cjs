'use strict';
const fs=require('fs'),path=require('path');
module.exports=function(file=process.env.FRED_STATE_FILE||path.join(__dirname,'..','.fred-data','fred-state.json')){
 let data={};try{data=JSON.parse(fs.readFileSync(file,'utf8'));if(!data||typeof data!=='object'||Array.isArray(data))throw Error('invalid state');}catch(e){if(e.code!=='ENOENT')throw e;}
 function save(){try{fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file+'.tmp',JSON.stringify(data),{mode:0o600});fs.renameSync(file+'.tmp',file);return true;}catch(e){console.error('Fred storage:',e.message);return false;}}
 return {get:(key,fallback)=>data[key]??fallback,set(key,value){data[key]=value;return save();}};
};
