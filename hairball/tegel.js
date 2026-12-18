(()=> {
 function install(){
  const grid=document.getElementById("launchGrid");if(!grid||grid.dataset.hairballLoaded)return;
  grid.dataset.hairballLoaded="1";const search=document.getElementById("launchSearch"),words="hairball arena knalchaos brainrot balzakker multiplayer knockback funny grappig melk borg baat";
  function filter(){const tile=grid.querySelector("[data-hairball-arena]");if(!tile)return;tile.hidden=!words.includes((search?.value||"").trim().toLowerCase());const empty=document.getElementById("launchEmpty");if(empty&&!tile.hidden)empty.hidden=true}
  function add(){if(grid.querySelector("[data-hairball-arena]"))return;const tile=document.createElement("button");tile.type="button";tile.className="launchTile";tile.dataset.hairballArena="1";tile.dataset.search=words;const icon=document.createElement("span");icon.className="launchIcon";icon.textContent="💥";tile.append(icon,document.createTextNode("Hairball Arena"));tile.onclick=()=>location.assign("./hairball/index.html");grid.append(tile);filter()}
  add();search?.addEventListener("input",filter);new MutationObserver(add).observe(grid,{childList:true});
 }
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",install);else install();
})();
