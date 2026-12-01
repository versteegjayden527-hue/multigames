(function(root){
'use strict';
const norm=s=>String(s??'').toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g,'');
function distance(a,b){const d=Array.from({length:a.length+1},(_,i)=>[i]);for(let j=0;j<=b.length;j++)d[0][j]=j;for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]!==b[j-1]));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])d[i][j]=Math.min(d[i][j],d[i-2][j-2]+1)}return d[a.length][b.length]}
function match(map,input){if(typeof input!=='string'||input.length>160)return null;const a=norm(input);if(!a)return null;const entries=Object.entries(map||{}).map(([answer,score])=>({answer,score,key:norm(answer)}));const exact=entries.find(x=>x.key===a);if(exact)return exact;if(a.length<3)return null;const prefixes=entries.filter(x=>x.key.startsWith(a)&&a.length/x.key.length>=0.45);if(prefixes.length===1)return prefixes[0];if(prefixes.length>1)return null;const limit=a.length>=10?3:a.length>=5?2:1;const near=entries.filter(x=>Math.abs(x.key.length-a.length)<=limit).map(x=>({...x,d:distance(a,x.key)})).filter(x=>x.d<=limit).sort((x,y)=>x.d-y.d);return near.length&&(!near[1]||near[0].d<near[1].d)?near[0]:null}
if(typeof module==='object'&&module.exports)module.exports=match;else root.krillionMatch=match;
})(typeof globalThis==='object'?globalThis:this);
