/* Xbox / PlayStation standard Gamepad API. Inputs are read separately from keyboard/touch. */
(function(root){
  const zero={x:0,y:0,rx:0,ry:0,connected:false,b:()=>false};
  function pads(){try{return Array.from(navigator.getGamepads?.()||[]).filter(g=>g&&g.connected&&g.mapping==='standard');}catch{return [];}}
  function axis(v){v=Number(v)||0;return Math.abs(v)<=.18?0:Math.sign(v)*Math.min(1,(Math.abs(v)-.18)/.82);}
  function state(index=0){const g=pads()[index];if(!g||document.hidden)return zero;
    return {connected:true,x:axis(g.axes[0]),y:axis(g.axes[1]),rx:axis(g.axes[2]),ry:axis(g.axes[3]),b:i=>!!(g.buttons[i]?.pressed||g.buttons[i]?.value>.5)};
  }
  function blocked(){if(document.hidden)return true;try{const doc=window.parent.document;if(doc.getElementById('fredAdminOverlay')?.getAttribute('aria-hidden')==='false')return true;if(window.parent!==window&&doc.querySelector('.pane.active')?.id!=='gunsim')return true;}catch{return true;}return false;}
  function edgeTracker(){let previous=new Set();return {reset(){previous.clear();},sample(g,ids){const next=new Set(ids.filter(i=>g.b(i)));const edges=new Set([...next].filter(i=>!previous.has(i)));previous=next;return i=>edges.has(i);}};}
  root.FredPad={pads,state,blocked,edgeTracker,zero};
})(window);
