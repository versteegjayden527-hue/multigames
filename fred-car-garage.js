(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredCarGarage=v;})(typeof globalThis!=='undefined'?globalThis:this,()=>{
 const sites=[[-180,-20],[180,-100],[-20,180],[260,180]].map(([x,z])=>({x,z}));
 const upgrades={engine:{name:'Motor',base:150,desc:'Meer acceleratie en topsnelheid'},turbo:{name:'Turbo',base:150,desc:'Meer boostkracht'},tires:{name:'Banden',base:150,desc:'Meer grip'},brakes:{name:'Remmen',base:200,desc:'Kortere remweg'},armor:{name:'Pantser',base:250,desc:'Minder botsingsschade'}};
 const colors=['#4488ff','#e8222e','#f2c94c','#19b7a5','#6b36d9','#f2f2f2','#222831','#e78332'];
 function normalize(v={}){v=v&&typeof v==='object'?v:{};const out={};for(const k of Object.keys(upgrades))out[k]=Math.max(0,Math.min(3,Math.floor(Number(v[k])||0)));out.color=typeof v.color==='string'&&/^#[a-f0-9]{6}$/i.test(v.color)?v.color.toLowerCase():'';return out;}
 const price=(v,k)=>Object.hasOwn(upgrades,k)&&v[k]<3?upgrades[k].base*(v[k]+1):null;
 function purchase(v,k,balance){const cost=price(v,k);if(cost===null||!Number.isFinite(balance)||balance<cost)return null;v[k]++;return balance-cost;}
 const inside=p=>sites.find(s=>Math.abs(p.x-s.x)<=3.8&&Math.abs(p.z-s.z)<=4&&Math.abs(p.y-.72)<.5)||null;
 const near=p=>sites.find(s=>Math.abs(p.x-s.x)<11&&Math.abs(p.z-s.z)<13)||null;
 return {sites,upgrades,colors,normalize,price,purchase,inside,near};
});
