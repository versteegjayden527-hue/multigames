# Fred’s Madness

## Eén keer uploaden via GitHub

1. Download en **pak de ZIP uit**.
2. Open de bestaande repository op GitHub, in de map met `package.json` en `index.html`.
3. Kies **Add file → Upload files**. Sleep **de inhoud** van de uitgepakte map naar GitHub, inclusief de mappen `krillion-answer-shards`, `tests`, `krillion-data` en `classic-extra`. Upload niet de ZIP zelf of de omringende map.
4. Commit de update op de branch die Render gebruikt. Laat bestaande bestanden staan.
5. Als Render niet automatisch uitrolt: open de service en kies **Manual Deploy → Deploy latest commit**. Wacht tot de nieuwe deploy live staat.

De server is een Node.js-webservice met WebSockets, geen statische website. Voor een nieuwe Render-service: Node.js 20+, build `npm ci`, start `npm start`. Gebruik voor adminfuncties de bestaande Render-omgevingsvariabele `ADMIN_PASSWORD`; zet geen wachtwoord in de bestanden of in GitHub.

## Meer Krillion-vragen

Upload **beide** databestanden: `krillion-packs.json` en `krillion-classic-deep.json`. Ze horen bij elkaar. De bijgevoegde server en spelpagina lezen ze allebei. Upload ook de hele map `krillion-answer-shards`. De extra antwoordlijsten worden pas per vraag opgehaald, niet bij het openen van Krillion. De website draait via de meegeleverde Node-server; start met `npm start`.

## Wat is veranderd?

- Touchbediening in Shooters, Auto en Gun Simulator. De desktopbediening blijft beschikbaar.
- Adminfuncties in Shooters en Gun Simulator. Online controleert de server of je bent ingelogd als eigenaar.
- Krillion toont bij de duik leesbare puntenlijnen, een meebewegende diepteteller en een herkenbare landing. Na zeven vragen kun je iedere vraag openklappen en zoeken of filteren in de geaccepteerde antwoordlijst. Variantspellingen en vertalingen staan niet als aparte categorieën in die lijst.
- In multiplayer blijven spelers na **Opnieuw duiken** in dezelfde kamer. De host kan de modus kiezen en een nieuw potje starten.
- Meer tweetalige open vragen en uitgebreidere antwoordenlijsten. Zie `KRILLION-MEER-RAPPORT.json` voor de aantallen. Elke vraag heeft één 100-puntenantwoord. Zeldzaamheid is ingeschat, niet gemeten bij spelers.

## Lokaal spelen en testen

Gebruik Node.js 20 of nieuwer: `npm ci`, dan `npm start`. Open http://localhost:3000 in een browser. Open HTML-bestanden niet rechtstreeks vanaf je schijf. `npm test` test de actieve vragenbank en de rematch tussen twee spelers.
