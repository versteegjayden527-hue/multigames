'use strict';
const $=id=>document.getElementById(id);
const icons={
 panel:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M9 3v18',
 plus:'M12 5v14M5 12h14',cross:'M6 6l12 12M6 18L18 6',search:'M20 20l-5-5M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0',
 play:'M8 5l12 7-12 7z',settings:'M10 3L9 5 6 6 4 6 2 10 4 12 2 15 5 19 8 18 10 21 14 21 16 18 19 19 22 15 20 12 22 9 19 5 16 6 14 3Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
 down:'M6 9l6 6 6-6',clip:'M20 11l-9 9a5.5 5.5 0 0 1-7.8-7.8l10-10a4 4 0 0 1 5.7 5.7L9 17.8a2.1 2.1 0 0 1-3-3L15 6',
 globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q8 9 0 18-8-9 0-18',
 layers:'M12 2l10 5-10 5L2 7zM2 12l10 5 10-5M2 17l10 5 10-5',
 up:'M12 20V4m-7 7 7-7 7 7',code:'M7 6l-5 6 5 6m10 0 5-6-5-6m-3-3-4 18',
 chat:'M21 14a4 4 0 0 1-4 4H9l-6 3V7a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4z',
 clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
 shuffle:'M3 6h2q3 0 7 6t7 6h2m-3-3 3 3-3 3M3 18h2q2 0 4-3m6-6q2-3 4-3h2m-3-3 3 3-3 3',
 back:'M20 12H4m7-7-7 7 7 7',diag:'M5 19L19 5M6 5h13v13',
 save:'M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4',pause:'M8 5v14M16 5v14',copy:'M8 8h12v13H8zM15 5V3H4v13h1',
 remove:'M3 6h18M8 6V3h8v3M5 6l1 15h12l1-15M10 10v7m4-7v7'
};
function icon(k){
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
 for(const [a,b] of Object.entries({viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.8','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true'}))svg.setAttribute(a,b);
 const p=document.createElementNS(svg.namespaceURI,'path');p.setAttribute('d',icons[k]);svg.append(p);return svg
}
Object.assign(icons,{
 pad:'M7 6h10c2 0 3 2 4 6l1 5c.4 3-2 4-4 2l-3-3H9l-3 3c-2 2-4.4 1-4-2l1-5c1-4 2-6 4-6ZM6 11h4m-2-2v4m7-1h.25M18 10h.2',
 magic:'M10 4l1.5 5.2a3 3 0 0 0 2.2 2.2L19 13l-5.3 1.6a3 3 0 0 0-2.2 2.2L10 22l-1.6-5.2a3 3 0 0 0-2.2-2.2L1 13l5.2-1.6a3 3 0 0 0 2.2-2.2zM19 2v6m-3-3h6',
 help:'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9 9a3 3 0 1 1 5 2.2c-1 .9-2 1.1-2 2.3M12 17h.01',
 restart:'M3.5 10a8.6 8.6 0 1 1 .8 6M3 4v6h6',expand:'M9 4H4v5m11-5h5v5M4 15v5h5m6 0h5v-5',
 tune:'M3 6h5m4 0h9M3 12h10m4 0h4M3 18h3m4 0h11M12 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m5 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0m-7 6a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
 send:'M21.5 2.5L2 10.2l8.4 3.4 3.4 8.4zM10.4 13.6 21 3',
 undo:'M9 5l-6 6 6 6m-6-6h11a6 6 0 0 1 6 6v2',new:'M12 5H6a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-6M17 3l4 4-10 10-5 1 1-5zM15 5l4 4',
 jump:'M5 11l7-7 7 7M5 19l7-7 7 7',bolt:'M14 2L4 14h7l-1 8 10-12h-7z',
 planet:'M20 12a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 5c3-1 5-1 6 .3 1 2-3 6-9 9s-10 4-11 2.5c-.7-1.2.3-3 2-5'
});
document.querySelectorAll('[data-icon]').forEach(x=>x.prepend(icon(x.dataset.icon)));
const fromMenu=new URLSearchParams(location.search).has('menu');
if(fromMenu){$('brand').href='../index.html';$('brand').title='Alle spellen'}
function el(tag,txt='',cls=''){let e=document.createElement(tag);e.className=cls;e.textContent=txt;return e}
function btn(txt,f,ic,cls=''){let b=el('button',txt,cls);b.type='button';b.onclick=f;if(ic)b.prepend(icon(ic));return b}
function get(key){try{return JSON.parse(localStorage.getItem('fred.ai.2.'+key))}catch{return null}}
function save(key,v){try{localStorage.setItem('fred.ai.2.'+key,JSON.stringify(v))}catch{}}
let toastId;
function toast(t){$('toast').hidden=false;$('toast').textContent=t;clearTimeout(toastId);toastId=setTimeout(()=>$('toast').hidden=true,2400)}
const config={...defaults,...sanitize(get('game'))},undoStack=[],sliders={};
const game=startGame($('world'),config,ART);
function active(button,b){$(button).setAttribute('aria-pressed',String(b))}
function gameFocus(){if(!$('view').hidden) $('world').focus({preventScroll:true})}
function valueString(v){return typeof v==='boolean'?(v?'aan':'uit'):String(v)}
function sync(){
 for(const [k,{input,out}] of Object.entries(sliders)){
  input.value=config[k];out.value=config[k];input.style.setProperty('--pos',(input.value-input.min)/(input.max-input.min)*100+'%')
 }
 $('undo').disabled=!undoStack.length;
 save('game',config);
 if(!$('source').hidden)$('program').textContent=gameSource()
}
function restore(v){const old={...config};Object.assign(config,sanitize(v));game.update(old);sync()}
function remember(v){undoStack.push({...v});if(undoStack.length>60)undoStack.shift()}
function apply(p){
 const patch=sanitize(p),changed=Object.keys(patch).filter(k=>config[k]!==patch[k]);
 if(!changed.length)return 'Deze instellingen staan al zo. Je kunt de schuifjes onder het spel gebruiken om ze te wijzigen.';
 let result=changed.map(k=>fields[k][0]+' '+valueString(config[k])+' → '+valueString(patch[k])).join('\n');
 remember(config);restore(patch);return 'Aangepast! Probeer het meteen uit.\n'+result
}
for(const k of ['speed','jump','gravity']){
 let [label,,min,max]=fields[k],l=el('label'),row=el('div',label,'row'),out=el('output'),input=el('input');
 input.type='range';input.min=min;input.max=max;input.step=1;input.setAttribute('aria-label',label);
 let before;
 input.oninput=()=>{before??={...config};restore({[k]:Number(input.value)})};
 input.onchange=()=>{if(before){remember(before);before=null;sync()}};
 row.append(out);l.append(row,input);$('parameters').append(l);sliders[k]={input,out}
}
sync();
function gameSource(){
 return '// Pixel Rush · Pas de instellingen hieronder aan.\nconst config = '+JSON.stringify(config,null,2)+';\n\n'+startGame.toString()+'\n\nconst game = startGame(document.getElementById("world"),config,ART);'
}
function download(file,t,type='text/plain'){
 const u=URL.createObjectURL(new Blob([t],{type:type+';charset=utf-8'})),a=el('a');a.href=u;a.download=file;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),30000)
}
function exportHTML(){
 return '<!doctype html><html lang="nl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pixel Rush</title><style>body{background:#0b0f19;color:white;text-align:center;margin:0;font:16px system-ui}main{max-width:min(100%,160vh);margin:auto}canvas{width:100%;image-rendering:pixelated;display:block}.touch{display:flex;gap:8px;padding:8px;touch-action:none}.spacer{flex:1}button{border:none;background:#ffcd49;color:#231834;border-radius:12px;padding:12px;min-width:48px;font:bold 16px system-ui;touch-action:none;user-select:none;-webkit-user-select:none}@media(max-height:500px){.touch{position:fixed;inset:auto 0 0}p{display:none}}</style><main><canvas tabindex="0" id="world"></canvas>' + document.querySelector('.touch').outerHTML+'<p>Loop met A en D · Spring met spatie · Dash met Shift</p><button id="restart">Opnieuw</button></main><script>const ART='+JSON.stringify(ART)+';\n'+gameSource()+'\ndocument.getElementById("restart").onclick=function(){game.reset(); document.getElementById("world").focus()};<\/script></html>'
}
$('download').onclick=()=>{download('Pixel-Rush.html',exportHTML(),'text/html');gameFocus()};
async function copyCode(t){
 try{await navigator.clipboard.writeText(t);toast('Code gekopieerd')}catch{download('Pixel-Rush.txt',t);toast('Code als tekstbestand bewaard')}
}
$('copy').onclick=()=>copyCode($('program').textContent);
let previouslyPaused=false;
function tab(code){
 if(code===$('view').hidden)return;
 if(code){previouslyPaused=game.paused;$('source').style.setProperty('--before',$('view').offsetHeight+'px');$('program').textContent=gameSource()}
 $('source').hidden=!code;$('view').hidden=code;active('play',!code);active('code',code);game.pause(code||previouslyPaused);
 for(const id of ['expand','pause','restart'])$(id).hidden=code;
 if(!code)gameFocus()
}
$('code').onclick=()=>tab(true);$('play').onclick=()=>tab(false);
$('pause').onclick=()=>{game.pause(!game.paused);gameFocus()};
$('world').addEventListener('playstate',()=>{
 const b=$('pause');b.title=game.paused?'Verder spelen':'Pauzeren';b.setAttribute('aria-label',b.title);b.replaceChildren(icon(game.paused?'play':'pause'))
});
$('restart').onclick=()=>{game.reset();game.pause(false);gameFocus();toast('Terug naar level 1')};
$('expand').onclick=async()=>{
 const stage=$('stage');
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(stage.classList.contains('enlarged'))stage.classList.remove('enlarged');
 else try{await stage.requestFullscreen()}catch{stage.classList.add('enlarged')}
 gameFocus()
};
document.addEventListener('keydown',e=>{if(e.key==='Escape')$('stage').classList.remove('enlarged')});
function modal(title,...items){
 $('modalHeader').textContent=title;
 $('details').replaceChildren(...items.map(x=>typeof x==='string'?el('p',x):x));
 if(!$('dialog').open)$('dialog').showModal()
}
$('close').onclick=()=>$('dialog').close();
$('help').onclick=()=>modal('Zo werkt AI Studio',
 'Loop met A en D of de pijltjestoetsen. Spring met spatie en dash met Shift. Op je telefoon gebruik je de knoppen. Haal de vlag in drie levels. Je hoeft niet alle munten te pakken.',
 'Spelhulp herkent spelopdrachten in je browser. Probeer “Geef me 5 levens”, “Schild aan”, “Maak het moeilijker” of “Zet de zwaartekracht op 650”. Herstel zet alles terug.',
 'Met AI-chat kun je via Puter code maken, een codebestand bijvoegen en webonderzoek doen. Vraag om een volledige HTML-game in één codeblok en kies Spel testen. Controleer gegenereerde code voordat je die gebruikt. Je spelinstellingen blijven in deze browser. De chat verdwijnt als je de pagina sluit.',
 'Spel downloaden bewaart Pixel Rush met de huidige instellingen als één HTML-bestand. Je kunt dit bestand ook op GitHub Pages zetten.',
 btn('Verder spelen',()=>{$('dialog').close();gameFocus()},'pad','gold'));
let mode='local',web=false,busy=false,conversation=[],cloudReady=false;
function goEnd(){$('messages').scrollTop=$('messages').scrollHeight}
function post(t,who='reply'){
 $('intro').hidden=true;
 const bubble=el('div',t,'bubble '+who);
 $('history').append(bubble);goEnd();return bubble
}
function undo(){
 if(!undoStack.length)return 'Er is nog niets om terug te draaien.';
 restore(undoStack.pop());return 'De vorige instellingen zijn teruggezet.'
}
$('undo').onclick=()=>{post(undo());gameFocus()};
$('defaults').onclick=()=>{if(Object.keys(config).some(k=>config[k]!==defaults[k])){apply(defaults);toast('Standaardinstellingen hersteld')}else toast('Alles staat al op standaard');gameFocus()};
function localTurn(q){
 const a=understand(q,config);
 if(a.reset)game.reset();
 const block=post(a.undo?undo():a.reply||apply(a.patch));
 if(a.cloud)block.append(el('br'),btn('Naar AI-chat',()=>{$('prompt').value=q;chooseCloud()},'magic'));
 if(a.patch?.jumps>1)block.append(el('div','Spring nog eens in de lucht.'));
 gameFocus();goEnd()
}
function displayMode(m){
 mode=m;
 for(const id of ['local','cloud','job'])active(id,id===mode);
 $('undo').hidden=m!=='local';$('web').hidden=$('attach').hidden=m!=='cloud';
 $('prompt').maxLength=m==='cloud'?85000:12000;
 $('notice').textContent=m==='cloud'?'Via Puter · Gebruikslimieten kunnen gelden.':m==='job'?'Via je eigen server · API-kosten per opdracht.':'Spelhulp werkt direct in je browser.';
 $('prompt').placeholder=m==='local'?'Vraag Fred om iets te veranderen…':m==='cloud'?'Vraag om code, een idee of uitleg…':'Wat moet de server onderzoeken?';
 if(!$('history').childElementCount){
  $('intro').hidden=false;
  $('intro').querySelector('p').textContent=m==='local'?'Hoi! Ik ben Fred. 👋\nWat wil je veranderen aan je game? Ik pas het meteen voor je aan.':m==='cloud'?'Waar wil je aan bouwen? Ik kan code schrijven, je spel analyseren en met Webonderzoek naar bronnen zoeken.':'Ik kan aan een opdracht blijven werken zolang je server draait.';
  $('intro').querySelector('p').style.whiteSpace='pre-line';
  let examples=m==='local'?[['jump','Geef me een dubbele sprong'],['bolt','Maak mijn dash 2× zo snel'],['planet','Verlaag de zwaartekracht']]:[['code','Maak een kleine racegame in HTML'],['bolt','Verbeter de dash van Pixel Rush'],['planet','Hoe werkt zwaartekracht in een game?']];
  $('examples').replaceChildren(...examples.map(([ic,t])=>btn(t,()=>{if(m==='local'){post(t,'me');localTurn(t)}else{$('prompt').value=t;$('prompt').focus()}},ic)))
 }
}
$('clear').onclick=()=>{if(!busy){$('history').replaceChildren();conversation=[];$('prompt').value='';displayMode(mode)}};
$('local').onclick=()=>displayMode('local');
$('web').onclick=()=>{web=!web;active('web',web);toast(web?'Webonderzoek aan':'Webonderzoek uit')};
$('prompt').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&!matchMedia('(pointer:coarse)').matches){e.preventDefault();$('form').requestSubmit()}};
displayMode(mode);
function timeout(p,ms,message){let timer;return Promise.race([p,new Promise((_,no)=>timer=setTimeout(()=>no(Error(message)),ms))]).finally(()=>clearTimeout(timer))}
let sdk;
function loadPuter(){
 if(window.puter?.ai)return Promise.resolve();
 if(!sdk)sdk=timeout(new Promise((ok,no)=>{
  const s=document.createElement('script');s.src='https://js.puter.com/v2/';s.async=true;
  s.onload=()=>window.puter?.ai?ok():no(Error('Puter is niet beschikbaar.'));s.onerror=()=>no(Error('Het laden van Puter is geblokkeerd.'));document.head.append(s)
 }),18000,'Het laden duurt te lang.').catch(e=>{sdk=null;throw e});
 return sdk
}
function chooseCloud(){
 if(busy)return;
 if(cloudReady&&window.puter?.auth?.isSignedIn()){displayMode('cloud');return}
 let login=btn('AI-chat verbinden',async()=>{
  login.disabled=true;
  try{
   if(!window.puter?.ai){
    login.textContent='Verbinding maken…';await loadPuter();
    if(!$('dialog').open||!login.isConnected)return;
    if(!window.puter.auth.isSignedIn()){login.textContent='Inloggen bij Puter';login.disabled=false;return}
   }
   if(!window.puter.auth.isSignedIn())await timeout(window.puter.auth.signIn(),120000,'Inloggen duurde te lang.');
   if(!window.puter.auth.isSignedIn())throw Error('Geen verbinding.');
   if(!login.isConnected||!$('dialog').open)return;
   cloudReady=true;displayMode('cloud');$('dialog').close();$('prompt').focus();
  }catch{
   login.disabled=false;login.textContent='Opnieuw proberen';
   status.textContent='Verbinding mislukt. Controleer of je browser Puter en pop-ups toestaat. Spelhulp blijft beschikbaar.'
  }
 },'magic','gold');
 const status=el('p'),privacy=el('a','Over Puter');privacy.href='https://puter.com/privacy';privacy.target='_blank';privacy.rel='noopener noreferrer';
 modal('AI-chat via Puter','Je kunt online vragen stellen, code laten maken en webonderzoek inschakelen. Daarvoor log je in bij Puter. Er kunnen gebruikslimieten of kosten gelden.',
 'Bij verzending gaan je bericht, de recente AI-chat en de spelcode met je instellingen naar Puter en de AI-dienst. Deel geen wachtwoorden of API-sleutels. De chat stopt als je dit tabblad sluit.',privacy,status,login)
}
$('cloud').onclick=chooseCloud;
function richText(block,s){
 for(const part of s.split(/(https?:\/\/[^\s<>()\]"]+)/ig)){
  if(/^https?:\/\//i.test(part)){
   const a=el('a',part);a.href=part;a.target='_blank';a.rel='noopener noreferrer nofollow';block.append(a)
  }else block.append(document.createTextNode(part))
 }
}
function answer(text){
 const block=post(''),fence=String.fromCharCode(96).repeat(3),parts=text.split(fence);
 parts.forEach((s,i)=>{
  if(i%2===0){richText(block,s);return}
  const split=s.indexOf('\n'),lang=split===-1?'':s.slice(0,split).trim().toLowerCase(),body=s.slice(split+1).trimEnd();
  block.append(el('pre',body));
  if(lang==='game'){
   try{
    const patch=sanitize(JSON.parse(body));
    if(Object.keys(patch).length)block.append(btn('Toepassen op spel',()=>{post(apply(patch));gameFocus()},'pad'));
   }catch{}
  }
  block.append(btn('Kopiëren',()=>copyCode(body),'copy'));
  if(lang==='html'&&/<(?:html|!doctype|canvas|body|script)\b/i.test(body)){
   block.append(btn('Spel testen',()=>testGame(body),'pad'))
  }
  let ext=({javascript:'js',js:'js',typescript:'ts',css:'css',html:'html',python:'py',json:'json',game:'json'})[lang];
  if(typeof ext==='string')block.append(btn('Bewaren als .'+ext,()=>download('Fred-code.'+ext,body),'save'))
 });
 goEnd()
}
function setBusy(on,t){
 busy=on;$('loading').hidden=!on;$('activity').textContent=t||'Fred denkt na…';
 for(const id of ['local','cloud','job','web','clear','send'])$(id).disabled=on;
 goEnd()
}
async function cloudTurn(q){
 const system='Je bent Fred AI, een behulpzame gameprogrammeur. Antwoord in de taal van de gebruiker. Geef direct bruikbare, originele code in Markdown-codeblokken met taal. Geef bij een volledige browsergame één compleet zelfstandig HTML-bestand in een html-codeblok. Als de gebruiker de huidige instellingen wil aanpassen, geef dan ook een codeblok met taal game en als inhoud uitsluitend JSON met de te wijzigen velden. Geldige instellingen [naam, standaard, min, max] '+JSON.stringify(fields)+'. Voorbeeld van de inhoud {"jumps":2}. Wijzigingen voert de gebruiker zelf uit. Meld eerlijk of je bronnen hebt kunnen openen en verzin geen links. '+(web?'Zoek op het web en vermeld volledige bronlinks bij je bevindingen.':'Gebruik geen webonderzoek.')+' Huidige spelcode als context:\n'+gameSource();
 const messages=[{role:'system',content:system},...conversation.slice(-8),{role:'user',content:q}];
 const options={model:'openai/gpt-6-luna'};
 if(web)options.tools=[{type:'web_search'}];
 if(!window.puter?.auth.isSignedIn()){cloudReady=false;throw Error('login')}
 const result=await timeout(window.puter.ai.chat(messages,options),300000,'timeout');
 const body=result?.message?.content??result?.text??result;
 let text=Array.isArray(body)?body.map(x=>typeof x==='string'?x:x.text||x.content||'').join('\n'):typeof body==='string'?body:'';
 if(!text.trim())throw Error('empty');
 const refs=(result?.message?.annotations||[]).map(a=>a.url||a.url_citation?.url).filter(u=>/^https?:/.test(u)&&!text.includes(u));
 if(refs.length)text+='\n\nBronnen\n'+[...new Set(refs)].join('\n');
 conversation.push({role:'user',content:q},{role:'assistant',content:text.slice(0,14000)});conversation=conversation.slice(-8);answer(text)
}
$('form').onsubmit=async e=>{
 e.preventDefault();const q=$('prompt').value.trim();if(!q||busy)return;
 
 $('prompt').value='';post(q,'me');
 if(mode==='local'){localTurn(q);return}
 setBusy(true,web?'Fred zoekt online…':'Fred schrijft…');
 try{await cloudTurn(q)}catch(e){
  const txt=String(e?.message||e);
  post(txt==='login'?'Je sessie is verlopen. Klik op AI-chat om opnieuw in te loggen.':txt==='timeout'?'Geen antwoord binnen vijf minuten. Probeer een kortere opdracht.':/credit|quota|limit|fund|balance/i.test(txt)?'Puter meldt een gebruikslimiet. Controleer je tegoed.':'Geen antwoord van Puter. Controleer je verbinding, account en tegoed. Je vraag staat weer klaar.');
  if(!$('prompt').value)$('prompt').value=q
 }finally{setBusy(false)}
};
if(fromMenu&&/^https?:$/.test(location.protocol)){
 fetch('../api/fred-ai/status',{cache:'no-store',redirect:'error'}).then(r=>r.ok?r.json():null).then(info=>{
  if(info?.enabled===true){
   $('job').hidden=false;$('job').title='Achtergrondtaken op je eigen server';
   $('job').onclick=()=>window.open('./taken.html','_blank','noopener,noreferrer')
  }
 }).catch(()=>{})
}
$('attach').onclick=()=>$('codeFile').click();
$('codeFile').onchange=async e=>{
 const file=e.target.files[0];e.target.value='';if(!file)return;
 if(file.size>70000||!/\.(txt|md|js|mjs|css|html|ts|json|py|lua|cs|gd)$/i.test(file.name))return toast('Kies een codebestand van maximaal 70 kB.');
 try{
  const body=await file.text();
  if(mode!=='cloud'||busy)return;
  if(/-----BEGIN [^\n]*PRIVATE KEY|\bsk-[a-zA-Z0-9_-]{20,}|\bgh[pousr]_[A-Za-z0-9]{20,}/.test(body))return toast('Verwijder eerst geheime sleutels uit het bestand.');
  const q=$('prompt'),v=q.value+'\n\nBestand '+file.name+'\n'+body+'\n';
  if(v.length>q.maxLength)return toast('Dit bericht is te lang.');
  q.value=v;q.focus();q.setSelectionRange(0,0);q.scrollTop=0;toast('Toegevoegd. Controleer op privégegevens.')
 }catch{toast('Bestand kon niet worden gelezen.')}
};
let pausedBeforeTest;
function testGame(source){
 const run=btn('Test starten',()=>{
  $('dialog').close();
  const frame=document.createElement('iframe');
  frame.title='Voorbeeld van gegenereerde code';frame.sandbox='allow-scripts';frame.referrerPolicy='no-referrer';
  const policy="default-src 'none'; script-src 'unsafe-inline' blob:; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'";
  frame.srcdoc='<!doctype html><meta http-equiv="Content-Security-Policy" content="'+policy+'">'+source.replace(/<!doctype[^>]*>/i,'');
  pausedBeforeTest=game.paused;game.pause(true);$('preview').replaceChildren(frame);$('testGame').showModal();frame.focus()
 },'play','gold');
 modal('Code uitproberen','Je gaat AI-code uitvoeren in een apart testvenster. Controleer de code eerst en vul geen persoonlijke gegevens in. Games met externe bibliotheken of afbeeldingen kunnen in dit venster onvolledig zijn.',run)
}
$('testGame').onclose=()=>{$('preview').replaceChildren();game.pause(pausedBeforeTest)};
$('exitTest').onclick=()=>$('testGame').close();
