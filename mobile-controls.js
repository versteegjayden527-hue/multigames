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
    #fredTouch button,#fredTouch .fred-stick {pointer-events:auto; touch-action:none; user-select:none; -webkit-user-select:none; -webkit-touch-callout:none; -webkit-tap-highlight-color:transparent}
    #shCanvas,#game,body>canvas {touch-action:none}
    @media(max-height:500px) { #fredTouch .fred-actions{grid-template-columns:repeat(4,minmax(44px,auto));gap:3px} }
    `;
  document.head.append(css);
  const stick = panel.querySelector('.fred-stick');
  const knob = stick.firstElementChild;
  const actions = panel.querySelector('.fred-actions');
  const buttons = {
    shooter: [['Schiet','Fire'],['Spring','Space'],['Sprint','ShiftLeft'],['Glij','Slide'],['Herladen','KeyR'],['Richt','KeyZ'],['Wapen','Cycle'],['Slag','KeyQ'],['Utility','KeyE'],['Dash','KeyF'],['Vlieg ↑','Space','fly'],['Vlieg ↓','ControlLeft','fly']],
    car: [['Instap','KeyE'],['Boost','ShiftLeft'],['Rem','Space'],['Actie','KeyF'],['Winkel','KeyB'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']],
    gun: [['Schiet','KeyF'],['Spring','Space'],['Sprint','ShiftLeft'],['Richt','KeyZ'],['Wapen','KeyQ'],['Winkel','KeyB'],['Poppetje','KeyC'],['Admin','Admin'],['Vlieg ↑','Digit1','fly'],['Vlieg ↓','Digit2','fly']]
  };
  const emitKey = (code,on) => window.dispatchEvent(new KeyboardEvent(on?'keydown':'keyup',{
    code,key:code.startsWith('Key')?code.slice(3).toLowerCase():code==='Space'?' ':code.startsWith('Digit')?code.slice(5):code,bubbles:true,cancelable:true
  }));
  let mode='', movePointer=null, lookPointer=null;
  const mapping = { Slide:['ShiftLeft','KeyC'] };
  const owners = new Map(), combos = new Map();
  function press(id,code) {
    const keys = mapping[code] || [code];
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
    if(visible('fredAdminOverlay'))return '';
    const id=document.querySelector('.pane.active')?.id;
    if(id==='gta'&&!visible('start')&&!visible('gameOver')&&!visible('shopOverlay'))return 'car';
    if(id==='shooters'&&!['shMenu','shEnd','shPause','roundKit','shRuntimeError'].some(visible))return 'shooter';
    return '';
  }
  function refresh(){
    const next=activeMode();
    if(next!==mode){
      clear(); mode=next; panel.hidden=!mode;actions.replaceChildren();
      for(const [label,code,admin] of buttons[mode]||[]){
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
    const old=combos.get('stick')||[];
    for(const key of old)if(!next.includes(key))releaseKey('stick',key);
    for(const key of next)if(!old.includes(key))press('stick',key);
    combos.set('stick',next);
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
  refresh();
  setInterval(refresh,125);
})();
