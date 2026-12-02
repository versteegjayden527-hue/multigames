function applyDiveScores(packs) {
  const featured = new Map(Object.entries({
  "Name a sport.": "fistball",
  "Name a tool used for building or repairs.": "plumb bob",
  "Name a body part.": "stapes",
  "Name a type of dance.": "bharatanatyam",
  "Name a type of weather.": "diamond dust",
  "Name a type of hat.": "tam o'shanter",
  "Name a type of kitchen appliance.": "raclette grill",
  "Name a shoe brand.": "karhu"
}));
  for (const [mode, questions] of Object.entries(packs)) {
    for (const question of questions) {
      question.cat = mode;
      const answer = mode === 'Classic' && featured.get(question.q);
      if (!answer || question.a[answer] === 100) continue;
      for (const key of Object.keys(question.a)) {
        if (question.a[key] === 100) question.a[key] = 85;
      }
      question.a[answer] = 100;
    }
  }
  return packs;
}
if (typeof module !== 'undefined') module.exports = applyDiveScores;
