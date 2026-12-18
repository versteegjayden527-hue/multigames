/* Shared progression and checkpoint mechanics, used by solo and room server. */
(function(root,factory){const u=factory();if(typeof module==="object"&&module.exports)module.exports=u;else root.UpgradeRules=u})(globalThis,function(){
 const MAX=3, descriptions={melk:"+2 sec schildduur per niveau",borg:"15% minder tondeuseschade per niveau",baat:"+12% snippermassa per niveau",jaad:"12% kortere brulcooldown per niveau",nogga:"Hoger springen en 10% kortere springcooldown per niveau",blaad:"Grotere magneet, ook passief",barg:"+7% snelheid en sneller boost herstellen per niveau",targ:"+20% gouden snippermassa per niveau",mika:"+8% snippermassa en grotere magneet per niveau",mico:"Groter brulbereik en minder boostverbruik"};
 const level=(b,id)=>Math.min(MAX,Math.max(0,b.upgrades?.[id]||0));
 const shield=(b,d)=>d+2*level(b,"melk");
 function apply(b,type,d){if(type==="shield")d=shield(b,d);b.effects[type]=Math.max(b.effects[type]||0,d);if(type==="shield")b.shield=Math.max(b.shield,d);if(type==="turbo")b.boost=100}
 function collect(b,m,storm){b.upgrades ||= {};const l=b.upgrades[m.id]=Math.min(MAX,level(b,m.id)+1);
 if(["shield","double","turbo","magnet"].includes(m.effect))apply(b,m.effect,m.duration);
 else if(m.effect==="roar")b.roarCD=0;
 else if(m.effect==="jump"){b.jumpCD=0;if(b.jump<.1)b.jumpV=12+level(b,"nogga")}
 else if(m.effect==="storm")storm(22+4*l);
 else if(m.effect==="combo"){apply(b,"magnet",m.duration);apply(b,"double",m.duration)}
 else if(m.effect==="super"){apply(b,"shield",m.duration);apply(b,"turbo",m.duration);b.roarCD=0}
 return "Lv. "+l+"/"+MAX+" · "+descriptions[m.id];
 }
 const food=(b,value)=>value*(b.effects.double>0?2:1)*(1+.12*level(b,"baat")+.08*level(b,"mika"))*(value===15?1+.2*level(b,"targ"):1);
 const speed=b=>1+.07*level(b,"barg"),regen=b=>1+.18*level(b,"barg"),drain=b=>1-.10*level(b,"mico"),damage=b=>1-.15*level(b,"borg");
 const jumpSpeed=b=>8.5+1.3*level(b,"nogga"),jumpCD=b=>1.35*(1-.10*level(b,"nogga")),roarCD=b=>6.5*(1-.12*level(b,"jaad")),roarRange=b=>2*level(b,"mico");
 const attraction=b=>b.effects.magnet>0?14+3*level(b,"blaad")+2*level(b,"mika"):level(b,"blaad")?2+2*level(b,"blaad"):0;
 function route(b,step=0,lap=0){let x,z;for(let i=0;i<20;i++){let a=Math.random()*Math.PI*2,d=32+Math.random()*18;x=Math.max(-120,Math.min(120,b.x+Math.cos(a)*d));z=Math.max(-120,Math.min(120,b.z+Math.sin(a)*d));if(Math.hypot(x-b.x,z-b.z)>25)break}if(Math.hypot(x-b.x,z-b.z)<25){x=b.x>0?b.x-40:b.x+40;z=Math.max(-120,Math.min(120,b.z))}return{x,z,r:4.5,step,lap}}
 function checkpoint(b,s){if(!b.route)b.route=route(b);let p=b.route;if(b.jump>2.5||Math.hypot(b.x-p.x,b.z-p.z)>p.r+Math.min(b.r,3))return null;s.checkpoints=(s.checkpoints||0)+1;let lap=p.step===2;if(lap)s.laps=(s.laps||0)+1;b.route=route(b,lap?0:p.step+1,p.lap+(lap?1:0));return {reward:lap?90:25,text:lap?"Parcours voltooid! +90 massa":"Checkpoint "+(p.step+1)+"/3 · +25 massa"}}
 function tasks(mode,rivals){return [["checkpoints","Raak 3 checkpoints",3],["brainCount","Vang 3 upgrades",3],["food","Verzamel 25 snippers",25],["roars","Brul 4 keer",4],["powers","Pak 3 power-ups",3],[rivals?"eaten":"jumps",rivals?"Verslind 2 rivalen":"Spring 10 keer",rivals?2:10],["laps","Voltooi 2 parcours",2],...(mode==="knal"?[["bounces","Raak 3 spring- of turbopads",3]]:[])]}
 function mission(b,s,mode,rivals){let list=tasks(mode,rivals),[key,text,target]=list[b.mission%list.length];return{key,text,target,value:s[key]||0,reward:40+Math.min(60,Math.floor(b.mission/list.length)*10)}}
 return{MAX,descriptions,level,apply,collect,food,speed,regen,drain,damage,jumpSpeed,jumpCD,roarCD,roarRange,attraction,route,checkpoint,mission};
});
