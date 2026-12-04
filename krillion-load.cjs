const applyDiveScores = require('./krillion-dive-scores');
const packs = require('./krillion-packs.json');
const classic = require('./krillion-classic-deep.json');
module.exports = applyDiveScores({...packs, Classic: packs.Classic.concat(classic), "18+": require("./krillion-adult.json")});
