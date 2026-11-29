# Tasks

## 1. Glas und Farbe

- [x] 1.1 `GLASS_BY_TYPE.White` in `web/src/app/shared/rack-3d-look.ts` auf helles, leicht grünliches Flintglas setzen. Prüfen: `rack-3d-look.spec.ts` läuft grün (Weißwein hell, wenig gesättigt, grüner als gelb).
- [ ] 1.2 Transparentes Glasmaterial für Weißwein anlegen (`transparent`, `opacity` ca. 0.4, `depthWrite: false`, `DoubleSide`, niedrige `roughness`, hohe `envMapIntensity`) in `web/src/app/shared/bottle-3d.ts`. Prüfen: Einzelansicht einer Weißweinflasche zeigt Hintergrund durch das Glas; Rotweinflasche unverändert (Screenshot beider).
- [ ] 1.3 Deckkraft und Farbe am Bildschirm abstimmen (Startwerte aus 1.2 anpassen, bis das Glas durchscheint und nicht matt wirkt). Prüfen: Screenshot-Vergleich vorher/nachher im Browser mit Hintergrund (Light und Dark).

## 2. Regal mit transparenten Weißweinflaschen

- [ ] 2.1 In `web/src/app/shared/rack-3d.ts` für Weißweinplätze ein eigenes `InstancedMesh` mit dem transparenten Glasmaterial anlegen; Rot und andere Weintypen bleiben im bisherigen `InstancedMesh`. Prüfen: Regal mit gemischten Weinen zeigt Weiß transparent, Rot deckend.
- [ ] 2.2 Trefferprüfung und Auswahl im Regal bleiben korrekt (Klick auf eine Weißweinflasche wählt die richtige Flasche aus). Prüfen: Test in `rack-3d.ts`-Logik bzw. manueller Klick im Browser auf Weiß und Rot.
- [ ] 2.3 Sortierung der transparenten Flaschen prüfen (`renderOrder`), keine Flackern bei Drehung. Prüfen: Regal mit mehreren Weißweinen drehen, Screenshots ohne Artefakte.

## 3. Standardschulter Weißwein

- [x] 3.1 Mit dem Server-Team klären (oder im Code prüfen): Gibt es eine Server-Kopie der „Standardflasche“ mit gleichen Zahlen? Ergebnis in `design.md` Open Questions eintragen. Prüfen: Ergebnis dokumentiert.
- [x] 3.2 `resolveForm` in `web/src/app/core/bottle.ts` für `White` auf `Burgundy` setzen (Bordeaux bleibt manuell wählbar). Prüfen: `bottle.spec.ts` ergänzen um „Weißwein ohne Form ergibt Burgunderform“ und „Bordeaux bleibt wählbar“.
- [x] 3.3 Falls 3.1 ergibt, dass die Server-Standardform mitgeht: Server-Zahlen anpassen und dort testen. Prüfen: Serverseitiger Test für die Standardflasche Weißwein.

## 4. Champagnerstopfen in Pilzform

- [x] 4.1 Korkkopf in `web/src/app/shared/sparkling-bottle.ts` (`sparklingParts`) als Lathe-Profil bauen: schmaler Hals unter dem Drahtkorb, breiter Kopf mit abgerundeter Oberseite; Folie und Drahtkorb unverändert. Prüfen: `sparkling-bottle.spec.ts` ergänzen um „Kopf breiter als Hals“ und „Oberseite gerundet“.
- [ ] 4.2 Screenshot der Champagnerflasche in der Einzelansicht und im Regal prüfen (Stopfen sitzt auf der Mündung, kein Überstand in den Drahtkorb). Prüfen: Screenshot zeigt Pilzform.

## 5. Abschluss

- [x] 5.1 Unit-Tests der Web-App laufen grün (`npm test` bzw. Projekt-Befehl). Prüfen: Testlauf ohne Fehler.
- [ ] 5.2 Browser-Check der Einzelansicht und des Regals für alle drei betroffenen Weine (Weiß, Rot, Champagner) mit Konsolen-Check ohne Fehler. Prüfen: Screenshots und leere Fehlerliste.

## Workflow follow-up

- Nach Umsetzung: Änderung über `openspec archive` abschließen und Specs nach `openspec/specs/bottle-appearance/` synchronisieren.
