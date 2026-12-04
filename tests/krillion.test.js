const assert = require('node:assert/strict');
const test = require('node:test');
const match = require('../krillion-autocorrect');
const select = require('../krillion-select');
const packs = require('../krillion-load.cjs');
const report = require('../CLASSIC-MODE-UPDATE-REPORT.json');
const norm=s=>s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
const score=(q,a)=>match(q.a,a,q.cat,q.exactOnly,q.answerAliases);
test('all active questions have exactly one top answer, supported score values and a unique question text',()=>{
 for(const [mode,rows] of Object.entries(packs)){
  assert.equal(new Set(rows.map(q=>q.q)).size,rows.length);
  for(const q of rows){assert.equal(q.cat,mode);assert.equal(Object.values(q.a).filter(s=>s===100).length,1,q.q);assert.ok(Object.values(q.a).every(s=>[10,30,60,85,100].includes(s)),q.q);}
 }
 assert.ok(packs['Brawl Stars'].length>=67);assert.ok(packs['Clash Royale'].length>=67);
});
test('new questions have at least 500 normalized answers; letter constraints are exact; gold answers playable',()=>{
 const added=packs.Classic.slice(report.base_questions,report.base_questions+report.new_questions);assert.equal(added.length,report.new_questions);
 for(const q of added){const keys=Object.keys(q.a);assert.ok(keys.length>=500,q.q);assert.equal(new Set(keys.map(norm)).size,keys.length,q.q);const l=q.q.match(/begins with ([A-Z])\.$/)?.[1];if(l){assert.ok(keys.every(k=>norm(k).startsWith(l.toLowerCase())),q.q);assert.equal(score(q,'zzzzzzqqqq'),null);}
 const gold=keys.find(k=>q.a[k]===100);assert.equal(score(q,gold)?.score,100,q.q);
 for(const key of [keys[0],keys[Math.floor(keys.length/2)],keys.at(-1)])assert.equal(score(q,key)?.score,q.a[key],q.q);
 }
});
test('existing known names, Dutch aliases and game pack answers',()=>{
 const b=packs['Brawl Stars'].find(q=>Object.hasOwn(q.a,'bolt'));assert.ok(b);assert.equal(score(b,'Bolt')?.answer,'bolt');
 const bird=packs.Classic.find(q=>q.q==='Name a bird.');assert.equal(norm(score(bird,'aalscholver').answer),norm('Great Cormorant'));
 const birdAlias=Object.entries(bird.answerAliases)[0];assert.equal(score(bird,birdAlias[0])?.answer,birdAlias[1]);
 for(const mode of ['Brawl Stars','Clash Royale'])for(const q of packs[mode]){const k=Object.keys(q.a).find(k=>q.a[k]===100);assert.equal(score(q,k)?.score,100,q.q);}
});
test('round selection gives seven distinct questions',()=>{for(const rows of Object.values(packs))for(let i=0;i<50;i++){const out=select(rows,Math.random,7);assert.equal(out.length,7);assert.equal(new Set(out.map(q=>q.q)).size,7);}});
test('the published top answer can actually be entered in every mode',()=>{
 for(const rows of Object.values(packs))for(const q of rows){
   const gold=Object.keys(q.a).find(key=>q.a[key]===100);
   assert.equal(score(q,gold)?.score,100,q.q);
 }
});
test('new translated prompts and wider Supercell rounds are playable',()=>{
 const newClassic=packs.Classic.slice(report.base_questions+report.new_questions);
 assert.ok(newClassic.length>=50);
 assert.ok(newClassic.every(q=>q.nl&&Object.keys(q.a).length>=15));
 const bike=newClassic.find(q=>q.q==='Name something you find in a bike shop.');
 assert.ok(score(bike,'fiets')?.score>0);
 for(const mode of ['Brawl Stars','Clash Royale']){
    const rows=packs[mode];
    assert.ok(rows.filter(q=>q.nl).length>=12);
    for(let i=0;i<20;i++) assert.ok(select(rows,Math.random,7).every(q=>Object.keys(q.a).length>=12));
 }
});
test('the split bank includes the expanded titles, new prompts and Dutch matches',()=>{
 const raw = require('../krillion-packs.json');
 const classic = require('../krillion-classic-deep.json');
 assert.equal(packs.Classic.length,raw.Classic.length+classic.length);
 const film=packs.Classic.find(q=>q.q==='Name a movie.');
 assert.ok(Object.keys(film.a).length>=33000);
 const camping=packs.Classic.find(q=>q.q==='Name something you find at a campsite.');
 assert.equal(score(camping,'scheerlijnspanner')?.score,100);
 const butterfly=packs.Classic.find(q=>q.q==='Name a type of butterfly.');
 assert.equal(score(butterfly,'mourning cloak')?.score,100);
});
