'use strict';
const $=id=>document.getElementById(id);
let password='',timer,selected='',fingerprint='',loaded='',generation=0;
function msg(t){$('message').textContent=t}
async function request(path='',body){
 const epoch=generation;
 const r=await fetch('../api/fred-ai/taken'+path,{method:body?'POST':'GET',headers:{Authorization:'Bearer '+password,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined,cache:'no-store',redirect:'error'});
 if(epoch!==generation)throw Error('Uitgelogd.');
 const j=await r.json().catch(()=>({error:'Server niet gevonden.'}));
 if(!r.ok||j.error&&!j.id)throw Error(j.error||'Kan server niet bereiken.');
 return j
}
function button(t,f){const b=document.createElement('button');b.textContent=t;b.onclick=f;return b}
async function refresh(){
 clearTimeout(timer);
 try{
  const list=await request();if(!password)return;
  $('results').hidden=$('work').hidden=false;$('login').hidden=true;msg('');
  const key=JSON.stringify(list);
  if(key!==fingerprint){
   fingerprint=key;$('tasks').replaceChildren();
   for(const j of list){
    const row=document.createElement('div');row.className='row';
    row.append(button(j.state+' · '+j.done+'/'+j.count+' · '+j.q.slice(0,68),()=>{selected=j.id;loaded='';refresh()}));
    if(['bezig','wachtrij'].includes(j.state))row.append(button('Stop',async()=>{try{await request('/'+j.id+'/stop',{});await refresh()}catch(e){msg(e.message)}}));
    $('tasks').append(row)
   }
  }
  const current=list.find(x=>x.id===selected)||list[0];
  if(current&&loaded!==JSON.stringify(current)){
   const j=await request('/'+current.id);
   $('detail').replaceChildren();loaded=JSON.stringify(current);
   const p=document.createElement('p');p.textContent=j.q+' — '+j.state+' '+(j.error||'');$('detail').append(p);
   if(j.steps.length)$('detail').append(button('Alle stappen downloaden',()=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([[j.q,...j.steps].join('\n\n')],{type:'text/plain'}));a.download='Fred-resultaat.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),10000)
   }));
   j.steps.forEach((s,i)=>{
    const d=document.createElement('details'),head=document.createElement('summary'),pre=document.createElement('pre');
    head.textContent='Stap '+(i+1);pre.textContent=s;d.append(head,pre);d.open=i===j.steps.length-1;$('detail').append(d)
   })
  }
 }catch(e){msg(e.message)}
 if(password&&$('login').hidden){clearTimeout(timer);timer=setTimeout(refresh,10000)}
}
$('login').onsubmit=e=>{e.preventDefault();password=$('secret').value;$('secret').value='';refresh()};
$('logout').onclick=()=>{generation++;password='';clearTimeout(timer);location.reload()};
$('long').onchange=()=>$('go').textContent='Start '+($('long').checked?6:3)+' stappen';
$('submitJob').onsubmit=async e=>{
 e.preventDefault();$('go').disabled=true;
 try{const j=await request('',{q:$('task').value,count:$('long').checked?6:3});selected=j.id;$('task').value='';await refresh()}catch(e){msg(e.message)}
 finally{$('go').disabled=false}
};
