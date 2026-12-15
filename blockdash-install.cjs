'use strict';
// Optional Codespaces helper. Patches only the Party registration.
// No git commands, network, deployment, dependency installs or server start.
const fs=require('node:fs'),path=require('node:path');
const {spawnSync}=require('node:child_process');
const args=process.argv.slice(2);
const check=args.includes('--check'), root=path.resolve(args.find(a=>!a.startsWith('--'))||'.');
const file=path.join(root,'server.js');
const hook='require("./blockdash-party.cjs")(io);';
try {
  const pkg=JSON.parse(fs.readFileSync(path.join(root,'package.json'),'utf8'));
  if(!Object.hasOwn(pkg.dependencies||{},'socket.io'))throw new Error('Socket.IO staat niet in package.json. Verkeerde map?');
  if(!fs.lstatSync(file).isFile())throw new Error('server.js is geen normaal bestand.');
  const raw=fs.readFileSync(file,'utf8');
  const wrapped=/^\s*require\(["']\.\/blockdash-party\.cjs["']\)\(io\);?\s*$/m;
  if(wrapped.test(raw)){
    console.log('Party staat al geregistreerd. server.js niet gewijzigd.');
  } else {
    if(/blockdash-party\.cjs/.test(raw))throw new Error('Aangepaste Party-koppeling gevonden. Niets gewijzigd; controleer de handleiding.');
    if(!/^\s*(?:const|let)\s+io\s*=\s*new\s+Server\s*\(/m.test(raw))throw new Error('Socket.IO-start niet herkend. Niets gewijzigd.');
    const matches=[...raw.matchAll(/^server\.listen\(/gm)];
    if(matches.length!==1)throw new Error('server.listen niet eenduidig gevonden. Niets gewijzigd.');
    for(const f of ['blockdash.html','blockdash.js','blockdash-course.js','blockdash-party.cjs'])
      if(!fs.statSync(path.join(root,f)).isFile())throw new Error('Spelbestand ontbreekt: '+f);
    if(check)console.log('Party-regel ontbreekt. Zonder --check wordt precies één regel toegevoegd.');
    else {
      const i=matches[0].index, linebreak=raw.includes('\r\n')?'\r\n':'\n';
      const next=raw.slice(0,i)+hook+linebreak+raw.slice(i);
      if(spawnSync(process.execPath,['--check','--input-type=commonjs'],{input:next}).status!==0)
        throw new Error('De aangepaste server heeft een syntaxfout; niets gewijzigd.');
      const tmp=path.join(root,'.blockdash-server-'+process.pid+'.tmp');
      try{
        fs.writeFileSync(tmp,next,{flag:'wx',mode:fs.statSync(file).mode&0o777});
        // Refuse to overwrite edits that happened during the check.
        if(fs.readFileSync(file,'utf8')!==raw)throw new Error('server.js is ondertussen gewijzigd; niets overschreven.');
        fs.renameSync(tmp,file);
      }finally{if(fs.existsSync(tmp))fs.unlinkSync(tmp);}
      console.log('Eén Party-regel toegevoegd. Controleer en commit samen met de vier spelbestanden.');
    }
  }
}catch(e){console.error(e.message);process.exitCode=1;}
