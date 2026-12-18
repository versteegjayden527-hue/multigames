/* Shared physics for the original Knalchaos mode. No client-authoritative scores. */
(function(root,factory){const v=factory();if(typeof module==="object"&&module.exports)module.exports=v;else root.MadnessRules=v})(globalThis,function(){
 const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
 const events=[
  {id:"milk",name:"MELKGLIJBAAN",desc:"Iedereen glijdt als boter.",traction:4.2,drag:1.75,gravity:19,speed:1.08,force:1},
  {id:"moon",name:"MAANMELK",desc:"Spring absurd hoog!",traction:11,drag:2.6,gravity:9,speed:1,force:1},
  {id:"borg",name:"BORG-BONK",desc:"Knockback is extra hard.",traction:11,drag:2.2,gravity:19,speed:1,force:1.55},
  {id:"baat",name:"BAAT-TURBO",desc:"Snelle ballen en volle boost.",traction:11,drag:2.7,gravity:19,speed:1.4,force:1}
 ];
 const normal={id:"normal",name:"Knalchaos",desc:"Boost tegen rivalen en gebruik de springkussens.",traction:11,drag:2.8,gravity:19,speed:1,force:1};
 const classic={...normal,drag:3.8};
 function modifier(mode,time){if(mode!=="knal")return classic;if(time<10)return {...normal,left:10-time};let n=Math.floor((time-10)/22),t=(time-10)%22;return t<13?{...events[n%events.length],left:13-t}:{...normal,left:22-t}}
 const pads=[];for(let ring=0;ring<2;ring++){const n=ring===0?8:12,r=ring===0?22:78;for(let i=0;i<n;i++){let a=Math.PI*2*i/n+ring*.24;pads.push({x:Math.cos(a)*r,z:Math.sin(a)*r,r:4.2,type:i%3===0?"boost":"bounce",a})}}
 function kick(target,x,z,magnitude,launch){target.kx=clamp((target.kx||0)+x*magnitude,-95,95);target.kz=clamp((target.kz||0)+z*magnitude,-95,95);target.jumpV=Math.max(target.jumpV||0,launch);target.stun=Math.max(target.stun||0,.25)}
 function contact(a,b,time,mod){if(!a.alive||!b.alive||Math.abs(a.jump-b.jump)>2.1)return null;let dx=b.x-a.x,dz=b.z-a.z,d=Math.hypot(dx,dz);if(d<.001||d>a.r+b.r+.45||time<(a.bonkUntil||0)||time<(b.bonkUntil||0))return null;dx/=d;dz/=d;let sa=a.vx*dx+a.vz*dz,sb=-b.vx*dx-b.vz*dz;let att=sa>=sb?a:b,tar=att===a?b:a,drive=Math.max(sa,sb),nx=att===a?dx:-dx,nz=att===a?dz:-dz;
 if(!att.charging||drive<7.8||tar.shield>0)return null;
 let f=clamp(35+drive*.85+Math.log2(Math.max(.25,att.m/tar.m))*6,34,58)*mod.force;
 kick(tar,nx,nz,f,mod.id==="moon"?12:7.8);tar.shield=Math.max(tar.shield,.6);kick(att,-nx,-nz,8,2.4);a.bonkUntil=b.bonkUntil=time+1.15;att.speech="BONK!";att.speechTime=1.5;tar.speech="MIJN KAPSEL!";tar.speechTime=1.5;return {att,tar,x:(a.x+b.x)/2,z:(a.z+b.z)/2};
 }
 function pad(b,time,mod){if(!b.alive||b.jump>1||time<(b.padUntil||0))return null;for(let p of pads){if(Math.hypot(b.x-p.x,b.z-p.z)>p.r+b.r*.30)continue;b.padUntil=time+2.1;if(p.type==="bounce"){b.jumpV=Math.max(b.jumpV||0,mod.id==="moon"?18:15);b.jumpCD=0;b.speech="BOING!";b.speechTime=1.3}else{let a=Math.hypot(b.vx,b.vz)>.5?Math.atan2(b.vx,b.vz):b.face||0;kick(b,Math.sin(a),Math.cos(a),30*mod.force,4);b.boost=100;b.speech="TURBO-MELK!";b.speechTime=1.6}return p}return null}
 function wall(b,limit,nextX,nextZ){let edge=limit-b.r;if(Math.abs(nextX)>edge&&Math.abs(b.kx)>8){b.kx*=-.7;b.vx*=-.35}if(Math.abs(nextZ)>edge&&Math.abs(b.kz)>8){b.kz*=-.7;b.vz*=-.35}}
 function roarForce(base,mod){return base*1.9*mod.force}
 return {modifier,pads,contact,pad,wall,kick,roarForce};
});
