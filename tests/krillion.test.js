const assert = require('node:assert/strict');
const test = require('node:test');
const match = require('../krillion-autocorrect');
const packs = require('../krillion-load.cjs');

const allowedScores = new Set([10, 30, 60, 85, 100]);
const normalize = s => s.trim().normalize('NFC').toLowerCase()
  .replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, '-').replace(/\s+/gu, ' ');

test('all Classic rows have 500+ unique, independently playable answers and one top score', () => {
  const classic = packs.Classic;
  assert.equal(classic.length, 500);
  assert.equal(new Set(classic.map(q => q.q)).size, 500);
  assert.equal(new Set(classic.map(q => q.nl)).size, 500);
  const fingerprints = new Set();
  for (const q of classic) {
    assert.equal(q.cat, 'Classic');
    assert.ok(q.nl && q.source && q.theme, q.q);
    const entries = Object.entries(q.a);
    assert.ok(entries.length >= 500, q.q);
    const normalized = entries.map(([answer]) => normalize(answer));
    assert.equal(new Set(normalized).size, entries.length, q.q);
    const fingerprint = JSON.stringify(normalized.sort());
    assert.ok(!fingerprints.has(fingerprint), q.q);
    fingerprints.add(fingerprint);
    assert.equal(entries.filter(([,score]) => score === 100).length, 1, q.q);
    for (const [answer, score] of entries) {
      assert.ok(allowedScores.has(score), q.q);
      const scored = match(q, answer);
      assert.equal(scored?.answer, answer, q.q);
      assert.equal(scored?.score, score, q.q);
    }
    for (const [alias, answer] of Object.entries(q.aliases || {})) {
      assert.equal(match(q, alias)?.answer, answer, q.q + ' / ' + alias);
      assert.ok(Object.hasOwn(q.a, answer), alias);
    }
    for (const [answer, label] of Object.entries(q.labels || {})) {
      assert.equal(match(q, label)?.answer, answer, q.q + ' / ' + label);
    }
    assert.equal(match(q, 'zzzzzzz qqqq xx'), null, q.q);
  }
});

test('literal normalization, localized alias, typo suggestion, ambiguity and unrelated inputs', () => {
  const q = {cat: 'Classic', a: {'São Paulo': 100, 'The Hague': 10, 'York': 30},
    aliases: {'den haag': 'The Hague'}, labels: {'The Hague': 'Den Haag'}};
  assert.equal(match(q, '  sÃO   paulo ')?.score, 100);
  assert.equal(match(q, 'sao paulo')?.answer, 'São Paulo');
  assert.equal(match(q, 'Den Haag')?.label, 'Den Haag');
  assert.equal(match(q, 'new york'), null);
  assert.equal(match(q, 'sãopaulo'), null);
  assert.equal(match(q, 'the hage'), null);
  assert.equal(match.suggest(q, 'the hage')?.answer, 'The Hague');
  assert.equal(match(q, 'the hgau'), null);
  assert.equal(match(q, 'york!!!'), null);
  assert.equal(match(q, 9), null);
  assert.equal(match(q, 'x'.repeat(161)), null);
  const spell = {cat: 'Classic', word: true, a: {'café': 100, kaart: 10, kaars: 30}};
  assert.equal(match(spell, 'cafe'), null);
  assert.equal(match.suggest(spell, 'kaara'), null);
  assert.equal(match.suggest(spell, 'k a a r t'), null);
  assert.equal(match(spell, 'kara t'), null);
  assert.equal(match.suggest(spell, 'kaatr')?.answer, 'kaart');
});

test('a Classic dive samples every theme and has seven distinct rounds', () => {
  for (let i = 0; i < 50; i++) {
    const chosen = match.pickRounds(packs.Classic);
    assert.equal(chosen.length, 7);
    assert.equal(new Set(chosen).size, 7);
    assert.equal(new Set(chosen.map(q => q.theme)).size, 5);
  }
});

test('both game packs still have 67 rounds with one top score and their exact answers work', () => {
  for (const category of ['Brawl Stars', 'Clash Royale']) {
    assert.equal(packs[category].length, 67);
    for (const q of packs[category]) {
      assert.equal(Object.values(q.a).filter(s => s === 100).length, 1, q.q);
      for (const [answer, score] of Object.entries(q.a)) {
        assert.equal(match(q, answer)?.score, score, q.q + ' / ' + answer);
      }
    }
  }
  const brawl = packs['Brawl Stars'].find(q => q.a.bolt);
  assert.ok(brawl);
  assert.equal(match(brawl, 'Bolt')?.answer, 'bolt');
  const clash = {cat: 'Clash Royale', a: {'mega knight': 100, 'the log': 30}};
  assert.equal(match(clash, 'mega ridder')?.score, 100);
  assert.equal(match(clash, 'boomstam')?.score, 30);
});

test('all spelling, prefix, suffix and letter-count answers satisfy the prompt', () => {
  const validLetters = s => s.toLowerCase().normalize('NFD').replace(/[^\p{L}]/gu, '');
  for (const q of packs.Classic) {
    const labels = Object.keys(q.a).map(validLetters);
    const prefix = q.q.match(/begins with ([A-Z])\.$/)?.[1].toLowerCase();
    const suffix = q.q.match(/ends in ([A-Z])\.$/)?.[1].toLowerCase();
    const count = q.q.match(/(?:with|has) exactly (\d+) letters\.$/)?.[1];
    const contains = q.q.match(/contain(?:s|ing) ([A-Z]+)\.$/)?.[1].toLowerCase();
    let check = null;
    if (prefix) check = label => label.startsWith(prefix);
    if (suffix) check = label => label.endsWith(suffix);
    if (count) check = label => [...label].length === Number(count);
    if (contains) check = label => label.includes(contains);
    if (q.q.includes('two identical consecutive letters')) check = label => /(.)\1/u.test(label);
    if (check) {
      assert.ok(labels.every(check), q.q);
      if (q.source === 'geonames') {
        assert.ok(Object.keys(q.aliases || {}).map(validLetters).every(check), q.q);
      }
    }
  }
});
