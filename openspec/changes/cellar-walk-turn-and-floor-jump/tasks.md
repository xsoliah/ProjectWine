# Tasks

## 1. Drehen mit Pfeiltasten

- [x] 1.1 In `cellar-room-3d.ts` `ArrowLeft`/`ArrowRight` aus `WALK_KEYS` entfernen und neue `TURN_KEYS` mit Drehrichtung anlegen; `onKeyDown`/Keyup behandeln beide Tabellen (preventDefault, nicht in Eingabefeldern)
- [x] 1.2 In `stepWalk` die Drehung mit ≈ 90°/s × dt anwenden, `autoWalk` abbrechen, Detail-Set/Kamera aktualisieren
- [x] 1.3 Ansage beim Betreten von „Begehen“ und Hinweistext auf die neue Belegung anpassen

## 2. Bodenklick in der Übersicht

- [x] 2.1 `yawFromDirection` in `cellar-room-walk.ts` ergänzen und in `cellar-room-walk.spec.ts` testen (vier Himmelsrichtungen)
- [x] 2.2 In `onPointerUp` der Übersicht bei Tipp ohne Regal und ohne „Anordnen“ den Bodenpunkt (Ebene y = 0) bestimmen, innerhalb des Raums auf nächste freie Stelle schieben
- [x] 2.3 Mit `lastWalk`, `nextPitch = WALK_PITCH` und `view.set('walk')` in „Begehen“ wechseln; Regalauswahl aufheben; Tipp außerhalb des Raums verhält sich wie bisher
- [x] 2.4 Übersichtshinweis um den Bodenklick ergänzen

## 3. Prüfen

- [x] 3.1 `ng test` und Build grün
- [ ] 3.2 Im Browser prüfen: Pfeil links/rechts dreht, A/D strafen, Bodenklick springt (auch nahe Regal/Wand), Ziehen springt nicht, Regal-Klick wählt, „Anordnen“ springt nicht, Keller eines Freundes funktioniert
