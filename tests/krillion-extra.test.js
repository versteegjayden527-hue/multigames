'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const packs=require('../krillion-load.cjs');
const store=require('../krillion-extra.cjs');
const core=require('../krillion-extra.js');
const manifest=require('../krillion-answer-shards/manifest.json');
const report=require('../KRILLION-ANTWOORDEN-RAPPORT.json');

test('supplement IDs, ordering, deduplication and scoring match the shipped quiz',()=>{
 let total=0,expanded=0;
 const ids=new Set();
 for(const rows of Object.values(packs))for(const q of rows){
  if(q.extra===undefined)continue;
  assert.ok(Number.isInteger(q.extra));assert.ok(!ids.has(q.extra));ids.add(q.extra);
  assert.ok(Object.hasOwn(manifest,q.extra));
  const supplements=store.read(q.extra);
  assert.equal(q.extraCount,supplements.length);
  const old=new Set(Object.keys(q.a).concat(Object.keys(q.answerAliases||{})).map(core.norm));
  const first=q.q.match(/(?:begins|beginning) with ([A-Z])\.$/)?.[1].toLowerCase();
  const last=q.q.match(/(?:ends|ending) in ([A-Z])\.$/)?.[1].toLowerCase();
  const count=q.q.match(/with (?:exactly )?(\d{1,2}) letters\.$/)?.[1];
  const letter=q.q.match(/(?:with|containing) the letter ([A-Z])(?: in its (?:English )?name)?\.$/)?.[1].toLowerCase();
  let prev='';
  for(const name of supplements){
   const key=core.norm(name);
   if(!(key>prev&&!old.has(key))) assert.fail('Conflicting or unsorted label in '+q.q+': '+name);
   if(first&&!key.startsWith(first)||last&&!key.endsWith(last)||count&&key.length!==Number(count)||letter&&!key.includes(letter))
    assert.fail('Supplement does not meet the question restriction: '+q.q+' / '+name);
   prev=key;
  }
  for(const name of [supplements[0],supplements[supplements.length>>1],supplements.at(-1)])
   assert.equal(store.find(q,name)?.score,30,q.q);
  const gold=Object.keys(q.a).find(key=>q.a[key]===100);
  assert.equal(store.find(q,gold),null,q.q);
  assert.equal(store.find(q,'ZZZZZ-1259827643287987312345678987654'),null);
  total+=supplements.length;expanded++;
 }
 assert.equal(total,report.on_demand_count);
 assert.equal(expanded,Object.keys(manifest).length);
 assert.ok(total>1_000_000);
 assert.ok(expanded>100);
 assert.equal(store.read(9999),null);
});

test('supplement loader skips unneeded fetches, coalesces requests and retries failures',async()=>{
 let calls=0;
 let shouldFail=false;
 const load=core.browserLoader(async()=>{
  calls++;
  if(shouldFail)throw Error('offline');
  return {ok:true,json:async()=>['new answer']};
 });
 assert.deepEqual(await load({}),[]);
 assert.equal(calls,0);
 assert.equal(load({extra:7}),load({extra:7}));
 assert.deepEqual(await load({extra:7}),['new answer']);assert.equal(calls,1);
 shouldFail=true;await assert.rejects(load({extra:8}),/offline/);
 shouldFail=false;assert.deepEqual(await load({extra:8}),['new answer']);assert.equal(calls,3);
});

test('Natural Earth, Open Library and Brawlify imports remain playable',()=>{
 const river=packs.Classic.find(q=>q.q==='Name a river.');
 const book=packs.Classic.find(q=>q.q==='Name a book.');
 const showdown=packs['Brawl Stars'].find(q=>q.q==='Name a Showdown map, past or present.');
 assert.ok(Object.keys(river.a).length>600);
 assert.ok(Object.keys(showdown.a).length>70);
 assert.ok(store.read(book.extra).length>100);
});

test('existing Krillion questions accept the new geographic answers and bilingual food answers',()=>{
 const indexed=new Map(Object.values(packs).flat().map(q=>[q.q,q]));
 assert.equal(indexed.size,759+report.game_mode_update['Brawl Stars'].new_questions+report.game_mode_update['Clash Royale'].new_questions);
 assert.equal(packs.Classic.length,759);
 const update=report.latest_update;
 assert.ok(update.new>10000);
 assert.ok(update.questions_expanded>=50);
 assert.equal(Object.values(update.questions).reduce((n,r)=>n+r.new,0),update.new);
 for(const [title,stats] of Object.entries(update.questions)){
  const q=indexed.get(title);
  assert.equal(Object.keys(q.a).length+(q.extraCount||0),stats.after,title);
  assert.equal(stats.before+stats.new,stats.after,title);
  assert.equal(Object.values(q.a).filter(score=>score===100).length,1,title);
 }
 const waterfall=indexed.get('Name a waterfall.');
 assert.ok(waterfall.extraCount>200);
 const taco=indexed.get('Name something you can put in a taco.');
 assert.equal(taco.answerAliases.limoenroom,'lime crema');
 assert.equal(taco.a['lime crema'],30);
});
