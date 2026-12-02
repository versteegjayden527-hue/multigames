(function(root){
  const additions = new WeakMap();
  const recent = new Map();
  const aliases = new WeakMap();
  const normalize = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
  function attach(packs, parts) {
    for (const question of packs.Classic) {
      if (question.answerAliases) aliases.set(question.a, new Map(Object.entries(question.answerAliases)));
    }
    for (const part of parts) {
      for (const [id, words] of Object.entries(part)) {
        const bank = packs.Classic[id].a;
        if (!additions.has(bank)) additions.set(bank, []);
        additions.get(bank).push(words);
      }
    }
    return packs;
  }
  function lookup(bank, normalized) {
    const canonical = aliases.get(bank)?.get(normalized);
    if (canonical && Object.hasOwn(bank,canonical)) {
      return {answer:canonical, score:bank[canonical], key:normalized};
    }
    if (!additions.has(bank)) return null;
    if (!recent.has(bank)) {
      if (recent.size >= 4) recent.delete(recent.keys().next().value);
      const index = new Map();
      for (const part of additions.get(bank)) {
        for (const answer of part) index.set(normalize(answer),answer);
      }
      recent.set(bank,index);
    }
    const answer=recent.get(bank).get(normalized);
    return answer ? {answer,score:30,key:normalized} : null;
  }
  async function load(packs) {
    async function read(file) {
      const response=await fetch(file);
      if (!response.ok) throw Error(response.status);
      return response.json();
    }
    const files=await read('classic-extra/files.json');
    return attach(packs,await Promise.all(files.map(read)));
  }
  if(typeof module==='object' && module.exports) module.exports={lookup,attach};
  else root.krillionExtra={lookup,load};
})(globalThis);
