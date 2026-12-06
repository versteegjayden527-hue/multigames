/* One mobile navigation menu; original buttons retain their existing handlers. */
(()=>{
  if(!matchMedia('(any-pointer: coarse)').matches&&!navigator.maxTouchPoints)return;
  const nav=document.getElementById('nav');if(!nav)return;
  const css=document.createElement('style');css.textContent=`
  #nav .fred-mobile-original{display:none!important}
  #nav #fredMobileNavToggle{margin-left:auto;min-width:44px;min-height:44px;padding:6px 10px;background:#273c56;color:#fff;flex-shrink:0;font-size:13px}
  #nav #fredHome{min-height:44px;flex-shrink:0}
  #nav #fredCurrent{min-width:0}
  body:not(.fred-launch) #nav .brand-name{display:none}
  #fredMobileNavMenu{position:fixed;right:8px;top:58px;z-index:2000;display:grid;gap:6px;padding:10px;width:min(250px,calc(100vw - 16px));background:#122139f5;border:1px solid #6c849e;border-radius:12px;box-shadow:0 10px 24px #0007;max-height:calc(100dvh - 70px);overflow:auto}
  #fredMobileNavMenu[hidden],#fredMobileNavMenu button[hidden]{display:none!important}
  #fredMobileNavMenu button{min-height:44px;text-align:left;background:#263a54;color:white;padding:8px 12px;font-size:14px}
  #dice .dice-controls{display:grid;grid-template-columns:1fr 1fr;gap:8px}#dice #expr{grid-column:1/-1;width:100%;min-width:0;font-size:18px;min-height:48px}#dice #roll{grid-column:1/-1;min-height:48px}
  .fred-simple-options{margin:8px 0;padding:9px;border:1px solid #52657e;border-radius:10px;color:#eaf0ff}.fred-simple-options summary{padding:9px;cursor:pointer}.fred-simple-options button{min-height:44px;font-size:14px;margin:3px;padding:8px}
  #dice .dice-layout,#slots .slot-wrap,#wrongright .game-layout,#coinflip .game-layout{margin:8px auto;padding:12px}
  #dice .dice-head h1,#wrongright h1,#coinflip h1{font-size:clamp(21px,6vw,32px)}
  #slots #spin,#coinflip #cfFlip,#wrongright #rrNext{min-height:48px}
  `;document.head.append(css);
  const toggle=document.createElement('button');toggle.id='fredMobileNavToggle';toggle.type='button';toggle.textContent='☰ Menu';toggle.setAttribute('aria-expanded','false');nav.append(toggle);
  const menu=document.createElement('div');menu.id='fredMobileNavMenu';menu.hidden=true;document.body.append(menu);
  const entries=[...nav.querySelectorAll('button')].filter(b=>b.id!=='fredHome'&&b!==toggle&&!b.classList.contains('tabbtn'));
  function sync(){for(const [orig,proxy] of pairs){proxy.hidden=orig.hidden||orig.style.display==='none'||(orig.id==='fredAdminOpen'&&window.FRED_OWNER_AUTHORIZED!==true);proxy.disabled=orig.disabled;proxy.textContent=orig.textContent;}}
  const pairs=entries.map(orig=>{orig.classList.add('fred-mobile-original');const b=document.createElement('button');b.type='button';menu.append(b);b.onclick=()=>{close();if(!b.hidden&&!orig.disabled)orig.click();};return [orig,b];});
  function close(){menu.hidden=true;toggle.setAttribute('aria-expanded','false');window.dispatchEvent(new Event('fred-touch-refresh'));}
  toggle.onclick=()=>{if(!menu.hidden)return close();sync();menu.hidden=false;toggle.setAttribute('aria-expanded','true');window.dispatchEvent(new Event('fred-touch-refresh'));};
  document.addEventListener('pointerdown',e=>{if(!menu.hidden&&!menu.contains(e.target)&&!toggle.contains(e.target))close();},true);
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!menu.hidden)close();});
  nav.querySelectorAll('.tabbtn,#fredHome').forEach(b=>b.addEventListener('click',close));
  const obs=new MutationObserver(sync);for(const [orig] of pairs)obs.observe(orig,{attributes:true,attributeFilter:['hidden','style','disabled'],childList:true,subtree:true,characterData:true});sync();
  // Keep the original controls and event handlers in the DOM, but group optional actions.
  function group(label,ids){const els=ids.map(id=>document.getElementById(id)).filter(Boolean);if(!els.length)return;const d=document.createElement('details');d.className='fred-simple-options';const title=document.createElement('summary');title.textContent=label;d.append(title);els[0].before(d);els.forEach(el=>d.append(el));return d;}
  const quick=document.getElementById('quick');if(quick){const d=group('Dobbelstenen & opties',['quick','dfred','clear']);const opts=document.querySelector('#dice .dice-options');if(opts&&d){d.append(opts);const key=(k)=>{for(const t of ['keydown','keyup'])window.dispatchEvent(new KeyboardEvent(t,{key:k,code:'Key'+k.toUpperCase(),bubbles:true}));};for(const [id,k] of [['qState','q'],['tState','t']]){const span=document.getElementById(id);if(!span)continue;const b=document.createElement('button');b.type='button';b.textContent=span.textContent;b.onclick=()=>{key(k);b.textContent=span.textContent;};span.hidden=true;span.after(b);new MutationObserver(()=>b.textContent=span.textContent).observe(span,{childList:true,characterData:true,subtree:true});}const hint=opts.lastElementChild;if(hint?.tagName==='SPAN'&&hint.textContent.includes('toetsenbord'))hint.hidden=true;}}
  group('Overige opties',['resetPoints']);group('Overige opties',['rrReset']);group('Overige opties',['cfReset']);
})();
