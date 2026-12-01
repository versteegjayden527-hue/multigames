(function(root) {
'use strict';

const caches = new WeakMap();
const MARKS = /\p{M}/gu;

function normalize(value) {
  return value.trim().normalize('NFC').toLowerCase()
    .replace(/[’‘]/g, "'").replace(/[‐‑–—]/g, '-').replace(/\s+/gu, ' ');
}

function accentless(value) {
  return value.normalize('NFD').replace(MARKS, '');
}

function add(index, key, answer) {
  if (index.has(key) && index.get(key) !== answer) index.set(key, null);
  else if (!index.has(key)) index.set(key, answer);
}

function getIndex(question) {
  if (caches.has(question)) return caches.get(question);
  const exact = new Map(), aliases = new Map(), plain = new Map();
  for (const answer of Object.keys(question.a)) add(exact, normalize(answer), answer);
  for (const [alias, answer] of Object.entries(question.aliases || {})) {
    if (Object.hasOwn(question.a, answer)) add(aliases, normalize(alias), answer);
  }
  for (const [alias, canonical] of packAliases[question.cat] || []) {
    const answer = exact.get(normalize(canonical));
    if (answer) add(aliases, normalize(alias), answer);
  }
  if (!question.word) {
    for (const [key, answer] of exact) add(plain, accentless(key), answer);
    for (const [key, answer] of aliases) add(plain, accentless(key), answer);
  }
  const index = {exact, aliases, plain};
  caches.set(question, index);
  return index;
}

function readInput(input) {
  return typeof input === 'string' && input.length <= 160 ? normalize(input) : '';
}

function match(question, input) {
  const value = readInput(input);
  if (!value) return null;
  const {exact, aliases, plain} = getIndex(question);
  const unmarked = accentless(value);
  let answer;
  if (exact.has(value)) answer = exact.get(value);
  else if (aliases.has(value)) answer = aliases.get(value);
  else if (value === unmarked) answer = plain.get(value);
  return answer ? {answer, score: question.a[answer], label: question.labels?.[answer] || answer} : null;
}

// Suggestions never score. Allow a single substitution, omission, insertion or transposition.
function oneEdit(a, b) {
  if (a.length > b.length) return oneEdit(b, a);
  if (b.length - a.length > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (b.length > a.length) return a.slice(i) === b.slice(i + 1);
  if (i === a.length) return false;
  return a.slice(i + 1) === b.slice(i + 1) ||
    (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

match.suggest = function(question, input) {
  const value = readInput(input);
  if (value.length < 5 || !/\p{L}/u.test(value)) return null;
  const {exact, aliases} = getIndex(question);
  let suggestion = null;
  for (const index of [exact, aliases]) {
    for (const [key, answer] of index) {
      if (!answer || !oneEdit(value, key)) continue;
      if (suggestion && suggestion !== answer) return null;
      suggestion = answer;
    }
  }
  return suggestion ? {answer: suggestion, label: question.labels?.[suggestion] || suggestion} : null;
};

match.pickRounds = function(pool, random = Math.random) {
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  }
  const shuffled = shuffle([...pool]);
  const themes = new Set(), selected = new Set();
  for (const question of shuffled) {
    if (question.theme && !themes.has(question.theme) && selected.size < 7) {
      themes.add(question.theme);
      selected.add(question);
    }
  }
  for (const question of shuffled) {
    if (selected.size === 7) break;
    selected.add(question);
  }
  return shuffle([...selected]);
};

const packAliases = {
  'Brawl Stars': [
    ["edelstenen grijpen", "gem grab"],
    ["knokbal", "brawl ball"],
    ["overval", "heist"],
    ["hete zone", "hot zone"],
    ["uitschakeling", "knockout"],
    ["premiejacht", "bounty"],
    ["solo confrontatie", "solo showdown"],
    ["duo confrontatie", "duo showdown"],
    ["8 bit", "8-bit"],
    ["8bit", "8-bit"],
    ["mr p", "mr. p"],
    ["r t", "r-t"],
    ["rt", "r-t"],
    ["larry and lawrie", "larry & lawrie"]
  ],
  'Clash Royale': [
    ["reus", "giant"],
    ["koninklijke reus", "royal giant"],
    ["meg ridder", "mega knight"],
    ["mega ridder", "mega knight"],
    ["ridder", "knight"],
    ["boogschutters", "archers"],
    ["boogschutterskoningin", "archer queen"],
    ["boogschutterkoningin", "archer queen"],
    ["pijlen", "arrows"],
    ["vuurbal", "fireball"],
    ["raket", "rocket"],
    ["gif", "poison"],
    ["boomstam", "the log"],
    ["tornado", "tornado"],
    ["spiegel", "mirror"],
    ["woede", "rage"],
    ["bevriezing", "freeze"],
    ["skeletten", "skeletons"],
    ["skelettenleger", "skeleton army"],
    ["skeletleger", "skeleton army"],
    ["skeletkoning", "skeleton king"],
    ["vleermuizen", "bats"],
    ["barbaren", "barbarians"],
    ["elitebarbaren", "elite barbarians"],
    ["barbarenloop", "barbarian barrel"],
    ["barbaren ton", "barbarian barrel"],
    ["babydraak", "baby dragon"],
    ["baby draak", "baby dragon"],
    ["elektrodraak", "electro dragon"],
    ["skeletdraken", "skeleton dragons"],
    ["ballon", "balloon"],
    ["bandiet", "bandit"],
    ["visser", "fisherman"],
    ["jager", "hunter"],
    ["heks", "witch"],
    ["nachtheks", "night witch"],
    ["moederheks", "mother witch"],
    ["tovenaar", "wizard"],
    ["ijstovenaar", "ice wizard"],
    ["elektrotovenaar", "electro wizard"],
    ["prins", "prince"],
    ["donkere prins", "dark prince"],
    ["prinses", "princess"],
    ["musketier", "musketeer"],
    ["drie musketiers", "three musketeers"],
    ["varkensruiter", "hog rider"],
    ["varkensrijder", "hog rider"],
    ["ramruiter", "ram rider"],
    ["kanon", "cannon"],
    ["mortier", "mortar"],
    ["kruisboog", "x-bow"],
    ["bomtoren", "bomb tower"],
    ["grafsteen", "tombstone"],
    ["oven", "furnace"],
    ["gouden ridder", "golden knight"],
    ["monnik", "monk"],
    ["kleine prins", "little prince"],
    ["machtige mijnwerker", "mighty miner"],
    ["vuurgeest", "fire spirit"],
    ["ijsgeest", "ice spirit"],
    ["elektrogeest", "electro spirit"],
    ["genezingsgeest", "heal spirit"],
    ["reuzen sneeuwbal", "giant snowball"],
    ["sneeuwbal", "giant snowball"],
    ["ijsgolem", "ice golem"],
    ["elixirgolem", "elixir golem"],
    ["lavahond", "lava hound"],
    ["koninklijke geest", "royal ghost"],
    ["koninklijke rekruten", "royal recruits"],
    ["bewakers", "guards"],
    ["beul", "executioner"],
    ["muurbrekers", "wall breakers"],
    ["bomgooier", "bomber"],
    ["genezende krijger", "battle healer"],
    ["strijdgenezer", "battle healer"],
    ["gevechtsram", "battle ram"],
    ["goblinkooi", "goblin cage"],
    ["goblinhut", "goblin hut"],
    ["goblinreus", "goblin giant"],
    ["speer goblins", "spear goblins"],
    ["xbow", "x-bow"],
    ["x bow", "x-bow"],
    ["log", "the log"]
  ]
};

if (typeof module === 'object' && module.exports) module.exports = match;
else root.krillionMatch = match;
})(typeof globalThis === 'object' ? globalThis : this);
