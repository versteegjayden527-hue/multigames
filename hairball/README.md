# Hairball Arena — Multiplayer zonder Render
Dit is een complete vervanging van uitsluitend de map hairball/ in de bestaande Fred's Madness repository. De vorige Upgrade Rush-update (10 upgrades, 3 levels, checkpoints, opdrachten en stemstudio) blijft behouden.

## Installatie
1. Pak de ZIP uit en upload de map hairball/ naar de root van je GitHub-repository multigames. Vervang de bestaande Hairball-bestanden. Bewaar alle andere games en root-bestanden.
2. Gebruik de bestaande GitHub Pages (HTTPS) website. Open /hairball/ via je website. Als je nog via Render speelt, kan dat ook: de bestaande route.cjs levert de nieuwe browserbestanden, maar Hairball heeft geen eigen backend meer nodig.
3. Beide spelers moeten dezelfde nieuwe versie openen (eventueel Ctrl+F5).
4. Typ je naam, kies Online spelen > Kamer maken. Deel de 6-tekenscode of kopieer hem tijdens het spelen. Een vriend gaat naar Online spelen en voert de code in.
5. Speel samen (maximaal 6 spelers). De host moet zijn spel geopend houden, bij voorkeur op de voorgrond.

## Hoe de verbinding werkt
De browser van de maker voert de volledige gedeelde spelwereld uit. Andere spelers sturen besturing; massa, bots, upgrades, checkpoints en gebeurtenissen worden door de host gesynchroniseerd. De gratis PeerJS Cloud verzorgt WebRTC-signaling; er is geen Render backend voor Hairball nodig. Bij strikte routers of firewalls kan een directe verbinding mislukken. Er is geen betaalde TURN relay toegevoegd. Probeer dan een ander netwerk. Er is geen wereldwijde kamerzoeklijst: join via code. Wanneer de host weggaat, eindigt de kamer. Er is geen hostmigratie.
PeerJS client 1.5.5 wordt bij Online spelen geladen vanaf jsDelivr of unpkg. Internet is vereist. De overige onderdelen werken lokaal zonder deze verbinding.
De stemstudio bewaart eigen stemmen lokaal; delen in een kamer blijft optioneel. De oude aangeleverde stille opnames zijn niet ingebouwd.

## Controles
- Solo-spel, upgrades, checkpoints blijven aanwezig.
- Test `node hairball/tests/p2p-test.cjs` vanuit uitgepakte ZIP: drie onafhankelijke browser-JavaScript-contexten met een gesimuleerde PeerJS-verbinding; deelt wereld, beweging, levels, voice bestanden en lifecycle.
- Echte WebRTC-verbinding tussen apparaten is niet getest in deze omgeving.
