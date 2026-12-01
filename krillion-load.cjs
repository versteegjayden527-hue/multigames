const manifest = require('./krillion-packs.json');
module.exports = {
  ...manifest,
  Classic: manifest.Classic.flatMap(file => require('./' + file))
};
