## 1. Diagnose

- [ ] 1.1 Im Browser ein flaches Regal von hinten ansehen und Herausragen reproduzieren (Screenshot vorher)
- [ ] 1.2 Etikettenschärfe bei 3 m / 2 m / 1 m vergleichen und bestätigen, dass sie vom Atlas-Filtering kommt (z. B. testweise `minFilter = LinearFilter`)

## 2. Flaschen im Regal halten

- [x] 2.1 In `cellar-room-3d.ts` (`buildNode`) die Länge der einfachen Flaschen per Instanz-Skalierung auf die Regaltiefe begrenzen, vorne bündig
- [x] 2.2 In `rack-model.ts` die Detailflaschen gegen die Regaltiefe prüfen und ggf. begrenzen/verschieben
- [x] 2.3 Unit-Test für die Berechnung der begrenzten Flaschenlänge/-position

## 3. Scharfe Etiketten

- [x] 3.1 Atlas-Kacheln mit Gutter (Randpixel gestreckt) malen; UV-Rechtecke in `LabelAtlas` anpassen; Test für `uvRect`
- [x] 3.2 Kachelauflösung erhöhen (Atlas fest 3072², Kacheln 192×256; WebGL 2 garantiert ≥ 4096²)
- [x] 3.3 Anisotropie auf `getMaxAnisotropy()` (gedeckelt) setzen
- [ ] 3.4 Etiketten von Regalen innerhalb `FAR_CM` vorladen (zurückgestellt: erst nach Browser-Prüfung entscheiden, ob nötig)

## 4. Prüfung

- [x] 4.1 `npm test` und Build grün
- [ ] 4.2 Browser-Prüfung: keine Flaschen hinter Regalen, Etiketten ab ~3 m scharf, flüssig auf Mobil-Viewport
