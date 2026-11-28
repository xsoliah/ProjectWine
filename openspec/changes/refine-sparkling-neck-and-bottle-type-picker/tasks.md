# Tasks

## 1. Runder Hals

- [x] 1.1 `core/bottle.ts`: `smoothWall` (monotone kubische Interpolation der Radien, ca. 48 Punkte) ergänzen; Unit-Test: Stützpunkte werden getroffen, keine Überschwinger, Steigung ohne Sprünge am Hals
- [x] 1.2 Champagnerprofil in `core/bottle.ts` und `BottleShape.cs` nachjustieren (konkav in den Hals, Aufweitung zum Wulst); Test in `bottle.spec.ts` und `BottleShapeTests.cs`
- [x] 1.3 `shared/bottle-3d.ts` und `shared/rack-3d.ts` auf die geglättete Wand umstellen; `sparkling-bottle.ts` (Folie, Ring, Korken) an die neue Halskontur anpassen und `sparkling-bottle.spec.ts` ergänzen

## 2. Zusätzliche Typen

- [x] 2.1 Backend: `BottleForm` um `Port` und `Bocksbeutel`, Profile in `BottleShape.Standard`, Validierung, Migration prüfen; Unit-Tests
- [x] 2.2 Web: `models.ts`, `labels.ts` (`BOTTLE_FORM_OPTIONS`), `BOTTLE_FORM_SPECS` mit Profil und Kapselstart; Test in `bottle.spec.ts`

## 3. Typ in der 3D-Ansicht ersetzen

- [x] 3.1 `pages/wine-detail`: Auswahl „Automatisch“ plus alle Typen neben der 3D-Ansicht; optimistisches Setzen, Speichern von `bottleForm`, Zurücksetzen und Meldung bei Fehler
- [x] 3.2 Prüfen, dass `bottle-3d` bei Änderung der Eingabe `form` die Flasche neu aufbaut (Geometrien freigeben)
- [x] 3.3 Feature für Speichern und Ablehnen ungültiger Typen (`Flaschenform.feature` erweitern)

## 4. Prüfung

- [x] 4.1 Web-Tests und Build sowie .NET-Tests ausführen
- [ ] 4.2 Sichtprüfung im Browser: Hals seitlich (Einzelansicht, Regal, gemessene Flasche), Typwechsel, Port und Bocksbeutel; Rundung und Segmentzahl nachjustieren
