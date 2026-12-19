## 1. Diagnose

- [x] 1.1 Im Browser reproduziert: beim offenen Regal lagen die Flaschenböden hinter der hinteren Auflageleiste (Leiste 4 cm vor der Rückkante)
- [x] 1.2 Etikettenschärfe: Ursache im Atlas (128×171 px, Ausbluten der Mipmaps) – behoben in 3.x; Testkonto hat nur neutrale Etiketten, Fotos nicht im Browser verglichen

## 2. Flaschen im Regal halten

- [x] 2.1 In `cellar-room-3d.ts` (`buildNode`) die Länge der einfachen Flaschen per Instanz-Skalierung auf die Regaltiefe begrenzen, vorne bündig
- [x] 2.2 In `rack-model.ts` die Detailflaschen gegen die Regaltiefe prüfen und ggf. begrenzen/verschieben
- [x] 2.4 Offenes Regal: hintere Auflageleiste unter den Flaschenboden gesetzt (`rack-frame.ts`)
- [x] 2.5 Ausgefahrene Flaschen der untersten Reihe stehen auf dem Boden statt darin (`uprightCenterY`, auch Zoom-Ziel)
- [x] 2.3 Unit-Test für die Berechnung der begrenzten Flaschenlänge/-position

## 3. Scharfe Etiketten

- [x] 3.1 Atlas-Kacheln mit Gutter (Randpixel gestreckt) malen; UV-Rechtecke in `LabelAtlas` anpassen; Test für `uvRect`
- [x] 3.2 Kachelauflösung erhöhen (Atlas fest 3072², Kacheln 192×256; WebGL 2 garantiert ≥ 4096²)
- [x] 3.3 Anisotropie auf `getMaxAnisotropy()` (gedeckelt) setzen
- [ ] 3.4 Etiketten von Regalen innerhalb `FAR_CM` vorladen (zurückgestellt: erst nach Browser-Prüfung entscheiden, ob nötig)

## 4. Prüfung

- [x] 4.1 `npm test` und Build grün
- [x] 4.2 Browser-Prüfung: geschlossenes, offenes und Metallregal mit Magnum/Doppelmagnum – keine Böden hinter den Regalen; Detailflaschen ab ca. 3 m
