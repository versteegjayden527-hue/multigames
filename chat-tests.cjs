'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const FredProject=require('./project.js');
class Element{
 constructor(){this.value='';this.checked=false;this.disabled=false;this.hidden=false;this.children=[];this.textContent='';this.handlers={}}
 append(...x){this.children.push(...x)} replaceChildren(...x){this.children=x} addEventListener(k,f){this.handlers[k]=f} focus(){} remove(){} setAttribute(){} click(){}
}
function fixture(){
 const dom=new Map(),get=id=>{if(!dom.has(id))dom.set(id,new Element());return dom.get(id)};
 let signed=true,handler=async()=>({message:{content:'Hoi!'}}),calls=[];
 const world={console,TextEncoder,Blob,AbortController,URL,setTimeout,clearTimeout,matchMedia:()=>({matches:false}),FredProject,localStorage:{getItem:()=>null,setItem(){}},fetch:async()=>({ok:true,json:async()=>({enabled:false})}),document:{getElementById:get,createElement:()=>new Element(),createTextNode:t=>t,body:new Element(),head:new Element()},puter:{auth:{isSignedIn:()=>signed,signIn:async()=>{signed=true}},ai:{chat:(...args)=>{calls.push(args);return handler(...args)}}},FredRepo:{context:async()=>''}};
 world.window=world;vm.createContext(world);vm.runInContext(fs.readFileSync(__dirname+'/studio.js','utf8'),world);
 const send=async q=>{get('prompt').value=q;await get('send').onclick({preventDefault(){}})};
 const texts=()=>get('messages').children.map(x=>x.textContent).join('\n');
 return {get,world,calls,send,texts,setSigned:x=>signed=x,setHandler:x=>handler=x}
}
(async()=>{
 const f=fixture();await f.send('Hallo');assert.equal(f.calls.length,1);assert.equal(f.calls[0][1],false);assert.equal(f.get('send').disabled,false);assert.equal(f.get('activity').textContent,'Antwoord ontvangen');
 await f.get('connectionTest').onclick();assert.equal(typeof f.calls[1][0],'string');assert.match(f.texts(),/Puter antwoordde/);
 f.get('repoUse').checked=true;f.get('repo').value='owner/multigames';f.world.FredRepo.context=async()=>{throw Error('offline')};await f.send('Nog een vraag');assert.equal(f.calls.length,3);assert.match(f.texts(),/GitHub overgeslagen/);
 f.setHandler(async()=>{throw {msg:'Tegoed op'}});await f.send('Bewaar dit');assert.equal(f.get('prompt').value,'Bewaar dit');assert.equal(f.get('send').disabled,false);assert.match(f.texts(),/Tegoed op/);
 f.setSigned(false);await f.send('Niet ingelogd');assert.equal(f.calls.length,4);assert.match(f.get('status').textContent,/niet ingelogd/);f.setSigned(true);
 f.get('repoUse').checked=false;f.setHandler(()=>new Promise(()=>{}));const pending=f.send('Wachten');await Promise.resolve();f.get('stop').onclick();await pending;assert.equal(f.get('send').disabled,false);assert.equal(f.get('prompt').value,'Wachten');
 f.setHandler(async()=>({message:{content:'Game klaar.\n```html file:index.html\n<!doctype html><html></html>\n```'}}));await f.send('Maak een game');assert.match(f.get('projectCount').textContent,/1 bestanden/);assert.equal(f.get('zip').disabled,false);
 console.log('7 checks passed: send, diagnostic, GitHub fallback, AI error, auth, stop, project generation');
})().catch(e=>{console.error(e);process.exitCode=1});
