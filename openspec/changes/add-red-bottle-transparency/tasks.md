# Tasks

## 1. Materialwahl je Weintyp

- [ ] 1.1 In `web/src/app/shared/rack-3d-look.ts` `RED_GLASS_OPACITY = 0.75` ergänzen und eine Funktion anlegen, die je Weintyp das Glasmaterial liefert (`clear` für Weiß, `translucent` für Rotwein, sonst `opaque`); `isClearGlass` bleibt für Weiß bestehen
- [ ] 1.2 `rack-3d-look.spec.ts` anpassen: Rotwein ist durchscheinend mit geringerer Deckkraft als Weiß; Rosé, Schaumwein, Süß-, Likörwein und Sonstige bleiben undurchsichtig; Glasfarben unverändert

## 2. Einzelansicht

- [ ] 2.1 `web/src/app/shared/bottle-3d.ts`: zweites transparentes Material `translucentGlass` mit `RED_GLASS_OPACITY` anlegen (gleiche Einstellungen wie `clearGlass`) und in `build()` für Rotwein wählen; Glasfarbe wie bisher aus `glassColor`
- [ ] 2.2 `bottle-3d` im Dispose-Aufruf um das neue Material ergänzen

## 3. Regal

- [ ] 3.1 `web/src/app/shared/rack-3d.ts`: je Flaschenform eine dritte Instanzgruppe `translucent` (gleiche Geometrie wie `clear`) mit dem Material für Rotwein anlegen
- [ ] 3.2 `placeSlot()` anpassen: pro Platz genau eine der Gruppen `bottles`, `clear`, `translucent` mit der Instanzmatrix füllen, die übrigen auf die Nullmatrix setzen; Trefferprüfung bleibt an `bottles`
- [ ] 3.3 `rack-3d.ts` im Dispose-Aufruf um das neue Material ergänzen

## 4. Prüfen

- [ ] 4.1 Testsuite ausführen (`web`-Unit-Tests für `rack-3d-look.spec.ts`) und Ergebnis berichten
- [ ] 4.2 Im Browser prüfen: Rotwein in Einzelansicht und Regal leicht durchscheinend, Weißwein unverändert, Rosé und Schaumwein undurchsichtig; Deckkraft 0.75 bei Bedarf nachjustieren
- [ ] 4.3 Mehrere Flaschen im Regal (Rot und Weiß nebeneinander und hintereinander) auf Sortierfehler prüfen
- [ ] 4.4 Konflikt mit `realistic-wine-bottles` (Anforderung „Andere Weintypen bleiben undurchsichtig“) vor dem Archivieren klären
