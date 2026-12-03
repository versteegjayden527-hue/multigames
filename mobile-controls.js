/* Touch input for the three 3D games. Menus and desktop controls stay native. */
(() => {
  const touch = matchMedia('(any-pointer: coarse)');
  if (!touch.matches && !navigator.maxTouchPoints) return;
  const gun = document.getElementById('bThrow') !== null;
  const panel = document.createElement('div');
  panel.id = 'fredTouch';
  panel.hidden = true;
  panel.innerHTML = '<div class="fred-stick" aria-label="Bewegen"><span></span></div><div class="fred-actions"></div>';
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
  document.head.append(css);
  const stick = panel.querySelector('.fred-stick');
  const knob = stick.firstElementChild;
  const actions = panel.querySelector('.fred-actions');
  const buttons = {
    shooter: [['Schiet','Fire'],['Spring','Space'],['Hurk','ShiftLeft'],['Slide','Slide'],['Herladen','KeyR'],['Richt','KeyZ'],['Wapen','Cycle'],['Slag','KeyQ'],['Utility','KeyE'],['Dash','KeyF'],['Vlieg ↑','FlyUp','fly'],['Vlieg ↓','FlyDown','fly']],
    car: [['Instap','KeyE'],['Boost','ShiftLeft'],['Rem','Space'],['Actie','KeyF'],['Winkel','KeyB'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']],
    gun: [['Schiet','KeyF'],['Spring','Space'],['Sprint','ShiftLeft'],['Richt','KeyZ'],['Wapen','KeyQ'],['Winkel','KeyB'],['Poppetje','KeyC'],['Admin','Admin'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']]
  };
  const emitKey = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{
    code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code==='Space'?' ':code.startsWith('Digit')?code.slice(5):code,bubbles:true,cancelable:true
  }));
  let mode='', movePointer=null, lookPointer=null;
  const mapping = { Slide:['ShiftLeft'] };
  const logical = {KeyW:'f',KeyS:'b',KeyA:'l',KeyD:'r',Space:'j',KeyC:'c',ShiftLeft:'s',KeyR:'reload',KeyZ:'scope',KeyQ:'quickMelee',KeyE:'quickUtility',KeyF:'ability'};
  const settings=()=>window.FRED_SHOOTER_SETTINGS?.();
  function mapped(code){return mode==='shooter'?(settings()?.keys?.[logical[code]]||code):code;}
  // Fly buttons retain the original admin inputs rather than normal jump bindings.
  function actionKeys(code){if(code==='FlyUp')return ['FredFlyUp'];if(code==='FlyDown')return ['FredFlyDown'];if(mode==='shooter'&&code==='ShiftLeft')return [mapped('KeyC')];return (mapping[code]||[code]).map(mapped);}

  const owners = new Map(), combos = new Map();
  function press(id,code) {
    const keys = actionKeys(code);
    combos.set(id,keys);
    for(const key of keys){
      if(!owners.has(key)) owners.set(key,new Set());
      const set=owners.get(key);
      if(!set.size) {
        if(key==='Fire') document.getElementById('shCanvas').dispatchEvent(new MouseEvent('mousedown',{button:0,bubbles:true}));
        else if(key==='Cycle') document.getElementById('shCanvas').dispatchEvent(new WheelEvent('wheel',{deltaY:1,bubbles:true,cancelable:true}));
        else if(key==='Admin') document.getElementById('bAdmin')?.click();
        else emitKey(key,true);
      }
      set.add(id);
    }
  }
  function releaseKey(id,key) {
    const set=owners.get(key);
    if(!set?.delete(id)||set.size)return;
    owners.delete(key);
    if(key==='Fire') window.dispatchEvent(new MouseEvent('mouseup',{button:0}));
    else if(key!=='Cycle'&&key!=='Admin') emitKey(key,false);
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
    if(document.hidden)return '';
    if(gun){
      if(parent!==window&&(parent.document.getElementById('gunsim')?.classList.contains('active')!==true||
        parent.document.getElementById('fredAdminOverlay')?.getAttribute('aria-hidden')==='false'))return '';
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
    const layout=cfg?JSON.stringify([cfg.order,cfg.keys]):'';
    panel.dataset.shooter=String(next==='shooter');panel.dataset.left=String(!!cfg?.left);panel.style.setProperty('--shTouchSize',String((cfg?.size||100)/100));
    if(next!==mode||layout!==appliedLayout){
      clear(); mode=next;appliedLayout=layout;panel.hidden=!mode;actions.replaceChildren();
      let items=buttons[mode]||[];if(cfg)items=[...items].sort((a,b)=>(a[2]?100:cfg.order.indexOf(a[1]))-(b[2]?100:cfg.order.indexOf(b[1])));
      for(const [label,code,admin] of items){
        const b=document.createElement('button');
        b.type='button'; b.textContent=label;b.dataset.action=code;if(admin)b.dataset.admin=admin;
        b.onpointerdown=e=>{
          if(e.pointerType==='mouse'||b.hidden)return;
          e.preventDefault();b.setPointerCapture(e.pointerId);press(e.pointerId,code);
        };
        b.onpointerup=b.onpointercancel=b.onlostpointercapture=e=>release(e.pointerId);
        actions.append(b);
      }
    }
    if(gun){const native=document.getElementById('btns');if(native)native.style.display='none';}
    const adminFlags=gun?window.FRED_GUN_TOOLS:window.FRED_ADMIN?.[mode==='car'?'gta':'shooters'];
    const fly=!!adminFlags?.fly&&(mode!=='shooter'||window.FRED_SHOOTER_ADMIN_ENABLED?.('fly'));
    for(const button of actions.querySelectorAll('[data-admin]'))button.hidden=!fly;
  }
  function resetStick(){
    release('stick'); movePointer=null;knob.style.transform='';
  }
  function clear(){
    resetStick();lookPointer=null;
    for(const id of [...combos.keys()]) release(id);
  }
  function move(e){
    const bounds=stick.getBoundingClientRect();
    const x=e.clientX-bounds.left-bounds.width/2,y=e.clientY-bounds.top-bounds.height/2;
    const max=bounds.width*.3, scale=Math.min(1,max/(Math.hypot(x,y)||1));
    knob.style.transform=`translate(${x*scale}px,${y*scale}px)`;
    const dead=bounds.width*.13, next=[];
    if(x>dead)next.push('KeyD');if(x<-dead)next.push('KeyA');
    if(y>dead)next.push('KeyS');if(y<-dead)next.push('KeyW');
    const desired=next.map(mapped),old=combos.get('stick')||[];
    for(const key of old)if(!desired.includes(key))releaseKey('stick',key);
    for(const key of desired)if(!old.includes(key)){
      if(!owners.has(key))owners.set(key,new Set());const set=owners.get(key);if(!set.size)emitKey(key,true);set.add('stick');
    }
    combos.set('stick',desired);
  }
  stick.onpointerdown=e=>{
    if(movePointer!==null||e.pointerType==='mouse')return;
    e.preventDefault();movePointer=e.pointerId;stick.setPointerCapture(movePointer);move(e);
  };
  stick.onpointermove=e=>{if(e.pointerId===movePointer)move(e);};
  stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{if(e.pointerId===movePointer)resetStick();};
  function onLookStart(e){
    if(lookPointer||e.pointerType==='mouse'||!mode||!e.target.matches('canvas'))return;
    e.preventDefault();e.target.setPointerCapture(e.pointerId);
    lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};
  }
  document.addEventListener('pointerdown',onLookStart);
  document.addEventListener('pointermove',e=>{
    if(e.pointerId!==lookPointer?.id||!mode)return;
    window.dispatchEvent(new CustomEvent('fred-touch-look',{detail:{mode,dx:e.clientX-lookPointer.x,dy:e.clientY-lookPointer.y}}));
    lookPointer.x=e.clientX;lookPointer.y=e.clientY;
  });
  const endLook=e=>{if(e.pointerId===lookPointer?.id)lookPointer=null;};
  for(const name of ['pointerup','pointercancel','lostpointercapture'])document.addEventListener(name,endLook,true);
  panel.addEventListener('contextmenu',e=>e.preventDefault());
  window.addEventListener('blur',clear);
  document.addEventListener('visibilitychange',()=>{
    if(document.hidden)clear();refresh();
  });
  window.addEventListener('fred-touch-refresh',refresh);
  window.addEventListener('fred-shooter-settings',refresh);
  refresh();
  setInterval(refresh,125);
})();
