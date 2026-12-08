#!/usr/bin/env python3
"""Apply targeted edits to your existing index.html/server.js; no other game replacement."""
from pathlib import Path
import re, json, shutil, sys
root=Path.cwd(); index=root/'index.html'; server=root/'server.js'
def stop(s): raise SystemExit('STOP: '+s+' Er is niets aan index.html of server.js gewijzigd.')
if not index.is_file() or not server.is_file(): stop('Open de hoofdmap /workspaces/multigames.')
try:
    m=json.loads((root/'regions/manifest.json').read_text()); assert len(m['spawns'])==5
    for k,v in m['tiles'].items(): assert (root/'regions'/f'{k}.bin').stat().st_size==v['n']*72, k
    for i in range(m['atlases']): assert (root/'regions'/f'atlas{i}.webp').stat().st_size>0
    for p in ['regions.html','regions/map.png','regions/start.js','regions/drive.js','regions/physics.js','fred-regions-online.cjs']: assert (root/p).stat().st_size>0,p
except (OSError,ValueError,AssertionError,KeyError) as e: stop(f'Kaart of updatebestanden ontbreken: {e}.')
s=index.read_text(encoding='utf-8'); sv=server.read_text(encoding='utf-8')
if 'FRED_REGIONS_MP_LAZY_V1' in s:
    if 'fred-regions-online.cjs' not in sv or not (root/'fred-classic-lazy.js').is_file(): stop('Onvolledige eerdere installatie.')
    print('Klaar: update al geïnstalleerd.'); sys.exit(0)
# Support the previously patched page and original car menu. Do not replace unrelated games.
button=r'(<button\b[^>]*\bid=[\"\']play[\"\'][^>]*>)(.*?)(</button>)'
if len(re.findall(button,s,flags=re.S))!=1: stop('Play-knop niet eenduidig gevonden.')
if not re.search(r'\bid=[\"\']playClassic[\"\']',s):
    s=re.sub(button,lambda m:m[1]+'PLAY · Stad &amp; bos'+m[3]+' <button id="playClassic" type="button">Klassiek · missies / rooms</button>',s,count=1,flags=re.S)
else:
    s=re.sub(button,lambda m:m[1]+'PLAY · Stad &amp; bos'+m[3],s,count=1,flags=re.S)
    s=re.sub(r'(<button\b[^>]*\bid=[\"\']playClassic[\"\'][^>]*>).*?(</button>)',r'\1Klassiek · missies / rooms\2',s,count=1,flags=re.S)
s=re.sub(r'<p[^>]*>Play opent de 3D-stad en het bos \(solo\)\..*?</p>','<p style="font-size:12px">Play: solo of online in de stad en het bos. Klassiek: oude wereld en missies.</p>',s,count=1,flags=re.S)
s=re.sub(r'<a\b[^>]*\bhref=[\"\'](?:\./|/)?regions\.html[\"\'][^>]*>.*?</a>','',s,flags=re.S|re.I)
# The classic script is identifiable by both anchors. Extract it verbatim except for the entry points.
blocks=[b for b in re.finditer(r'<script(?:\s[^>]*)?>(.*?)</script>',s,re.S|re.I) if "const errorBox=document.getElementById('error');" in b[1] and 'function startGame(two' in b[1]]
if len(blocks)!=1: stop('Klassieke gamecode wijkt af. Stuur index.html op.')
b=blocks[0]; classic=b[1]
# Remove old default button event and insert classic event only when needed.
patterns=[r"/\* FRED_REGIONS_DEFAULT_PLAY_V1 \*/\s*document\.getElementById\('play'\)\.addEventListener\('click',\(\)=>\{if\(carRoomPoliceOff===null\)location\.assign\('\./regions\.html'\);\}\);",r"document\.getElementById\('play'\)\.addEventListener\('click',\s*\(\)\s*=>\s*startGame\(false\)\s*\);"]
count=0
for pat in patterns:
    classic,n=re.subn(pat,'',classic,count=1);count+=n
if count!=1: stop('Play-handler wijkt af.')
if "document.getElementById('playClassic').addEventListener" not in classic:
    marker="document.getElementById('play2').addEventListener"
    if classic.count(marker)!=1: stop('Splitscreen-handler wijkt af.')
    classic=classic.replace(marker,"document.getElementById('playClassic').addEventListener('click',()=>startGame(false));\n"+marker,1)
if "document.getElementById('playClassic').disabled=inRoom;" not in classic:
    marker="document.getElementById('play').disabled=inRoom;"
    if classic.count(marker)!=1: stop('Room-besturing wijkt af.')
    classic=classic.replace(marker,marker+"document.getElementById('playClassic').disabled=inRoom;",1)
# Room setup previously ran on window load; now it runs after the lazily loaded IIFE has finished.
pat=r"window\.addEventListener\('load',\(\)=>\{if\(window\.io\)setupSideRoom\('car',"
classic,n=re.subn(pat,"queueMicrotask(()=>{if(window.io)setupSideRoom('car',",classic,count=1)
if n!=1: stop('Initialisatie van klassieke rooms wijkt af.')
# Preserve all existing dependencies; Three.js is also shared by Shooters.
loader='''<script>/* FRED_REGIONS_MP_LAZY_V1 */
(()=>{const play=document.getElementById('play'),classic=document.getElementById('playClassic'),split=document.getElementById('play2');let loading=false,loaded=false;
play.addEventListener('click',()=>{try{sessionStorage.setItem('fredRegionsName',window.fredPlayerName||'');}catch(_){}location.assign('./regions.html');});
function load(e){if(loaded)return;e.preventDefault();e.stopImmediatePropagation();if(loading)return;loading=true;classic.disabled=split.disabled=true;const original=classic.textContent;classic.textContent='Klassieke wereld laden…';const js=document.createElement('script');js.src='fred-classic-lazy.js?v=mp1';js.onload=()=>{loaded=true;loading=false;classic.disabled=split.disabled=false;classic.textContent='Start klassiek · rooms hieronder';classic.removeEventListener('click',load,true);split.removeEventListener('click',load,true);};js.onerror=()=>{loading=false;classic.disabled=split.disabled=false;classic.textContent=original;alert('Klassieke gamecode kon niet worden geladen. Probeer opnieuw.');};document.head.appendChild(js);}
classic.addEventListener('click',load,true);split.addEventListener('click',load,true);
})();</script>'''
s=s[:b.start()]+loader+s[b.end():]
if 'fred-regions-online.cjs' not in sv:
    pat=r'^([ \t]*app\.use\(express\.static\(__dirname[^\n]*\);)'
    sv,n=re.subn(pat,lambda m:'require("./fred-regions-online.cjs")(io,app,__dirname);\n'+m[1],sv,count=1,flags=re.M)
    if n!=1: stop('Serverroute wijkt af. Stuur server.js op.')
# Keep a local backup, don't include it in git add.
for p in (index,server):
    bak=p.with_name(p.name+'.voor-regions-mp.bak')
    if not bak.exists(): shutil.copy2(p,bak)
(root/'fred-classic-lazy.js').write_text(classic,encoding='utf-8')
index.write_text(s,encoding='utf-8');server.write_text(sv,encoding='utf-8')
print('Klaar: Play = stad/bos solo of online; klassieke wereld laadt pas na aanklikken.')
print('Upload index.html, server.js, fred-classic-lazy.js, fred-regions-online.cjs, regions.html en regions/ naar GitHub.')
