/* Touch input for the three 3D games. Menus and desktop controls stay native. */
(() => {
  const touch = matchMedia('(any-pointer: coarse)');
  if (!touch.matches && !navigator.maxTouchPoints) return;
  const gun = document.getElementById('bThrow') !== null;
  const panel = document.createElement('div');
  panel.id = 'fredTouch';
  panel.hidden = true;
  panel.innerHTML = '<div class="fred-stick" aria-label="Bewegen"><span></span></div><div class="fred-car-arrows" hidden role="group" aria-label="Auto besturen"></div><div class="fred-action-wrap"><div class="fred-extra" hidden></div><div class="fred-actions"></div></div>';
  document.body.append(panel);
  const css = document.createElement('style');
  css.textContent = `
    #fredTouch { position:fixed; z-index:90; left:max(8px,env(safe-area-inset-left)); right:max(8px,env(safe-area-inset-right)); bottom:calc(8px + env(safe-area-inset-bottom)); display:flex; justify-content:space-between; align-items:flex-end; pointer-events:none; gap:8px }
    #fredTouch[hidden],#fredTouch [hidden] {display:none!important}
    #fredTouch .fred-stick {box-sizing:border-box; width:clamp(74px,18vmin,114px); aspect-ratio:1; border-radius:50%; border:2px solid #fff9; background:#0d203bbb; display:grid;place-items:center}
    #fredTouch .fred-stick span { display:block; width:40%; aspect-ratio:1; background:#b9daf1cf; border-radius:50%; pointer-events:none }
    #fredTouch .fred-actions { display:grid; grid-template-columns:repeat(3,minmax(45px,auto));gap:4px; max-width:65vw }
    #fredTouch button { color:#fff; background:#102338d9; border:1px solid #fff9; border-radius:9px; font:700 clamp(10px,2.4vmin,13px)/1.1 system-ui; margin:0; padding:4px; min-height:44px; min-width:44px }
    #fredTouch button:active {background:#21638a}
    #fredTouch[data-shooter="true"]{--shTouchSize:1}
    #fredTouch[data-shooter="true"] .fred-actions{grid-template-columns:repeat(3,minmax(calc(44px * var(--shTouchSize)),auto))}
    #fredTouch[data-shooter="true"] button{min-width:calc(44px * var(--shTouchSize));min-height:calc(44px * var(--shTouchSize));font-size:clamp(10px,calc(11px * var(--shTouchSize)),15px)}
    #fredTouch[data-shooter="true"] .fred-stick{width:clamp(65px,calc(18vmin * var(--shTouchSize)),140px)}
    #fredTouch[data-shooter="true"][data-left="true"]{flex-direction:row-reverse}
    @media(max-height:500px){#fredTouch[data-shooter="true"] .fred-actions{grid-template-columns:repeat(4,minmax(calc(44px * var(--shTouchSize)),auto))}}
    #fredTouch button,#fredTouch .fred-stick {pointer-events:auto; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent}
    #shCanvas,#game,body>canvas {touch-action:none}
    @media(max-height:500px) { #fredTouch .fred-actions{grid-template-columns:repeat(4,minmax(44px,auto));gap:3px} }
    `;
  css.textContent += `
    #fredTouch .fred-car-arrows{display:grid;grid-template-columns:repeat(3,clamp(44px,11vmin,64px));grid-template-rows:repeat(2,clamp(44px,11vmin,64px));gap:4px;flex-shrink:0;pointer-events:none}
    #fredTouch .fred-car-arrows button{width:100%;height:100%;min-width:0;min-height:0;border-radius:12px;padding:0;font:700 clamp(24px,6vmin,35px)/1 system-ui;background:#102338aa;border:1px solid #fff8}
    #fredTouch .fred-car-arrows button.fred-held{background:#287b9ad9;border-color:#c3f1ff}
    #fredTouch .fred-car-arrows [data-direction="KeyW"]{grid-column:2;grid-row:1}
    #fredTouch .fred-car-arrows [data-direction="KeyA"]{grid-column:1;grid-row:2}
    #fredTouch .fred-car-arrows [data-direction="KeyS"]{grid-column:2;grid-row:2}
    #fredTouch .fred-car-arrows [data-direction="KeyD"]{grid-column:3;grid-row:2}
    #fredTouch[data-driving="true"] .fred-action-wrap{max-width:calc(100% - 148px);flex-shrink:1}
    @media(max-width:370px){#fredTouch[data-driving="true"] .fred-actions{grid-template-columns:repeat(2,minmax(44px,1fr))}}
    #fredTouch .fred-action-wrap{position:relative;max-width:70vw;display:flex;flex-direction:column;align-items:flex-end;gap:6px;min-width:0}
    #fredTouch .fred-actions{grid-template-columns:repeat(3,minmax(44px,1fr));max-width:100%;gap:5px}
    #fredTouch .fred-extra{display:grid;grid-template-columns:repeat(2,minmax(64px,1fr));gap:5px;padding:8px;background:#101b2de8;border:1px solid #90a9c7;border-radius:12px;max-width:100%;max-height:42vh;overflow:auto;pointer-events:auto;touch-action:pan-y}
    #fredTouch button{background:#12243aaa;border-color:#c8dfef77;padding:4px 6px;min-height:44px;min-width:44px}
    #fredTouch button[data-action="Fire"],#fredTouch[data-mode="gun"] button[data-action="KeyF"],#fredTouch[data-mode="car"] button[data-action="ShiftLeft"]{background:#287b9ac9;border-color:#b3ecff}
    #fredTouch .fred-stick{background:#0d203b66;border-color:#fff7}
    #fredTouch .fred-more{background:#182a42cc;color:#dfeeff}
    #fredTouch[data-shooter="true"] .fred-actions{grid-template-columns:repeat(3,minmax(44px,1fr))}
    @media(max-width:380px){#fredTouch[data-shooter="true"] button{min-width:44px;padding:3px;font-size:10px}#fredTouch .fred-action-wrap{max-width:72vw}}
    @media(max-height:500px) and (min-width:600px){#fredTouch .fred-actions,#fredTouch[data-shooter="true"] .fred-actions{grid-template-columns:repeat(4,minmax(44px,1fr))}}
    body.fred-mobile-playing .shChips,body.fred-mobile-playing #rangeKit,body.fred-mobile-playing .shWeps{display:none!important}
    body.fred-mobile-playing .shHpBox{bottom:calc(118px + env(safe-area-inset-bottom));width:min(30vw,150px);left:8px;height:20px}
    body.fred-mobile-playing .shHpT{line-height:16px;font-size:12px}
    body.fred-mobile-playing .shAmmo{bottom:calc(118px + env(safe-area-inset-bottom));right:8px}.shAm{font-size:clamp(18px,4vmin,30px)}
    body.fred-mobile-playing #bar{display:none!important}body.fred-mobile-playing.fred-gun-weapons #bar{display:flex!important;bottom:calc(114px + env(safe-area-inset-bottom));max-width:96vw;flex-wrap:wrap;z-index:91;background:#12243ae8;padding:6px;border-radius:8px}body.fred-mobile-playing.fred-gun-weapons #bar .slot{min-width:44px;width:auto;flex:1 1 44px}
    body.fred-mobile-playing #msg{bottom:calc(112px + env(safe-area-inset-bottom));font-size:13px;max-width:80%}
    body.fred-mobile-playing #stats{width:auto;max-width:75vw;font-size:12px}body.fred-mobile-playing #stats h1{font-size:15px}
    body.fred-mobile-playing #fredCarSpeed{bottom:calc(114px + env(safe-area-inset-bottom))!important;font-size:12px}
    body.fred-mobile-playing #fredCarWeather,body.fred-mobile-playing #fredCarStunt,body.fred-mobile-playing #fredCarRacePanel{display:none!important}
    body.fred-mobile-playing.fred-car-events #fredCarRacePanel:not([hidden]){display:block!important;left:8px!important;top:8px!important;max-height:45vh;overflow:auto;max-width:min(82vw,300px)!important}
    body.fred-mobile-playing #missionHud{font-size:11px;min-width:0;max-width:40vw;padding:6px;top:62px}body.fred-mobile-playing #hud #title{display:none}
  `;
  document.head.append(css);
  const stick = panel.querySelector('.fred-stick');
  const knob = stick.firstElementChild;
  const arrows=panel.querySelector('.fred-car-arrows');
  const actions = panel.querySelector('.fred-actions');
  const extra = panel.querySelector('.fred-extra');
  let expanded=false;
  const mainCodes={shooter:['Fire','Space','Slide','KeyR','KeyZ','Cycle'],car:['KeyE','ShiftLeft','Space'],gun:['KeyF','Space','KeyZ','KeyQ']};
  function more(open){expanded=!!open;extra.hidden=!expanded;const b=actions.querySelector('.fred-more');if(b){if(!b.classList.contains('fred-hud-button'))b.textContent=expanded?'Sluit':'Meer';b.setAttribute('aria-expanded',String(expanded));}if(!expanded){for(const b of extra.querySelectorAll('button')){for(const id of [...(b._fredPointers||[])])endButton(id);}}}
  const directActions={GunMissions:'gunMissions',CarTuning:'fredCarTuning',CarWeather:'fredCarWeather',CarStunt:'fredCarStunt',RangeKit:'rangeKit'};
  const buttons = {
    shooter: [['Schiet','Fire'],['Spring','Space'],['Hurken','KeyC'],['Glij','Slide'],['Herladen','KeyR'],['Richt','KeyZ'],['Wapen','Cycle'],['Hoofdwapen','Slot1'],['Pistool','Slot2'],['Melee','Slot3'],['Utility','Slot4'],['Slag','KeyQ'],['Utility','KeyE'],['Dash','KeyF'],['Loadout','RangeKit'],['Inspect','KeyI'],['Vlieg ↑','FlyUp','fly'],['Vlieg ↓','FlyDown','fly']],
    car: [['Instap','KeyE'],['Boost','ShiftLeft'],['Rem','Space'],['Actie','KeyF'],['Winkel','KeyB'],['Achterom','KeyM'],['Weer','CarWeather'],['Stunts','CarStunt'],['Wedstrijd','CarEvents'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']],
    gun: [['Schiet','KeyF'],['Spring','Space'],['Sprint','ShiftLeft'],['Richt','KeyZ'],['Wapen','KeyQ'],['Winkel','KeyB'],['Poppetje','KeyC'],['Wapenlijst','GunWeapons'],['Missies','GunMissions'],['Admin','Admin'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']]
  };
  const emitKey = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{
    code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code==='Space'?' ':code.startsWith('Digit')?code.slice(5):code,bubbles:true,cancelable:true
  }));
  let mode='', movePointer=null, lookPointer=null;
  // Capture is optional: some browsers cancel or transfer a touch before a
  // delegated pointerdown handler runs. Document-level events are the fallback.
  function capturePointer(el,id){
    try{if(el?.isConnected && !el.hasPointerCapture?.(id))el.setPointerCapture?.(id);}
    catch(error){if(!['InvalidStateError','NotFoundError','NotSupportedError'].includes(error?.name))throw error;}
  }
  function releaseCapture(el,id){try{if(el?.hasPointerCapture?.(id))el.releasePointerCapture(id);}catch(error){if(!['InvalidStateError','NotFoundError','NotSupportedError'].includes(error?.name))throw error;}}
  const controlsByPointer=new Map();
  function beginButton(b,e,code){
    if(controlsByPointer.has(e.pointerId)||!mode||activeMode()!==mode)return;
    e.preventDefault();capturePointer(b,e.pointerId);
    controlsByPointer.set(e.pointerId,b);b._fredPointers.add(e.pointerId);
    if(b.dataset.direction)b.classList.add('fred-held');
    press(e.pointerId,code);
  }
  function endButton(id){const b=controlsByPointer.get(id);if(!b)return;controlsByPointer.delete(id);b._fredPointers.delete(id);b.classList.toggle('fred-held',!!b.dataset.direction&&b._fredPointers.size>0);release(id);releaseCapture(b,id);}

  const mapping = { Slide:['ShiftLeft'] };
  const logical = {KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r',Space:'j',KeyC:'c',ShiftLeft:'s',KeyR:'reload',KeyZ:'scope',KeyQ:'quickMelee',KeyE:'quickUtility',KeyF:'ability'};
  const settings=()=>window.FRED_SHOOTER_SETTINGS?.();
  function mapped(code){return mode==='shooter'?(settings()?.keys?.[logical[code]]||code):code;}
  // Fly buttons retain the original admin inputs rather than normal jump bindings.
  function actionKeys(code){if(code==='FlyUp')return ['FredFlyUp'];if(code==='FlyDown')return ['FredFlyDown'];return (mapping[code]||[code]).map(mapped);}

  const owners = new Map(), combos = new Map();
  function press(id,code) {
    const keys = actionKeys(code);
    combos.set(id,keys);
    for(const key of keys){
      if(!owners.has(key)) owners.set(key,new Set());
      const set=owners.get(key);
      const first=!set.size;set.add(id);
      if(first) {
        if(/^Slot[1-4]$/.test(key)) window.FRED_SHOOTER_MOBILE_SLOT?.(+key.slice(-1)-1);
        else if(key==='Fire') document.getElementById('shCanvas').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
        else if(key==='Cycle') document.getElementById('shCanvas').dispatchEvent(new WheelEvent('wheel',{deltaY:1,bubbles:true,cancelable:true}));
        else if(key==='Admin') document.getElementById('bAdmin')?.click();
        else emitKey(key,true);
      }
      if(combos.get(id)!==keys)break;
    }
  }
  function releaseKey(id,key) {
    const set=owners.get(key);
    if(!set?.delete(id)||set.size)return;
    owners.delete(key);
    if(key==='Fire') window.dispatchEvent(new MouseEvent('mouseup',{button:0}));
    else if(key!=='Cycle'&&key!=='Admin'&&!/^Slot[1-4]$/.test(key)) emitKey(key,false);
  }
  function release(id) {
    for(const key of combos.get(id)||[])releaseKey(id,key);
    combos.delete(id);
  }
  const visible = id => {
    const el=document.getElementById(id);
    return !!el&&el.getClientRects().length>0&&getComputedStyle(el).visibility!=='hidden';
  };
  function activeMode(){
    if(document.hidden||document.querySelector('dialog[open]')||document.getElementById('fredMobileNavMenu')?.matches(':not([hidden])'))return '';
    if(gun){
      if(parent!==window&&(parent.document.getElementById('gunsim')?.classList.contains('active')!==true||
        parent.document.getElementById('fredAdminOverlay')?.getAttribute('aria-hidden')==='false'||parent.document.querySelector('dialog[open]')||parent.document.getElementById('fredMobileNavMenu')?.matches(':not([hidden])')))return '';
      return !visible('start')&&!visible('shop')&&!visible('chars')?'gun':'';
    }
    if(visible('fredAdminOverlay')||visible('shSettings'))return '';
    const id=document.querySelector('.pane.active')?.id;
    if(id==='gta'&&!visible('start')&&!visible('gameOver')&&!visible('shopOverlay'))return 'car';
    if(id==='shooters'&&!['shMenu','shEnd','shPause','roundKit','shRuntimeError'].some(visible))return 'shooter';
    return '';
  }
  let appliedLayout='';
  function refresh(){
    const next=activeMode(),cfg=next==='shooter'?settings():null;
    const driving=next==='car'?(window.FRED_CAR_IS_DRIVING?.()??true):false;
    const hud=next==='shooter'?window.FredShooterHUD:null,hudState=hud?.state();
    const layout=JSON.stringify([cfg?.order,cfg?.keys,driving,next==='car'&&window.FRED_CAR_WEAPON?.(),hud?.orientation(),hudState&&Object.fromEntries(Object.entries(hudState).map(([id,v])=>[id,v.show]))]);
    panel.dataset.driving=String(driving);
    arrows.hidden=!driving;
    stick.hidden=driving;
    panel.dataset.mode=next;document.body.classList.toggle('fred-mobile-playing',!!next);
    panel.dataset.shooter=String(next==='shooter');panel.dataset.left=String(!!cfg?.left);panel.style.setProperty('--shTouchSize',String((cfg?.size||100)/100));
    if(next!==mode||layout!==appliedLayout){
      clear();more(false);document.body.classList.remove('fred-car-events','fred-gun-weapons');mode=next;appliedLayout=layout;panel.hidden=!mode;actions.replaceChildren();extra.replaceChildren();
      let items=buttons[mode]||[];if(cfg)items=[...items].sort((a,b)=>(a[2]?100:cfg.order.indexOf(a[1]==='KeyC'?'ShiftLeft':a[1]))-(b[2]?100:cfg.order.indexOf(b[1]==='KeyC'?'ShiftLeft':b[1])));
      for(const [originalLabel,code,admin] of items){
        const label=mode==='car'?(code==='KeyE'?(driving?'Uitstap':'Instap'):code==='Space'?(driving?'Rem / drift':'Spring'):code==='ShiftLeft'?(driving?'Boost':'Ren'):code==='KeyF'?(window.FRED_CAR_WEAPON?.()?'Schiet':'Sla'):originalLabel):originalLabel;
        const primary=hudState?!!hudState[code]?.show:mainCodes[mode]?.includes(code)||(mode==='car'&&!driving&&code==='KeyF');
        const b=document.createElement('button');
        b.type='button'; b.textContent=label;b.dataset.action=code;if(admin)b.dataset.admin=admin;
        b._fredPointers=new Set();
        if(directActions[code]||code==='CarEvents'||code==='GunWeapons'||code==='Admin'){
          b.onclick=()=>{if(code==='CarEvents'){document.body.classList.toggle('fred-car-events');}else if(code==='GunWeapons'){document.body.classList.toggle('fred-gun-weapons');}else if(code==='Admin'){document.getElementById('bAdmin')?.click();}else document.getElementById(directActions[code])?.click();more(false);};
        }else b.onpointerdown=e=>{
          if(e.pointerType==='mouse'||b.hidden)return;
          beginButton(b,e,code);
        };
        if(primary&&hud)hud.decorate(b,code);
        (primary?actions:extra).append(b);
      }
      if(mode){const b=document.createElement('button');b.type='button';b.className='fred-more';b.textContent='Meer';b.setAttribute('aria-expanded','false');b.onclick=()=>more(!expanded);if(hud)hud.decorate(b,'More');actions.append(b);}
    }
    if(hud)hud.sync(panel);else {stick.style.left=stick.style.top=stick.style.width=stick.style.height=stick.style.opacity=stick.style.right=stick.style.bottom='';panel.style.removeProperty('--fred-hud-top');}
    if(gun){const native=document.getElementById('btns');if(native)native.style.display='none';}
    const adminFlags=gun?window.FRED_GUN_TOOLS:window.FRED_ADMIN?.[mode==='car'?'gta':'shooters'];
    const fly=!!adminFlags?.fly&&(mode!=='shooter'||window.FRED_SHOOTER_ADMIN_ENABLED?.('fly'));
    for(const button of panel.querySelectorAll('[data-admin]')){if(!fly&&!button.hidden){for(const id of [...(button._fredPointers||[])])endButton(id);}button.hidden=!fly;}
    for(const b of panel.querySelectorAll('button[data-action]')){const code=b.dataset.action;if(code==='Admin')b.hidden=window.FRED_GUN_OWNER!==true;else if(code==='CarEvents')b.hidden=!!document.getElementById('fredCarRacePanel')?.hidden||!document.getElementById('fredCarRacePanel');else if(directActions[code]){const target=document.getElementById(directActions[code]);b.hidden=!target||target.hidden;} }
  }
  function resetStick(){
    const id=movePointer;movePointer=null;release('stick');knob.style.transform='';if(id!==null)releaseCapture(stick,id);
  }
  function clear(){
    resetStick();resetLook();
    for(const id of [...controlsByPointer.keys()])endButton(id);
    for(const id of [...combos.keys()]) release(id);
    for(const b of arrows.children){b._fredPointers.clear();b.classList.remove('fred-held');}
  }
  // Use player-one movement bindings even in split-screen, where physical arrows control player two.
  for(const [glyph,code,label] of [['↑','KeyW','Vooruit'],['←','KeyA','Links sturen'],['↓','KeyS','Achteruit'],['→','KeyD','Rechts sturen']]){
    const b=document.createElement('button');b.type='button';b.textContent=glyph;b.dataset.direction=code;b.setAttribute('aria-label',label);b.title=label;b._fredPointers=new Set();
    b.onpointerdown=e=>{if(mode!=='car'||arrows.hidden||e.pointerType==='mouse')return;beginButton(b,e,code);};
    arrows.append(b);
  }
  function move(e){
    const bounds=stick.getBoundingClientRect();
    const x=e.clientX-bounds.left-bounds.width/2,y=e.clientY-bounds.top-bounds.height/2;
    const max=bounds.width*.3, scale=Math.min(1,max/(Math.hypot(x,y)||1));
    knob.style.transform=`translate(${x*scale}px,${y*scale}px)`;
    const dead=bounds.width*.13, next=[];
    if(x>dead)next.push('KeyD');if(x<-dead)next.push('KeyA');
    if(y>dead)next.push('KeyS');if(y<-dead)next.push('KeyW');
    const desired=[...new Set(next.map(mapped))],old=combos.get('stick')||[];
    combos.set('stick',desired);
    for(const key of old)if(!desired.includes(key))releaseKey('stick',key);
    for(const key of desired)if(!old.includes(key)){
      if(combos.get('stick')!==desired)break;
      if(!owners.has(key))owners.set(key,new Set());const set=owners.get(key);const first=!set.size;set.add('stick');if(first)emitKey(key,true);
    }
  }
  stick.onpointerdown=e=>{
    if(movePointer!==null||e.pointerType==='mouse'||!mode||activeMode()!==mode||stick.hidden)return;
    e.preventDefault();movePointer=e.pointerId;capturePointer(stick,movePointer);move(e);
  };
  function resetLook(){const old=lookPointer;lookPointer=null;if(old)releaseCapture(old.target,old.id);}
  function onLookStart(e){
    if(lookPointer||e.pointerType==='mouse'||!mode||activeMode()!==mode)return;
    // Only the actual game canvas, never a minimap or an interface canvas.
    const canvas=mode==='car'?document.getElementById('game'):mode==='shooter'?document.getElementById('shCanvas'):document.querySelector('body>canvas');
    if(e.target!==canvas||!canvas)return;
    e.preventDefault();capturePointer(canvas,e.pointerId);
    lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY,target:canvas};
  }
  document.addEventListener('pointerdown',onLookStart);
  document.addEventListener('pointermove',e=>{
    if(e.pointerId!==movePointer&&e.pointerId!==lookPointer?.id)return;
    if(!mode||activeMode()!==mode){clear();return;}
    if(e.pointerId===movePointer)move(e);
    if(e.pointerId!==lookPointer?.id)return;
    window.dispatchEvent(new CustomEvent('fred-touch-look',{detail:{mode,dx:e.clientX-lookPointer.x,dy:e.clientY-lookPointer.y}}));
    lookPointer.x=e.clientX;lookPointer.y=e.clientY;
  });
  const endPointer=e=>{
    const id=e.pointerId;
    if(e.type==='lostpointercapture'){
      // A child element can lose implicit capture when it is transferred to
      // its parent control; that must not cancel the parent control.
      if(id===movePointer&&e.target===stick)resetStick();
      if(id===lookPointer?.id&&e.target===lookPointer.target)resetLook();
      if(controlsByPointer.get(id)===e.target)endButton(id);
      return;
    }
    if(id===movePointer)resetStick();if(id===lookPointer?.id)resetLook();endButton(id);
  };
  for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,endPointer,true);
  window.addEventListener('pagehide',clear);
  document.getElementById('bar')?.addEventListener('click',()=>document.body.classList.remove('fred-gun-weapons'));
  panel.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('blur',clear);
  window.addEventListener('orientationchange',clear);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clear();refresh();
  });
  window.addEventListener('fred-touch-refresh',refresh);
  window.addEventListener('fred-shooter-settings',refresh);
  refresh();
  setInterval(refresh,125);
})();
