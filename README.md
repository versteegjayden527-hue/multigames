# Fred's Madness – Online Multiplayer

Deze map bevat de aangepaste game en de Node.js-server voor online Shooters.

## Wat zit erin?
- Privékamers met een code
- Openbare kamers en snel deelnemen
- Maximaal 4 spelers per kamer
- Host kan een potje starten
- Realtime synchronisatie van spelers, posities, wapens, schade en score
- Bestaande singleplayer, lokale splitscreen en andere Fred's Madness-spellen blijven beschikbaar

## Lokaal testen
1. Installeer Node.js 20 of nieuwer.
2. Open een terminal in deze map.
3. Voer uit:
   ```bash
   npm install
   npm start
   ```
4. Open `http://localhost:3000` in Chrome of Edge.
5. Open dezelfde URL op een tweede computer in hetzelfde netwerk, of gebruik een publieke hosting-URL.
6. In Shooters maak je een privékamer of openbare kamer aan. Je vriend voert de code in of kiest de openbare kamer. De host klikt op **START ONLINE POTJE**.

## Online publiceren
Upload deze volledige map naar een Node.js-host die WebSockets ondersteunt (bijvoorbeeld Render als Web Service):
- Build command: `npm install`
- Start command: `npm start`
- Node versie: 20+
- Voeg geen statische-site deployment toe; de Node-server moet blijven draaien en WebSocket-verbindingen accepteren.

De game moet via de URL van deze server worden geopend. Open het HTML-bestand niet rechtstreeks met `file://`.

## Belangrijke technische noot
Dit is een eerste speelbare multiplayer-basis. De server beheert kamers, spelerstoegang en relayeert positie- en hit-events. De hitdetectie zelf gebeurt nog op de client, dus dit is niet cheat-proof zoals een volledig server-authoritative shooter. Voor een publieke competitieve release is een server-authoritative simulatie en extra abuse-beveiliging de volgende stap.

Update: 29 broad questions; scores are assigned, not measured. Brawl roster reference: https://brawls.wiki/brawlers/ and https://www.exitlag.com/blog/brawl-stars-brawlers/. Clash roster remains incomplete. Browser and device testing pending.

## Krillion: rematch en Classic-uitbreiding (2 december 2026)
- Na de einduitslag kiest een speler opnieuw duiken. Alle spelers blijven in dezelfde kamer. Alleen de host kiest de volgende modus (Classic, Brawl Stars, Clash Royale); de server synchroniseert de keuze. De gast ziet dezelfde modus. Start daarna de race opnieuw.
- 44 nieuwe Classic-vragen, elk met minimaal 500 genormaliseerde antwoordlabels. De bestaande Classic-vragen zijn uitgebreid met beschikbare bronlijsten uit `classic-extra/` en `krillion-data/`. Nieuwe lettervragen accepteren exacte antwoorden; de taalvoorwaarde staat in de vraag. De eerder toegekende punten blijven behouden, nieuwe 100-puntenkeuzes zijn schattingen.
- De bronbestanden en licenties zijn behouden; zie `CLASSIC-MODE-UPDATE-REPORT.json`, `classic-extra/BRONNEN.txt` en `krillion-data/BRONNEN.md`. De bronlabels zijn niet allemaal handmatig of online individueel geverifieerd; de aantallen betreffen antwoordvermeldingen per vraag, geen wereldwijd unieke feiten.
- Test de actieve bank en gesimuleerde multiplayer-server met `npm test`. Dit is geen live browser- of Render-test.
