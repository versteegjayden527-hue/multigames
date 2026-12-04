// Damage per hit at close range. Ranged entries optionally specify body/critical
// damage at maximum range. Distances are expressed in arena units.
(() => {
 const rows = [
 // id, name, body, crit, shot interval, projectiles, magazine, reserve, reload, far body, far crit, near, far
 [0,'Handgun',12,15,.13,1,13,91,1.06,6,6,14,35],
 [1,'Wildcat',9,12,.06,1,30,120,.78,6,6,11,32],
 [2,'Assault Rifle',12,15,.1,1,20,100,1.56,6,6,14,56],
 [3,'Shotgun',8,12,.70,10,7,35,2.4,4.5,4.5,2.8,14],
 [4,'Sniper',50,150,1.5,1,4,12,1.8],
 [5,'Revolver',30,40,.4,1,6,36,1.8,15,15,14,42],
 [6,'Knife',40,150,.6],[8,'Medkit',0,0,1],[9,'Riot Shield',25,25,.7],[10,'Scythe',35,35,.7],[11,'War Horn',0,0,1],
 [32,'Flamethrower',8.5,8.5,.15],[33,'Paintball Gun',22,22,.15,1,16,48,2.4],
 [34,'Energy Rifle',20,60,.30],[35,'Exogun',10,20,.28,1,6,28,.65,2,4,16.8,78.4],
 [36,'Shorty',7.5,11.2,.12,10,2,18,1.70,4.5,4.5,2.8,14],
 [37,'Uzi',8,10,.07,1,27,108,1.5,4,4,9,28],[38,'Daggers',20,40,.60,1,2,60,.15],
 [39,'Energy Pistols',2.1,2.625,.03],[40,'Fists',30,30,.35],[41,'Katana',45,45,.7],
 [42,'Chainsaw',60,60,.60],[43,'Battle Axe',55,55,.7],[44,'Spear',15,15,.50],[45,'Trowel',50,50,.60],
 [46,'Jump Pad',0,0,1],[47,'Satchel',25,50,.5],[48,'Bow',30,60,.25,1,1,30,.19],
 [49,'Crossbow',37.5,75,1,1,1,20,1.15],[50,'RPG',50,100,.25,1,1,17,1.04],
 [51,'Grenade Launcher',45,90,.6,1,6,24,2.5],[52,'Minigun',8,10,.05,1,300,0,0,5,5,14,56],
 [53,'Burst Rifle',20,25,.06,1,12,60,1.60,10,10,14,56],[54,'Distortion',7,7,.4,5,45,0,0],
 [55,'Warper',0,0,.25],[56,'Flare Gun',5,5,.25,1,1,2,.77],[57,'Spray',8,10,.5,1,30,90,1.3,4,4,8,28],
 [58,'Gunblade',45,55,.75,1,12,0,0],[59,'Maul',75,75,1],[60,'Warpstone',0,0,1],
 [61,'Grappler',0,0,1],[62,'Holodome',0,0,1],[63,'Freeze Ray',0,0,1],[64,'Grenade',75,75,1],
 [65,'Flashbang',1,2,1],[66,'Subspace Tripmine',150,150,1],[67,'Molotov',10,10,1],[68,'Smoke Grenade',1,2,1],
 [69,'Permafrost',14,17.5,.08,1,24,72,1.9,7,7,11.2,28],[70,'Slingshot',8,12,.1,1,99,0,0]
 ];
 const weapons = {};
 for(const [id,name,body,critical,interval,pellets=1,mag,res,reload,farBody=body,farCritical=critical,near=0,far=1] of rows){
  weapons[id]={name,body,critical,interval,pellets,mag,res,reload,farBody,farCritical,near,far};
 }
 function damage(id,critical,distance,charge=0){
  const w=weapons[id],t=Math.max(0,Math.min(1,(distance-w.near)/(w.far-w.near)));
  const start=critical?w.critical:w.body,end=critical?w.farCritical:w.farBody;
  return (start+(end-start)*t)*(id===48?[1,1.25,1.5,2][Math.max(0,Math.min(3,charge|0))]:1);
 }
 function behind(a,b){return (a.x-b.x)*Math.sin(b.yaw)+(a.z-b.z)*Math.cos(b.yaw)>.5*Math.hypot(a.x-b.x,a.z-b.z);}
 const rules={maxHP:150,weapons,damage,behind};
 if(typeof module==='object'&&module.exports)module.exports=rules;
 else window.FredShooterRules=rules;
})();
