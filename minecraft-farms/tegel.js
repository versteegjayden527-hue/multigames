(() => {
  function install() {
    const grid = document.getElementById('launchGrid');
    if (!grid || grid.dataset.minecraftFarmsLoaded) return;
    grid.dataset.minecraftFarmsLoaded = '1';
    const search = document.getElementById('launchSearch');
    const words = 'minecraft farms iron golem ijzer bedrock java redstone dieren grondstoffen bouwen wol honing bamboe suikerriet';
    function addTile() {
      if (grid.querySelector('[data-minecraft-farms]')) return;
      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = 'launchTile';
      tile.dataset.minecraftFarms = '1';
      tile.dataset.search = words;
      const icon = document.createElement('span');
      icon.className = 'launchIcon';
      icon.textContent = '⛏️';
      tile.append(icon, document.createTextNode('Minecraft Farms'));
      tile.onclick = () => location.assign('./minecraft-farms/index.html');
      grid.append(tile);
      filter();
    }
    function filter() {
      const term = (search?.value || '').trim().toLowerCase();
      const tile = grid.querySelector('[data-minecraft-farms]');
      if (tile) tile.hidden = !words.includes(term);
      const empty = document.getElementById('launchEmpty');
      if (empty && tile && !tile.hidden) empty.hidden = true;
    }
    addTile();
    search?.addEventListener('input', filter);
    new MutationObserver(addTile).observe(grid, {childList:true});
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', install);
  else install();
})();
