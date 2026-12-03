# Krillion: vragen en bronnen

## Classic
De update behoudt de compact uitgegeven basis. De nieuwe plaatsvragen zijn samengesteld uit de reeds meegeleverde plaatsnamenbank op basis van GeoNames (CC BY 4.0, https://www.geonames.org/). Daarnaast zijn 31 nieuwe herkenbare vragen met handmatig samengestelde Engelse kernantwoorden en Nederlandse varianten toegevoegd. De bestaande bank bevat grotere bronlijsten met hun vorige licenties en bronbeschrijvingen in `krillion-data/` en `classic-extra/`. Antwoordaantallen tellen per vraag: hetzelfde woord kan bij meerdere vragen een geldig antwoord zijn.

## Brawl Stars en Clash Royale
De nieuwe vragen gebruiken de reeds meegeleverde basislijsten als uitgangspunt, aangevuld met en gecontroleerd aan de hand van de officiële patchnotes. Ze zijn geen exhaustieve database van huidige content. Historische vragen noemen hun periode in de vraag.
- https://supercell.com/brawlstars/en/blog/game-updates/release-notes-november-2026/
- https://supercell.com/brawlstars/en/blog/release-notes/release-notes-june-2026/
- https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-king-vs-king/
- https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-minion-academy/
- https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-fired-up/
- https://support.supercell.com/clash-royale/en/articles/champions-10.html

De ingezonden antwoorden van spelers zijn niet gebruikt om zeldzaamheid te berekenen. De ene score van 100 per vraag is een ontwerpkeuze.

Voorbeelden van gecontroleerde zeldzame begrippen:
- Diamantstof: https://cloudatlas.wmo.int/en/diamond-dust.html

## Extra vragen en antwoorden
Nieuwe categorieën gebruiken de betekenisrelaties uit [Princeton WordNet 3.0](https://wordnet.princeton.edu/) gepaard met Nederlandse en Engelse schrijfvarianten uit [Open Dutch WordNet](https://omwn.org/); licenties staan in `krillion-data/`. Voor plaatsnamen wordt dezelfde [GeoNames](https://www.geonames.org/export/) momentopname gebruikt. Alledaagse vragen en veel van de opvallende 100-puntenkeuzes zijn redactioneel toegevoegd. Extra films, liedjes, spellen, spelers en andere grotere categorieën komen uit de vorige bijbehorende Classic-bronlijsten, beschreven in `classic-extra/BRONNEN.txt`. Databanklabels zijn niet allemaal handmatig nagekeken.

## Grote antwoorduitbreiding
- Nog niet geactiveerde antwoordlijsten zijn opnieuw ingelezen uit de eerdere eigen Classic-updates. Herkomst en licenties staan in `classic-extra/BRONNEN.txt`. Waar een bestaande vraag een letterbeperking heeft, zijn aanvullingen uit haar bestaande brede categorie geselecteerd met diezelfde letterregel. Dezelfde geldige naam kan bij meerdere vragen voorkomen.
- Rivieren en meren: [Natural Earth 1:10m Physical Vectors](https://www.naturalearthdata.com/downloads/10m-physical-vectors/), [public-domain gebruiksvoorwaarden](https://www.naturalearthdata.com/about/terms-of-use/). Alleen records die als rivier of meer zijn ingedeeld; Nederlandse naamvarianten waar de bron die geeft.
- Boektitels: geselecteerde fictie-, kinderboeken- en detectivewerken uit de [Open Library Subjects API](https://openlibrary.org/dev/docs/api/subjects). Alleen records met een titel en minstens één uitgave, aangevuld uit de eerdere bibliotheeklijst.
- Brawl Stars: huidige en historische namen van maps en spelformaten uit de [BrawlAPI](https://brawlapi.com/)-kaartcatalogus. Dit is een communitybron. Voormalige maps blijven alleen geldig in vragen die ook historische maps toestaan.
- Alledaagse vragen: redactionele aanvullingen met Engelse en Nederlandse benamingen.
- Antwoordaantallen in `KRILLION-ANTWOORDEN-RAPPORT.json` worden per vraag geteld, niet wereldwijd uniek. Spellingvarianten in de aliastabellen worden niet meegeteld. De herkomst is per bron of categorie vastgelegd; de databank is niet woord voor woord met de hand nagekeken.
- Clash Royale: ontbrekende Sparky aangevuld met de geverifieerde basiskaart; Nederlandstalige kaartvarianten gekoppeld aan bestaande correcte antwoorden via [RoyaleAPI-kaartmetadata](https://royaleapi.github.io/cr-api-data/). Vertalingen tellen niet als nieuwe kaarten.

## Vervolgupdate: bestaande vragen

- [GeoNames country extracts](https://download.geonames.org/export/dump/) en [beschrijving van de featurecodes en licentie (CC BY 4.0)](https://download.geonames.org/export/dump/readme.txt). Alleen actuele bevolkte plaatsen met geschikte featurecodes, geen wijken of verdwenen plaatsen. Voor de vraag over rivieren alleen als rivier herkenbare namen, niet alle stromen. Voor thematische vragen zijn afzonderlijk geclassificeerde watervallen, meren, eilanden, woestijnen en vulkanen gebruikt. Er is per land een begrensde, voorrang-gebaseerde selectie gemaakt; dit is geen volledige lijst.
- Nederlandse en Engelse antwoorden op open vragen over eten, sport, dingen en dieren zijn redactioneel toegevoegd. Alternatieve spellingen of vertalingen tellen niet als nieuwe antwoorden.

- [NOAA/NCEI Volcano Locations](https://www.ncei.noaa.gov/products/natural-hazards/tsunamis-earthquakes-volcanoes/volcanoes), gebaseerd op Smithsonian Global Volcanism Program.


- [Open Library Subjects](https://openlibrary.org/dev/docs/api/subjects): boektitels met catalogusrecord en ten minste één editie uit tien aanvullende onderwerpselecties.

## Vervolg: categorie- en letteruitbreiding
- Bestaande bronlijsten uit deze ZIP (o.a. GeoNames, Transfermarkt, MovieTweetings, WordNet) opnieuw gekoppeld aan bestaande bredere en gefilterde vragen. De bronlijsten zijn niet opnieuw volledig extern gecontroleerd. De nieuwe aantallen zijn per vraag, geen nieuwe wereldwijd unieke feiten.
- Handmatig toegevoegde alledaagse antwoorden en Nederlandse aliassen. Nieuwe antwoorden krijgen 30 punten; oude scores zijn behouden.

## Aanvullende antwoordupdate
- Redactioneel samengestelde Engelse antwoorden en Nederlandse aliassen.
- Eerdere door gebruiker meegeleverde GeoNames-lijsten in multigames-main.zip (CC BY 4.0, https://www.geonames.org/), uitsluitend naar passende landen en geografische groepen.
- TextBlob en-lexicon.txt en en-spelling.txt: gewone alfabetische Engelse woordvormen aanwezig in beide tabellen, geselecteerd op woordsoort; labels zijn corpusgebaseerd en niet individueel gecontroleerd. De lexiconvermelding staat in KRILLION-LEXICON-BRON.txt.
- Faker lokale naamtabellen (MIT, https://github.com/joke2k/faker), geen synthetische naamcombinaties.
- Bestaande passende categorieën en lettervoorwaarden opnieuw gekoppeld. De telling betreft antwoordvermeldingen per vraag; geen nieuwe wereldwijde unieke feiten. Alle nieuwe antwoorden krijgen 30 punten, oude punten blijven hetzelfde.

## Brawl Stars / Clash Royale — 3 december 2026
- Brawl Stars roster: 109 confirmed released brawlers; Rey/Ruby announced but excluded until release is confirmed. Rarity and class reference: https://playtested.guide/brawl-stars/guides/brawler-list/ and https://everygamestat.com/brawlstars/brawlers .
- Official November map, mode, skin and ability changes: https://supercell.com/brawlstars/en/blog/game-updates/release-notes-november-2026/ .
- Clash Royale catalog snapshot: https://playtested.guide/clash-royale/guides/cards/ and https://royaledex.com/en/cards ; 123 battle-deck cards, tower troops separate. Mirror variable cost; Spirit Empress listed cost 6 (3 in ground form). Evolution lists based on December 1 snapshot.
- Freeze damage: https://supercell.com/en/games/clashroyale/blog/release-notes/december-balance-changes/ .
- Existing historical map lists and question sets reused; new ability lists manually curated, not every ability independently verified. Opinion questions intentionally accept the entire relevant roster. Rarity estimated, not measured player answer frequency.
