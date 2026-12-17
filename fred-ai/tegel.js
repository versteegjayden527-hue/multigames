(()=>{
 function attach(){
  const grid=document.getElementById('launchGrid');
  if(!grid)return;
  function insert(){
   if(grid.querySelector('[data-fredai]'))return;
   const tile=document.createElement('button'),icon=document.createElement('span'),label=document.createElement('span');
   tile.type='button';tile.className='launchTile';tile.dataset.search='fred ai studio code chat game pixel rush bouwen';tile.dataset.fredai='1';
   icon.className='launchIcon';icon.textContent='🤖';label.textContent='Fred AI Studio';
   tile.append(icon,label);tile.onclick=()=>location.assign('./fred-ai/?menu=1');grid.append(tile)
  }
  insert();new MutationObserver(insert).observe(grid,{childList:true})
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',attach);else attach()
})();
