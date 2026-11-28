## 1. 3D-Komponente

- [x] 1.1 In `web/src/app/shared/rack-3d.ts` Ausgabe `rowDeselected` ergänzen
- [x] 1.2 `onPointerUp` anpassen: Kein Treffer bei gewählter Reihe ohne Zoom sendet `rowDeselected`; Fach der gewählten Reihe ohne Flasche sendet `rowDeselected` (bzw. `emptyTapped` im Zoom); andere Reihe wählt weiter aus
- [x] 1.3 Hilfetext der 3D-Fläche um das Einfahren per Tipp ins Leere ergänzen

## 2. Regal-Seite

- [x] 2.1 In `rack-detail.html` `(rowDeselected)` an die 3D-Komponente binden und `selectedRow` auf `null` setzen
- [x] 2.2 Knopf „Reihe einfahren“ im `canvas-wrap` einbauen (nur bei gewählter Reihe ohne Zoom, `aria-label`, Tastaturbedienung) und so positionieren, dass er keine anderen Bedienelemente überdeckt

## 3. Tests und Prüfung

- [x] 3.1 Unit-Test für die Tipp-Auswertung ergänzen (Leertipp, Fach der gewählten Reihe, andere Reihe, Zoom), sofern die Logik als reine Funktion herausgelöst werden kann
- [ ] 3.2 Im Browser prüfen: Tipp auf Hintergrund und Rand fährt ein, Knopf fährt ein, Ziehen/Zoomen wählt nicht ab, Flaschenzoom unverändert, „Bewegung reduzieren“
