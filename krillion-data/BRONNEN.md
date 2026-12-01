# Bronnen voor Classic

De antwoordbank is opgebouwd uit gedownloade referentiebestanden. Elk antwoord komt uit de bron die bij de vraag in `krillion-packs.json` staat. Het script past categorie-, taal-, naam- en letterfilters toe, voegt beschikbare vertalingen toe, verwijdert dubbelzinnige aliassen en telt per vraag unieke antwoordlabels. Een vertaling of schrijfvariant levert punten op voor het bestaande antwoord en telt niet mee voor het minimum van 500.

| Broncode | Bron en selectie | Licentie of herkomst |
| --- | --- | --- |
| `geonames` | [GeoNames](https://www.geonames.org/export/) voor bewoonde plaatsen, inwonertallen, landen en beschikbare hedendaagse Nederlandse en Engelse plaatsnamen. Voor lokale landnamen gebruikt de bouwer de Unicode CLDR-gegevens ingebouwd in Node.js. | GeoNames CC BY 4.0. [Unicode CLDR](https://cldr.unicode.org/). |
| `ssa` | [Social Security Administration](https://www.ssa.gov/oact/babynames/limits.html), Amerikaanse landelijke voornaamgegevens 1880–2025. De geregistreerde velden voor jongens en meisjes worden gebruikt in vragen die daar expliciet om vragen. | Geaggregeerde gegevens van de Amerikaanse overheid. |
| `birdnet` | [BirdNET+ Taxonomy v0.5-Nov2026](https://birdnet.cornell.edu/taxonomy/download), Cornell Lab of Ornithology en Chemnitz University of Technology. Geselecteerde vogelsoorten met Engelse en Nederlandse namen, op basis van AviList. Wetenschappelijke namen worden waar toepasselijk geaccepteerd. | Dataset en afgeleide BirdNET-antwoorden CC BY-SA 4.0. |
| `wordnet` | [Princeton WordNet 3.0](https://wordnet.princeton.edu/) voor Engelse woorden, woordsoorten en naamlabels waarvan de lettervorm in de vraag staat. | [WordNet-licentie](WordNet-LICENSE.txt). |
| `wordnet+odwn` | Princeton WordNet met de lemma's uit [Open Dutch WordNet](https://omwn.org/) voor algemene categorieën en beschikbare Nederlandse namen. | WordNet-licentie en CC BY-SA 4.0 voor de afgeleide ODWN-antwoorden. [ODWN-licentie](ODWN-LICENSE). |
| `opentaal` | [Stichting OpenTaal](https://github.com/OpenTaal/opentaal-wordlist), gecontroleerde basiswoorden uit de Nederlandse Woordenlijst 2.20.23. | [OpenTaal-licentie](OpenTaal-LICENSE.txt), gebruikt onder de herziene BSD-licentie zoals in het bronbestand opgenomen. |

[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)

## Spelregels en dekking

- De vraagtekst is in beide talen beschikbaar. Bij algemene categorieën kan een beschikbare Nederlandse of Engelse variant worden ingevuld. Persoonsnamen behouden hun geregistreerde schrijfwijze.
- Bij een Engelse of Nederlandse spellingvraag geldt de gevraagde taal. In lettervragen tellen letters uit de naam. Spaties, leestekens en accenten veranderen de lettertelling niet. De woordvragen gebruiken bronwoorden van ten minste drie letters.
- De bank gebruikt afgebakende bronlijsten. Een geldig regionaal woord, een nieuw geregistreerde naam of een alternatieve vertaling buiten de bronlijst kan worden geweigerd. Inwonertallen, plaatsnaamindeling en vogeltaxonomie volgen de gebruikte momentopnamen.
- De zeldzaamheidscategorieën zijn vooraf ingedeeld met beschikbare broninformatie zoals inwonertal, geregistreerde naamfrequentie of vermelding per woordbetekenis. Elke vraag heeft één 100-puntenantwoord. Bij gelijke waarden sorteert het script op antwoordtekst. Scores meten geen live spelersgedrag.
- Antwoorden en aliassen zijn automatisch getoetst aan bronrecords en de vraagfilters. De gegevens zijn niet stuk voor stuk handmatig beoordeeld.

## Opnieuw opbouwen

Het spel gebruikt de meegeleverde bank offline op de server. Deze downloads zijn uitsluitend nodig om de Classic-bank opnieuw te maken. Plaats de bestanden onder de opgegeven naam in één map en voer vanuit de projectmap `python3 krillion-data/build.py /pad/naar/bronbestanden` en daarna `npm test` uit. Het script behoudt de overige pakketten in `krillion-packs.json`.

| Lokale bestandsnaam | Download |
| --- | --- |
| `cities.zip` | [GeoNames cities500.zip](https://download.geonames.org/export/dump/cities500.zip) |
| `alternates.zip` | [GeoNames alternateNamesV2.zip](https://download.geonames.org/export/dump/alternateNamesV2.zip) |
| `countryInfo.txt` | [GeoNames countryInfo.txt](https://download.geonames.org/export/dump/countryInfo.txt) |
| `names.zip` | [SSA National Data](https://www.ssa.gov/oact/babynames/names.zip) |
| `birds.csv` | [BirdNET+ CSV](https://birdnet.cornell.edu/taxonomy/api/download/csv) |
| `wordnet.zip` | [Princeton WordNet 3.0 via NLTK](https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora/wordnet.zip) |
| `odwn.tab` | [Open Dutch WordNet via OMW](https://raw.githubusercontent.com/omwn/omw-data/main/wns/nld/wn-data-nld.tab) |
| `dutch-checked.txt` | [OpenTaal gecontroleerde basiswoorden](https://raw.githubusercontent.com/OpenTaal/opentaal-wordlist/master/elements/basiswoorden-gekeurd.txt) |

De SHA-256-controlesommen in [sources.sha256](sources.sha256) identificeren de bronbestanden die voor deze release zijn gebruikt. Sommige downloadlinks leveren later een vernieuwde versie.
