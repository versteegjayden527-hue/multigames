# Fred's Madness – Shooters update

Deze map bevat de Shooters-update voor je bestaande Fred's Madness-project.

## Wat zit erin
- Vernieuwde donkere/blauwe arena-presentatie van het Shooters-menu.
- Bestaande singleplayer, bots, splitscreen, wapens en online kamers met kamercodes blijven behouden.
- Eigenaar-login voor het server-adminpaneel.
- Serverbeheer om verbonden spelers te bekijken, te kicken of tijdelijk te blokkeren.
- Admin-wachtwoord staat NIET in de websitecode; het wordt veilig als Render Environment Variable ingesteld.
- Inlogpogingen worden tijdelijk afgeremd na herhaald foutief inloggen.

## Belangrijk: eerst instellen in Render
Voeg bij je Render Web Service onder **Environment** deze variabele toe:
- `ADMIN_PASSWORD` = kies zelf een lang, geheim wachtwoord.

Optioneel:
- `ADMIN_SIGNING_KEY` = een tweede willekeurige geheime sleutel. Als je deze weglaat, gebruikt de server `ADMIN_PASSWORD`.

Gebruik nooit je GitHub-wachtwoord. Deel je admin-wachtwoord met niemand.

## Uploaden
Vervang in je bestaande GitHub-repository de bestanden:
- `index.html`
- `server.js`
- `package.json`

Render kan daarna automatisch opnieuw deployen. Build command: `npm install`. Start command: `npm start`.

## Adminpaneel gebruiken
Open Shooters en klik op **OWNER ADMIN** of druk op **V**. Vul je `ADMIN_PASSWORD` in. Daarna kun je verbonden spelers bekijken, kicken of 24 uur blokkeren.

## Eerlijke status van deze versie
Deze update voegt de eigenaar-beveiliging en vernieuwde Shooters-presentatie toe en behoudt de bestaande spelmodi. Het is nog geen volledige remake van Roblox Rivals: de bestaande arena's en wapens zijn niet vervangen door nieuwe Rivals-achtige maps/loadouts. De online schade-afhandeling blijft grotendeels client-side en is dus niet volledig cheat-proof.

## Technische opmerkingen
- Tijdelijke blokkades worden in het geheugen bewaard en verdwijnen bij een serverrestart/deploy.
- Een IP-blokkade kan bij spelers op hetzelfde gedeelde netwerk ook anderen raken.
- De server heeft Node.js 20 of hoger nodig.
