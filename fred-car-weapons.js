(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredCarWeapons=v;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const weapons={pistol:{name:'Pistool',price:250,ammo:36,pack:18,ammoPrice:40,delay:420,range:24,damage:20},smg:{name:'SMG',price:650,ammo:90,pack:45,ammoPrice:75,delay:180,range:20,damage:12},rifle:{name:'Geweer',price:1100,ammo:60,pack:30,ammoPrice:90,delay:300,range:35,damage:25}};
 const shops=[[20,-220],[220,-60],[-220,100],[-60,220]].map(([x,z])=>({x,z:z-7,cx:x,cz:z}));
 const nearShop=p=>shops.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<4&&Math.abs(p.y)<1.5);
 function targetFor(a,poses,weapon,yaw,now){const f={x:Math.sin(yaw),z:Math.cos(yaw)};let best=null,dist=weapons[weapon].range;for(const b of poses){if(b.id===a.id||b.driving||now-b.at>500||Math.abs(b.y-a.y)>1.3)continue;const dx=b.x-a.x,dz=b.z-a.z,t=dx*f.x+dz*f.z;if(t>.1&&t<dist&&Math.abs(dx*f.z-dz*f.x)<.65){best=b;dist=t;}}return best;}
 return {weapons,shops,nearShop,targetFor};
});
