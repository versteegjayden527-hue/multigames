#!/usr/bin/env python3
"""Apply the Madness main Play change without replacing unrelated games or code."""
from pathlib import Path
import re, json, shutil

root = Path.cwd()
path = root / 'index.html'
if not path.is_file():
    raise SystemExit('Open eerst de hoofdmap van multigames (waar index.html staat).')
# Verify the complete map before changing the existing main menu.
try:
    manifest = json.loads((root / 'regions/manifest.json').read_text())
    assert (root / 'regions.html').is_file()
    for file in ('drive.js','physics.js','map.png'):
        assert (root/'regions'/file).stat().st_size > 0, file
    for i in range(manifest['atlases']):
        assert (root/'regions'/f'atlas{i}.png').stat().st_size > 0, i
    for key, info in manifest['tiles'].items():
        assert (root/'regions'/f'{key}.bin').stat().st_size == info['n']*18*4, key
except (OSError, ValueError, KeyError, AssertionError) as e:
    raise SystemExit(f'Kaart niet compleet: {e}. Pak eerst de volledige herstel-ZIP uit.')
text = path.read_text(encoding='utf-8')
if 'FRED_REGIONS_DEFAULT_PLAY_V1' in text:
    print('De Play-fix is al geïnstalleerd; alle kaartbestanden zijn aanwezig.')
    raise SystemExit(0)
# Match only the known car game button, its own event and its own room state.
button = r'(<button\b[^>]*\bid=[\"\']play[\"\'][^>]*>)(.*?)(</button>)'
handler = r"document\.getElementById\(['\"]play['\"]\)\.addEventListener\(['\"]click['\"],\s*\(\)\s*=>\s*startGame\(false\)\s*\);"
room = r"(document\.getElementById\(['\"]play['\"]\)\.disabled\s*=\s*inRoom\s*;)"
for pattern in (button, handler, room):
    if len(re.findall(pattern, text, flags=re.S)) != 1:
        raise SystemExit('Afwijkende index.html gevonden. Niets aan index.html gewijzigd. Stuur dit bestand aan ChatGPT.')
if re.search(r'\bid=[\"\']playClassic[\"\']', text):
    raise SystemExit('playClassic bestaat al. Niets aan index.html gewijzigd.')
# Remove the redundant American Regions link, not the Liberty or split-screen links.
text = re.sub(r'<a\b[^>]*\bhref=[\"\'](?:\./|/)?regions\.html[\"\'][^>]*>.*?</a>', '', text, flags=re.S|re.I)
text = re.sub(button, lambda m: m[1]+'PLAY · Stad &amp; bos'+m[3]+' <button id="playClassic" type="button" style="background:#245a82;color:white">Klassiek · missies</button>', text, count=1, flags=re.S)
text = re.sub(handler, "/* FRED_REGIONS_DEFAULT_PLAY_V1 */\ndocument.getElementById('play').addEventListener('click',()=>{if(carRoomPoliceOff===null)location.assign('./regions.html');});\ndocument.getElementById('playClassic').addEventListener('click',()=>startGame(false));", text, count=1)
text = re.sub(room, lambda m: m[1]+"document.getElementById('playClassic').disabled=inRoom;", text, count=1)
# Add an explanation next to the newly introduced button, without changing rooms.
text = text.replace('Klassiek · missies</button>', 'Klassiek · missies</button><p style="font-size:12px">Play opent de 3D-stad en het bos (solo). Gebruik Klassiek of de online rooms voor missies en multiplayer. De politie-instelling geldt voor Klassiek en rooms.</p>', 1)
backup = root / 'index.html.voor-regions-fix.bak'
if not backup.exists(): shutil.copy2(path,backup)
path.write_text(text, encoding='utf-8')
print('Klaar: Play opent de stad en het bos. Klassiek en multiplayer blijven beschikbaar.')
print('Veiligheidskopie: index.html.voor-regions-fix.bak (niet uploaden naar GitHub).')
