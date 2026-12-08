/* Deterministic, on-demand geometry. Same seed/layout for every room. */
(function(root,factory){const v=factory();if(typeof module==='object'&&module.exports)module.exports=v;else root.FredRegionsExpansion=v;})(typeof globalThis==='undefined'?this:globalThis,function(){
 const S=240,PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 function rng(i,j){let n=(Math.imul(i,374761393)^Math.imul(j,668265263)^0x4ca51d)>>>0;return()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296;};}
 const oldCenter=42+100*Math.sin(660/180),oldRoad=-.42+15;
 function oldEdge(x){const o=x-oldCenter;return oldRoad+(1-Math.exp(-((o/78)**2)))*(25+30*Math.sin(1920/103+o/173)**2+27*Math.cos(o/113-1920/181)**2);}
 function mainCenter(z){const t=z-1920;return oldCenter+48*Math.sin(t/190)*smooth(t/160);}
 function roadCenters(z){return [-1920,-960,0,960,1920].map((x,i)=>i===2?mainCenter(z):x+58*Math.sin((z-1920)/225+i*.8)*smooth((z-1920)/150));}
 function roadDistance(x,z){return Math.min(...roadCenters(z).map(c=>Math.abs(x-c)));}
 function mountainHeight(x,z){const t=z-1920,edgeWeight=1-smooth((Math.abs(x-oldCenter)-470)/60),edge=-.43+(oldEdge(x)+.43)*edgeWeight;const f=smooth(t/400),road=-.43+24+0.026*t+12*Math.sin(t/255)+6*Math.sin(t/145),dist=roadDistance(x,z);const hills=(1-Math.exp(-((dist/112)**2)))*(24+42*Math.sin(x/260+z/420)**2+45*Math.cos(x/370-z/260)**2+25*Math.sin(x/97+z/181)**2);return edge*(1-f)+(road+hills)*f;}
 function generate(i,j,kind,copy){const r=rng(i,j),x=i*S,z=j*S,v=[];let buildings=0,trees=0;
 function tri(a,b,c,mat){for(const p of [a,b,c])v.push(...p,0,0,mat);}
 function quad(a,b,c,d,mat){tri(a,b,c,mat);tri(a,c,d,mat);}
 function flat(x0,z0,x1,z1,y,mat){quad([x0,y,z0],[x1,y,z0],[x1,y,z1],[x0,y,z1],mat);}
 function box(cx,cz,w,d,y,h,mat,roof=mat){const a=[cx-w/2,y,cz-d/2],b=[cx+w/2,y,cz-d/2],c=[cx+w/2,y,cz+d/2],e=[cx-w/2,y,cz+d/2],A=[a[0],y+h,a[2]],B=[b[0],y+h,b[2]],C=[c[0],y+h,c[2]],E=[e[0],y+h,e[2]];for(const q of [[a,b,B,A],[b,c,C,B],[c,e,E,C],[e,a,A,E]])quad(...q,mat);quad(A,B,C,E,roof);}
 function house(cx,cz,w,d,h,style){const y=-.42,mat=[-14,-15,-17,-18,-13][Math.floor(r()*5)];box(cx,cz,w,d,y,h,mat,-16);buildings++;
 if(style===0){let a=[cx-w/2,y+h,cz-d/2],b=[cx+w/2,y+h,cz-d/2],c=[cx+w/2,y+h,cz+d/2],e=[cx-w/2,y+h,cz+d/2],f=[cx,y+h+2.6,cz-d/2],g=[cx,y+h+2.6,cz+d/2];tri(a,b,f,-19);tri(e,g,c,-19);quad(a,f,g,e,-19);quad(f,b,c,g,-19);}else if(h>15){box(cx,cz,w*.48,d*.56,y+h,2,-16,-13);}
 // Thin facade strips and windows; no obstruction on roads.
 const rows=Math.max(1,Math.floor(h/3));for(let n=0;n<rows;n++){const yy=y+1.4+n*2.7;if(yy+.7>y+h)break;for(const s of [-1,1]){const zz=cz+s*(d/2+.011);quad([cx-w*.32,yy,zz],[cx+w*.32,yy,zz],[cx+w*.32,yy+.72,zz],[cx-w*.32,yy+.72,zz],-20);const xx=cx+s*(w/2+.011);quad([xx,yy,cz-d*.32],[xx,yy,cz+d*.32],[xx,yy+.72,cz+d*.32],[xx,yy+.72,cz-d*.32],-20);}}
 }
 function pine(cx,cz,y,h){trees++;box(cx,cz,.42,.42,y-.1,h*.65,-21);for(let l=0;l<3;l++){const base=y+h*(.2+.20*l),rad=h*(.23-.045*l),tip=[cx,base+h*.48,cz];for(let a=0;a<6;a++){const a0=a*PI/3,a1=(a+1)*PI/3;tri([cx+rad*Math.cos(a0),base,cz+rad*Math.sin(a0)],[cx+rad*Math.cos(a1),base,cz+rad*Math.sin(a1)],tip,-30-l);}}}
 function roadGrid(){flat(x,z,x+S,z+S,-.43,kind==='city'?-11:-12);for(const xx of [x,x+S-11])flat(xx,z,xx+11,z+S,-.23,-10);for(const zz of [z,z+S-11])flat(x,zz,x+S,zz+11,-.23,-10);for(let n=18;n<225;n+=16){for(const xx of [x+.18,x+S-.36])flat(xx,z+n,xx+.18,z+n+6,-.215,-24);for(const zz of [z+.18,z+S-.36])flat(x+n,zz,x+n+6,zz+.18,-.215,-24);}}
 if(kind==='mountain'){
  const step=8;for(let a=0;a<S;a+=step)for(let b=0;b<S;b+=step){const xx=x+a,zz=z+b,dist=roadDistance(xx+4,zz+4),h=mountainHeight(xx+4,zz+4);const mat=dist<12?-10:dist<20?-18:h>135?-13:h>85?-32:-12;const pt=(u,w)=>[u,mountainHeight(u,w),w];quad(pt(xx,zz),pt(xx+step,zz),pt(xx+step,zz+step),pt(xx,zz+step),mat);}
  for(let n=0;n<36;n++){const xx=x+8+r()*224,zz=z+8+r()*224;if(roadDistance(xx,zz)<27)continue;const y=mountainHeight(xx,zz);if(r()<.12)box(xx,zz,3+r()*7,4+r()*5,y-.1,2+r()*4,-13);else pine(xx,zz,y,5+r()*8);}
 }else{
  roadGrid();
  if(kind==='city'){
   if(copy){for(const side of [19,221])for(let n=42;n<211;n+=42)house(x+side,z+n,7,23,5+r()*15,1);}
   else{ // Local street grid and four distinct blocks, with clear intersections.
    flat(x+110,z+11,x+130,z+229,-.23,-10);flat(x+11,z+110,x+229,z+130,-.23,-10);
    for(const xx of [x+11,x+225,x+106,x+130])flat(xx,z+11,xx+4,z+229,-.13,-11);
    for(const zz of [z+11,z+225,z+106,z+130])flat(x+15,zz,x+225,zz+4,-.13,-11);
    for(const bx of [x+18,x+138])for(const bz of [z+18,z+138]){const high=r()<.27;for(let a=0;a<2;a++)for(let b=0;b<2;b++){const cx=bx+20+a*42,cz=bz+20+b*42,w=16+r()*18,d=16+r()*18,h=high?12+r()*31:4+r()*6;house(cx,cz,w,d,h,high?1:Math.floor(r()*2));flat(cx-w*.48,cz+d*.5+1,cx+w*.48,Math.min(bz+88,cz+d*.5+6),-.21,-16);}}}
   for(const xx of [x+13,x+227])for(const zz of [z+23,z+80,z+160,z+217]){box(xx,zz,.28,.28,-.43,6,-17);box(xx,zz,1.3,.55,5.3,.20,-24);}
  }else{for(let n=0;n<42;n++){const xx=x+20+r()*200,zz=z+20+r()*200;pine(xx,zz,-.43,4+r()*9);}}
 }
 return {data:new Float32Array(v),buildings,trees};}
 return {generate,mountainHeight,mainCenter,roadCenters,roadDistance};
});
