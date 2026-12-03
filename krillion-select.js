/* Shared round selection: avoid letting spelling and counting challenges dominate Classic. */
(function(root){
function shuffle(items,random){const a=items.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function topic(q){if(q.classicTopic)return q.classicTopic;const t=q.q.toLowerCase();if(/football|sport|basketball|tennis|soccer/.test(t))return 'sport';if(/video game|minecraft|roblox|pokémon|board game|console/.test(t))return 'games';if(/movie|film|disney|pixar/.test(t))return 'films';if(/tv |series|television|cartoon/.test(t))return 'series';if(/song|artist|band|musician/.test(t))return 'music';if(/actor|actress|celebrity/.test(t))return 'people';if(/first name|surname|boy.s name|girl.s name/.test(t))return 'names';if(/english word|dutch word|english noun|english verb|english adjective/.test(t))return 'words';if(/city|country|countries|town|village|capital|province|continent/.test(t))return 'places';if(/number|multiple|digit/.test(t))return 'numbers';if(/animal|bird|fish|mammal|insect|tree|flower|plant/.test(t))return 'nature';if(/food|drink|fruit|vegetable|pizza|snack|ingredient|flavour|flavor|ice cream/.test(t))return 'food';return 'daily';}
function restricted(q){return q.exactOnly==='strict'||q.exactOnly==='number'||q.exactOnly===true||/\b(beginning with|ending in|starts? with|begins? with|ends? in|contains? the letter|containing the letter|with the letter|with \d+ letters|consists of|one word|whole number|multiple of|digit number)\b/i.test(q.q);}
function select(pool,random=Math.random,count=7){const a=shuffle(pool,random);if(!a.length)return [];if(a[0].cat==='18+'){
 const out=[],groups=new Set();
 function take(pred,n){let added=0;for(const q of a){if(out.length>=count||added>=n)break;if(out.includes(q)||!pred(q))continue;const group=q.adultGroup||q.q;if(groups.has(group))continue;out.push(q);groups.add(group);added++;}}
 // Keep this pack distinctive: three toilet/food jokes, three adult topics, one meme or other joke.
 take(q=>q.adultTheme==='grossFood'&&q.adultTopic==='humor',2);
 const moreGrossHumor=random()<.9;
 take(q=>q.adultTheme==='grossFood'&&(!moreGrossHumor||q.adultTopic==='humor'),1);
 take(q=>q.adultTheme==='adultHealth'&&q.adultTopic==='humor',2);
 take(q=>q.adultTheme==='adultHealth',1);
 take(q=>q.adultTheme==='adultHealth',Math.max(0,Math.min(6,count)-out.length));
 if(random()<.5)take(q=>q.adultTheme==='meme',1);
 else take(q=>q.adultTheme!=='adultHealth'&&q.adultTheme!=='grossFood',1);
 take(q=>q.adultTopic==='humor',count);take(()=>true,count);
 if(out.length<count){for(const q of a)if(!out.includes(q)&&out.length<count)out.push(q);}
 return shuffle(out,random);
}if(a[0].cat!=='Classic'){const wide=a.filter(q=>Object.keys(q.a).length>=12);return (wide.length>=count?wide:a).slice(0,count);}const out=[],used=new Set(),topics=new Set();let lexical=0,numbers=0,restrictedCount=0;function add(q,uniqueTopic=false,relax=false){const t=topic(q),lex=['words','names','places'].includes(t),num=t==='numbers',res=restricted(q);if(used.has(q.q)||out.length>=count||(!relax&&((lex&&lexical>=2)||(num&&numbers>=1)||(res&&restrictedCount>=Math.max(1,count-4))))||(uniqueTopic&&topics.has(t)))return false;used.add(q.q);topics.add(t);out.push(q);if(lex)lexical++;if(num)numbers++;if(res)restrictedCount++;return true;}
for(const q of a)if(!restricted(q)&&!['words','names','places','numbers'].includes(topic(q))){add(q,true);if(out.length>=Math.min(count,5))break;}
for(const q of a)add(q,true);for(const q of a)add(q);for(const q of a)add(q,false,true);return shuffle(out,random);}
if(typeof module==='object'&&module.exports)module.exports=select;else root.krillionSelectRounds=select;
})(typeof globalThis!=='undefined'?globalThis:this);
