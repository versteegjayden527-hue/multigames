'use strict';
const fields={
 speed:['Loopsnelheid',145,70,320],jump:['Sprongkracht',330,170,545],gravity:['Zwaartekracht',820,340,1500],
 dash:['Dashsnelheid',400,0,960],jumps:['Sprongen',1,1,5],lives:['Levens',3,1,6],shield:['Schild',false]
};
const defaults=Object.fromEntries(Object.entries(fields).map(([k,a])=>[k,a[1]]));
function sanitize(changes){
 const patch={};
 for(const [k,[,value,low,high]] of Object.entries(fields)){
  let t=changes?.[k];
  if(typeof value==='boolean'&&typeof t==='boolean')patch[k]=t;
  if(typeof value==='number'&&Number.isFinite(t))patch[k]=Math.max(low,Math.min(high,Math.round(t)))
 }
 return patch
}
// A small nearest-example model for Dutch and English game requests.
// Character n-grams let it recognise typos and Dutch word endings.
function normal(s){return s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/×/g,'x').trim()}
function features(w){
 const f=new Set();for(let i=0;i<w.length-1;i++)f.add(w.slice(i,i+3));return f
}
const samples=Object.entries({
  jumps:'dubbelsprong|dubbele|double|triple|drievoudige|driedubbele|sprongen|jumps|dubbelspringen|drievoudig|dubbeljump|doublejump|luchtjump',
  jump:'spring|springen|springt|springhoogte|sprongkracht|sprong|jumpen|jump|hoger|lager|hoogte|higher|lower|springkracht|jumphoogte',
  gravity:'zwaartekracht|gravity|gravitatie|zweven|maan|vallen|val|valkracht|valt|langzamer vallen|gewichtloos',
  dash:'dash|dashen|dashsnelheid|boost|boosts|dashes|sprintboost|schiet',
  speed:'loopsnelheid|lopen|loop|loopt|rennen|ren|rent|sneller|langzamer|snelheid|trager|speed|faster|slower|run|move|rennen|sprint|sprinten|bewegen',
  lives:'levens|leven|lives|hartjes|hartje|health|pogingen|hearts',
  shield:'schild|bescherming|shield|onsterfelijk|godmode|onkwetsbaar|onsterfelijkheid|onschendbaar|invincible|bescherm',
  easy:'makkelijker|makkelijk|beginner|easy|eenvoudiger|simpeler|oefenmodus',
  hard:'lastiger|moeilijker|moeilijk|hardcore|uitdagender|expert|harderlevel'
}).flatMap(([k,line])=>line.split('|').map(s=>[k,s,features(s)]));
function predict(q){
 let scores={};
 for(const w of q.split(/[^a-z]+/).filter(w=>w.length>=3)){
  const f=features(w);
  for(const [k,s,g] of samples){
   let sim=w===s?1:0;
   if(!sim&&w.length>4&&Math.abs(w.length-s.length)<=3){
    let n=0;for(const item of f)if(g.has(item))n++;
    sim=2*n/(f.size+g.size)
   }
   if(sim>=.56)scores[k]=Math.max(scores[k]||0,sim)
  }
 }
 if(/dubbel|double/.test(q)&&(!/spring|jump|sprong/.test(q)||/dubbel zo/.test(q)))delete scores.jumps;
 if(/\b(\d|twee|drie|vier|vijf)\s*(keer|x)\s*(achter elkaar |in de lucht )?(springen|jumpen|spring|jump)\b/.test(q)||/dubbel(?! zo).*?(?:jump|sprong|spring)|in de lucht (nog (een )?keer )?springen/.test(q))scores.jumps=1;
 const order=['shield','jumps','dash','gravity','lives','jump','speed','easy','hard'];
 return order.sort((a,b)=>(scores[b]||0)-(scores[a]||0)).find(k=>scores[k])
}
function understand(sentence,cfg){
 const text=normal(sentence).replace(/(\d),(\d)/g,'$1.$2');
 if(/\b(undo|ongedaan|terugdraaien|vorige wijziging|draai terug)\b/.test(text))return {undo:true};
 if(/^(reset|herstel|standaard|terug naar normaal|begin opnieuw)\b/.test(text))return {patch:defaults,reset:true};
 if(/hoe (speel|bestuur)|besturing|controls|hoe (kan ik )?(spring|loop|dash)\b|wat (kan|kun) (jij|je)|^help/.test(text))return {reply:'Loop met A en D, spring met spatie en dash met Shift. Op je telefoon staan de knoppen onder het spel. Haal de vlag in alle drie de levels. Ik kan snelheid, sprongkracht, zwaartekracht, dash, levens, een luchtsprong en een schild instellen.'};
 if(/\b(code|javascript|programmeer|onderzoek|google|html|python|css|schrijf|waarom|uitgelegd|wat is|hoe werkt|leg uit|script|website)\b/.test(text))return {reply:'Open Code om de spelcode te bekijken en te kopiëren. Kies AI-chat voor vrije vragen, nieuwe code of onderzoek op internet.',cloud:true};
 const patch={};
 for(const part of text.split(/\s+(?:en|plus|and|maar|daarna)\s+|[,;\n]+/)){
  const q=part.replace(/\b(een|eenmaal)\s+(?=(extra |nieuw )?(hartje|leven)\b)/,'1 ').replace(/\btwee\b/g,'2').replace(/\bdrie\b/g,'3').replace(/\bvier\b/g,'4').replace(/\bvijf\b/g,'5').replace(/\bzes\b/g,'6');
  const k=predict(q);if(!k)continue;
  const off=/\b(uit|weg|geen|verwijder|zonder|stop|disable|off|niet|uitschakelen)\b/.test(q);
  if(k==='shield'){patch.shield=!off;continue}
  if(k==='easy'){Object.assign(patch,{...defaults,jumps:2,gravity:710,lives:5,shield:true});continue}
  if(k==='hard'){Object.assign(patch,{...defaults,speed:165,gravity:955,lives:1});continue}
  let n=q.match(/\d+(?:\.\d+)?/),v=n?Number(n[0]):null;
  if(k==='jumps'){patch.jumps=off?1:/drie|trip|3dubbel/.test(q)?3:v??2;continue}
  if(k==='lives'){patch.lives=/extra|erbij|meer/.test(q)?cfg.lives+(v||1):/minder|eraf/.test(q)?cfg.lives-(v||1):v??6;continue}
  if(off&&k==='dash'){patch.dash=0;continue}
  if(/\b(standaard|normaal|normal|herstel|reset|aan)\b/.test(q)){patch[k]=defaults[k];continue}
  const less=/lager|minder|langzamer|trager|langzaam|verlaag|zwakker|tragere|langzamer|zachter|halve|halv|lichter|zweven|maan|lower|slower|less|reduce/.test(q);
  let base=cfg[k]||defaults[k],factor=/beetje|iets|klein/.test(q)?1.1:/veel|enorm|super|flink/.test(q)?1.55:1.25;
  if(/%|procent|percent/.test(q)&&v!==null)factor=/naar| op /.test(q)?v/100:1+(less?-1:1)*v/100;
  else if(/dubbel|tweemaal|verdubbel|halv|\d\s*(keer|maal|x)\b/.test(q)){
    factor=v??2;if(less)factor=1/Math.max(factor,.01)
  }else if(v!==null){patch[k]=v;continue}
  else if(less)factor=1/factor;
  if(k==='jump'&&/hoog|hoger|lager|higher/.test(q))factor=Math.sqrt(Math.max(factor,.01));
  patch[k]=base*factor
 }
 return Object.keys(patch).length?{patch:sanitize(patch)}:{reply:'Ik kan de beweging, levens en moeilijkheid van Pixel Rush aanpassen. Probeer “Geef me 5 levens en een schild”. Voor een eigen game, programmeervragen of webonderzoek kun je AI-chat gebruiken.',cloud:true}
}
