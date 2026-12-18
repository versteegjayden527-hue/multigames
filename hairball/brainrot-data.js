/* Original absurd meme characters and gameplay effects. Shared by client and server. */
(function(root,factory){const data=factory();if(typeof module==="object"&&module.exports)module.exports=data;else root.BrainrotData=data})(typeof globalThis!=="undefined"?globalThis:this,function(){
 const characters=[
  {id:"melk",word:"MELK",name:"Melk Melkomaat",icon:"🥛",color:"#95dcff",rarity:"Gewoon",mass:22,effect:"shield",duration:7,desc:"Een melkpak met benen. Geeft je een schild.",line:"MELK! MELK! MELKOMAAAAAT!",voice:"Melk. Melk. Melk oh maat!",rate:1.04,pitch:1.07},
  {id:"borg",word:"BORG",name:"Borg Borgbunker",icon:"🤖",color:"#a8edbc",rarity:"Zeldzaam",mass:35,effect:"shield",duration:14,desc:"Een bunkerrobot met wiebelpoten. Lang schild.",line:"BORG BORG! BORG BUNKER!",voice:"Borg! Borg! Borg bunker!",rate:.91,pitch:.79},
  {id:"baat",word:"BAAT",name:"Baat Boterham",icon:"🥪",color:"#ffca79",rarity:"Gewoon",mass:20,effect:"double",duration:8,desc:"Een ontploffende boterham. Dubbele snippermassa.",line:"BAAT BAAT BAAT, BOTERHAM!",voice:"Baht, baht, baht! Butter ham!",rate:1.10,pitch:1.12},
  {id:"jaad",word:"JAAD",name:"Jaad Jaadwekker",icon:"⏰",color:"#ff91a9",rarity:"Zeldzaam",mass:30,effect:"roar",duration:0,desc:"Een schreeuwende wekker. Brul meteen opnieuw!",line:"JAAD JAAD! HET IS JAAD-UUR!",voice:"Yaad, yaad! Yaad hour!",rate:1.14,pitch:1.04},
  {id:"nogga",word:"NOGGA",name:"Nogga Noppenbol",icon:"🟣",color:"#d5a5ff",rarity:"Episch",mass:48,effect:"jump",duration:0,desc:"Een springende noppenbol. Extra sprongenergie.",line:"NOG-GA NOG-GA, NOP NOP!",voice:"Nog ga, nog ga, nop nop!",rate:.97,pitch:1.13},
  {id:"blaad",word:"BLAAD",name:"Blaad Blaadblazer",icon:"🍃",color:"#a8e971",rarity:"Gewoon",mass:22,effect:"magnet",duration:13,desc:"Een wandelend blad met een propeller. Trekt snippers aan.",line:"BLAAAD! BLAAAD! BLAZEN MAAR!",voice:"Blaad, blaaad! Blaaze maar!",rate:1.01,pitch:1.06},
  {id:"barg",word:"BARG",name:"Barg Brombig",icon:"🐽",color:"#ff9d8c",rarity:"Zeldzaam",mass:32,effect:"turbo",duration:12,desc:"Een big op wieltjes. Razendsnel bewegen.",line:"BARG BARG, BROOM BROOM!",voice:"Barg, barg, broom broom!",rate:1.09,pitch:.90},
  {id:"targ",word:"TARG",name:"Targ Telescoop",icon:"🔭",color:"#ffe89b",rarity:"Episch",mass:55,effect:"storm",duration:0,desc:"Een telescoop met ogen. Laat gouden snippers rondom je verschijnen.",line:"TARG TARG! TARG NAAR DE MAAN!",voice:"Targ! Targ! Targ to the moon!",rate:.92,pitch:.94},
  {id:"mika",word:"MIKA",name:"Mika Mikamagneet",icon:"🧲",color:"#70f2df",rarity:"Zeldzaam",mass:35,effect:"combo",duration:10,desc:"Een magnetisch monster. Magneet én dubbele massa.",line:"MIKA MIKA MIKAMAGNEET!",voice:"Meeka, meeka, meeka magnet!",rate:1.15,pitch:1.18},
  {id:"mico",word:"MICO",name:"Mico Micromonster",icon:"🎙️",color:"#fbc9ff",rarity:"Legendarisch",mass:80,effect:"super",duration:9,desc:"Een levende microfoon. Schild, turbo en een gratis brul.",line:"MICO MICO MICO! MICROFOOOON!",voice:"Meeco, meeco, meeco! Micro phone!",rate:.87,pitch:.83}
 ];
 const byId=Object.fromEntries(characters.map(c=>[c.id,c]));
 return {characters,byId,defaultId:"melk"};
});
