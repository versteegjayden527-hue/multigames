# Hairball Arena — Upgrade Rush
Update voor de bestaande Fred's Madness-installatie in `multigames`. De map `hairball/` vervangt alleen Hairball. De bestaande root `server.js` moet al de route `app.use("/hairball", require("./hairball/route.cjs"))` hebben. Verander de andere games of de root-bestanden niet.

## Spelen
- Verzamel de tien Brainrot-figuren. Elke vondst geeft massa, een onmiddellijk effect en een upgrade tot niveau 3. Niveaus blijven bij je tot de volgende ronde of respawn; het album blijft bewaard.
- Vind het turkooizen checkpoint (pijl + afstand in de opdrachtkaart en turkooizen stip op de minimap). Elke eerste/tweede checkpoint geeft 25 massa; de derde geeft 90. Daarna start een nieuw parcours.
- Opdrachten rouleren tussen checkpoints, upgrades, snippers, brullen, power-ups, rivalen/sprongen, parcours en (Knalchaos) pads. Beloningen groeien per voltooide reeks.
- Solo en online gebruiken dezelfde upgrade-regels. In online is de server verantwoordelijk voor niveaus, massa en checkpoints.
- De standaardgeluiden blijven hoorbaar. De tien aangeleverde voicepack-opnames bevatten uitsluitend nul-samples (stilte); ze zijn daarom NIET als standaardgeluid ingebouwd. Opnamestudio toont een live microfoonsignaal, weigert stille opnames en negeert reeds opgeslagen stille clips. Neem ze opnieuw op (of importeer werkende MP3/WAV-bestanden), speel ze terug en exporteer het stempakket. Eigen clips worden lokaal gebruikt; je kunt ze ook bewust delen in een online kamer.

## Installatie
Pak de ZIP uit. Upload de complete map `hairball` naar de root van je bestaande repository `multigames` en behoud de mapstructuur. Commit de update; Render deployt via de bestaande server. Open de bestaande Hairball-tegel (of /hairball/). De ZIP bevat geen root index.html, package.json of server.js en kan dus geen andere spellen overschrijven.
