'use strict';
(function(root){
 const enc=new TextEncoder(), limit=2*1024*1024;
 function validPath(p){return typeof p==='string'&&p.length<=180&&/^[\w.-]+(?:\/[\w.-]+)*$/.test(p)&&p.split('/').every(x=>x!=='.'&&x!=='..'&&!x.startsWith('.'))&&!/^(?:node_modules|\.git)\//i.test(p)&&!/(?:^|\/)(?:\.env|id_rsa)(?:\.|$)/i.test(p)}
 function parse(text){
  const files=Object.create(null);let bytes=0;
  for(const m of text.matchAll(/^```([^\r\n]*)\r?\n([\s\S]*?)^\s*```[ \t]*$/gm)){
   const h=m[1].trim();let path=h.match(/^(?:[\w+-]+\s+)?(?:file|bestand)\s*[:=]\s*(\S+)$/i)?.[1];
   if(!path&&/^html$/i.test(h)&&/<!doctype html|<html\b/i.test(m[2]))path='index.html';
   if(!path)continue;if(!validPath(path))throw Error('Ongeldige bestandsnaam: '+path);
   if(Object.hasOwn(files,path))throw Error('Dubbel bestand: '+path);
   bytes+=enc.encode(m[2]).length;if(bytes>limit||Object.keys(files).length>=100)throw Error('Projectupdate is te groot.');
   files[path]=m[2];
  }return files
 }
 function merge(old,patch){const out=Object.assign(Object.create(null),old,patch);if(Object.keys(out).length>100||Object.entries(out).reduce((n,[p,v])=>n+enc.encode(v).length,0)>limit)throw Error('Projectlimiet: 100 bestanden en 2 MB tekst.');return out}
 const table=Uint32Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0});
 function crc(b){let c=0xffffffff;for(const x of b)c=table[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0}
 function zip(files){
  const chunks=[],central=[];let offset=0,cdSize=0;
  const header=(n)=>{const a=new Uint8Array(n),d=new DataView(a.buffer);return {a,w:(o,v)=>d.setUint16(o,v,true),l:(o,v)=>d.setUint32(o,v,true)}};
  for(const [path,content] of Object.entries(files)){
   if(!validPath(path))throw Error('Onveilige ZIP-bestandsnaam');const name=enc.encode(path),data=enc.encode(content),sum=crc(data),h=header(30),c=header(46);
   h.l(0,0x04034b50);h.w(4,20);h.w(6,0x800);h.w(12,33);h.l(14,sum);h.l(18,data.length);h.l(22,data.length);h.w(26,name.length);
   c.l(0,0x02014b50);c.w(4,20);c.w(6,20);c.w(8,0x800);c.w(14,33);c.l(16,sum);c.l(20,data.length);c.l(24,data.length);c.w(28,name.length);c.l(42,offset);
   chunks.push(h.a,name,data);central.push(c.a,name);offset+=30+name.length+data.length;cdSize+=46+name.length;
  }
  const end=header(22),n=Object.keys(files).length;end.l(0,0x06054b50);end.w(8,n);end.w(10,n);end.l(12,cdSize);end.l(16,offset);
  return new Blob([...chunks,...central,end.a],{type:'application/zip'})
 }
 function resolve(from,relative){if(!relative||/^(?:[a-z]+:|\/|#)/i.test(relative))return null;const arr=from.split('/').slice(0,-1);for(const p of relative.split(/[?#]/)[0].split('/')){if(!p||p==='.')continue;if(p==='..'){if(!arr.length)return null;arr.pop()}else arr.push(p)}return arr.join('/')}
 function preview(files,entry){
  if(!Object.hasOwn(files,entry))throw Error('HTML-bestand ontbreekt.');
  const doc=new DOMParser().parseFromString(files[entry],'text/html'),warnings=[];
  doc.querySelectorAll('base,meta[http-equiv],iframe,object,embed').forEach(e=>e.remove());
  for(const e of doc.querySelectorAll('script[src],link[rel="stylesheet"]')){
   const isScript=e.tagName==='SCRIPT',src=e.getAttribute(isScript?'src':'href'),key=resolve(entry,src);
   if(key&&Object.hasOwn(files,key)&&(!isScript||e.type!=='module')){
    const replacement=doc.createElement(isScript?'script':'style');
    if(isScript){replacement.textContent=files[key].replace(/<\/script/gi,'<\\/script');if(e.type)replacement.type=e.type;}
    else replacement.textContent=files[key].replace(/<\/style/gi,'<\\/style');
    if(isScript&&e.defer){e.remove();doc.body.append(replacement)}else e.replaceWith(replacement)
   }else{warnings.push('Niet geladen: '+src);e.remove()}
  }
  doc.querySelectorAll('script[type="module"]').forEach(e=>{warnings.push('ES-modules vereisen een echte webserver.');e.remove()});
  const csp=doc.createElement('meta');csp.httpEquiv='Content-Security-Policy';csp.content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'; object-src 'none'; frame-src 'none'";doc.head.prepend(csp);
  return {html:'<!doctype html>'+doc.documentElement.outerHTML,warnings}
 }
 const api={validPath,parse,merge,zip,preview,resolve};if(typeof module!=='undefined')module.exports=api;else root.FredProject=api;
})(globalThis);
