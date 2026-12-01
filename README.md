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

## One in a Krillion

Classic bevat 500 vragen in het Nederlands en Engels, elk met minstens 500 unieke antwoorden en één antwoord voor 100 punten. De vragen behandelen plaatsnamen, voornamen, vogels, dagelijkse categorieën en spelling. Brawl Stars en Clash Royale hebben ieder hun eigen pakket.

Een typefout kan een suggestie opleveren. Dien de volledige suggestie in om punten te krijgen. Dezelfde antwoordcontrole wordt gebruikt in solo en online races.

Gebruik `npm ci`, `npm test` en `npm start` voor installatie, controles en lokaal spelen. Pak de ZIP uit en zet de inhoud van de ZIP in de hoofdmap van je GitHub-repository. Gebruik een Node.js-webservice zoals Render om online kamers te hosten.

Zie [Bronnen en spelregels](krillion-data/BRONNEN.md) voor de gegevens, dekking en instructies om de bank opnieuw op te bouwen.
