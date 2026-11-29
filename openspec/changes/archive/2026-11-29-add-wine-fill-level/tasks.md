# Tasks

## 1. Gemeinsame Werte und Farben
- [x] 1.1 Füllhöhe als gemeinsame Konstante anlegen (Richtwert ca. 85 % der Körperhöhe, Schulteransatz) in `web/src/app/shared/rack-3d-look.ts` (umgesetzt als `FILL_LEVEL` = 0,77 der Flaschenlänge)
- [x] 1.2 Weinfarben je `WineType` als Palette `WINE_COLORS` anlegen, unbekannte Typen fallen auf eine neutrale Farbe zurück
- [x] 1.3 Glasdeckkraft je Weintyp festlegen: Weiß bleibt bei 0,4, Rotwein ca. 0,75, übrige dunkle Typen durchscheinend (abstimmen mit `add-red-bottle-transparency`) (umgesetzt: `TINTED_GLASS` 0,75 für alle Typen außer Weiß; löst die rotweinspezifische Variante aus `add-red-bottle-transparency` ab)

## 2. Geometrie des Weinkörpers
- [x] 2.1 Funktion erstellen, die aus der Flaschenkontur einen Weinkörper bis zur Füllhöhe erzeugt (radial nach innen versetzt, Glasstärke ca. 5 %)
- [x] 2.2 Kreisfläche als Spiegel auf Füllhöhe mit Radius der Kontur erzeugen
- [x] 2.3 Unit-Tests für Füllhöhe und Spiegelradius für beide Konturformen (Standard und Burgunder/Sekt)

## 3. Einzelansicht (bottle-3d)
- [x] 3.1 Weinkörper und Spiegel in `web/src/app/shared/bottle-3d.ts` in die Gruppe einhängen, beim Neuaufbau mit `clearMeshes()` entfernen
- [x] 3.2 Glasmaterial für Rot, Rosé, Schaumwein und Sonstige auf durchscheinend umstellen (Deckkraft je Typ, `depthWrite` beachten)
- [x] 3.3 Renderreihenfolge so setzen, dass Wein unter dem Glas liegt
- [x] 3.4 Materialien im `ngOnDestroy`/Dispose-Pfad mit entsorgen

## 4. Schaumwein (sparkling-bottle)
- [x] 4.1 Weinkörper und Spiegel in `web/src/app/shared/sparkling-bottle.ts` mit gleicher Füllhöhe und Hellgold einbauen
- [x] 4.2 Bestehende Sparkling-Tests anpassen bzw. Test für den Weinkörper ergänzen

## 5. Regal (rack-3d)
- [x] 5.1 Weinkörper je Flasche im Regal in `web/src/app/shared/rack-3d.ts` darstellen, mit gleicher Füllhöhe und Farbe wie in der Einzelansicht
- [x] 5.2 Gemeinsame Geometrie und Material je Typ verwenden, damit das Regal performant bleibt
- [x] 5.3 Regal-Tests für die neue Instanzgruppe aktualisieren

## 6. Prüfung
- [x] 6.1 Unit-Tests ausführen und Fehler beheben
- [ ] 6.2 Einzel- und Regalansicht im Browser prüfen: Füllstand sichtbar bei Rot, Weiß, Rosé und Schaumwein, Hals leer, Etikett und Kapsel unverändert
- [ ] 6.3 Gedrehte Flasche prüfen: Spiegel erkennbar, keine Flimmer- oder Sortierartefakte durch transparentes Glas
