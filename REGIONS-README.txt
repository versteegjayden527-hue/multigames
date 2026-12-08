FRED'S MADNESS – AMERICAN REGIONS
Installatie: pak de ZIP uit en upload de bestanden met behoud van mappen.
Deze update vervangt index.html; de nieuwe regio is regions.html + de map regions/.
De bestaande autogame, Liberty City en overige spellen blijven ongewijzigd.
Start: autospel > AMERICAN REGIONS · 3D steden & bos.
Bediening: WASD/pijltjes, spatie (rem), R (herstel), M (achterom), touchscreen.
Via de bestemmingskeuze kun je direct naar de nieuwe gebieden.

Gebruikte bronnen:
- city.zip: originele GLB-geometrie en basiskleurtextures, geschaald voor de game.
- city (1).zip: originele GLB-geometrie en basiskleurtextures, geschaald voor de game.
- forest-generated-in-the-blender-ps1.zip: originele boomgeometrie en hoogtegegevens,
  met een selectie van de boomposities; nieuw terrein en wegen als uitbreiding.
- gtalc-2001-full-map-3dmodel(1).zip: dezelfde bronkaart als de bestaande Liberty City,
  daarom wordt deze niet opnieuw dubbel opgenomen.
- Toegevoegd: eigen verbindingswegen, woningen, terrein, minimap en bestemmingen.
Materialen zijn voor de WebGL-renderer omgezet naar compacte texture-atlassen.
Normal/metallic/specular maps en exacte belichting van de GLB zijn niet behouden.

Tests: vijf startpunten, steekproeven over de vijf nieuwe verbindingsroutes, JS-syntax,
bestandsintegriteit. Volledige WebGL-speeltest kon niet worden uitgevoerd: de testomgeving
geeft geen WebGL2-context. Werkelijke FPS, alle oorspronkelijke straten en alle aansluitingen
zijn niet volledig getest. Deze rijmodus is lokaal; NPC's, politie en multiplayer uit de
normale autogame zijn niet gekoppeld. De eilanden van Liberty City blijven een aparte kaart.
Controleer of je de aangeleverde 3D-modellen openbaar mag hosten.
