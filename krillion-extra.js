(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.krillionSupplement=api;
})(typeof globalThis==='object'?globalThis:this,()=>{
 'use strict';
 // Supplemental answers use the ordinary Plankton tier, never a bonus.
 const SCORE=10, empty=Object.freeze([]);
 const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
 function exact(rows,input){
  if(typeof input!=='string'||input.length>160)return null;
  const key=norm(input);if(!key)return null;
  let lo=0,hi=rows.length-1;
  while(lo<=hi){
   const mid=(lo+hi)>>1,answer=rows[mid],test=norm(answer);
   if(test===key)return {answer,score:SCORE,key};
   if(test<key)lo=mid+1;else hi=mid-1;
  }
  return null;
 }
 function browserLoader(fetcher){
  const recent=new Map();
  return function load(q){
   const id=q?.extra;
   if(!Number.isInteger(id)||id<0)return Promise.resolve(empty);
   if(recent.has(id)){const value=recent.get(id);recent.delete(id);recent.set(id,value);return value;}
   const value=fetcher('/api/krillion/extra/'+id).then(async response=>{
    if(!response.ok)throw Error('Supplement '+response.status);
    const rows=await response.json();
    if(!Array.isArray(rows))throw Error('Invalid answer supplement');
    return rows;
   }).catch(error=>{if(recent.get(id)===value)recent.delete(id);throw error});
   recent.set(id,value);
   while(recent.size>3)recent.delete(recent.keys().next().value);
   return value;
  };
 }
 return {SCORE,empty,norm,exact,browserLoader};
});
