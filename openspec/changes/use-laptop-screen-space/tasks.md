# Tasks

## 1. Breite Inhaltsfläche

- [x] 1.1 In `web/src/styles.css` die Klasse `.page-wide` ergänzen (ab 960 px `width: min(100%, 100rem)`, darunter wie `.page`) und `--view3d-height` definieren (Standard `min(70dvh, 36rem)`, ab 960 px `clamp(28rem, 100dvh - 11rem, 60rem)`); verifizieren, dass `ng build` ohne Fehler läuft
- [ ] 1.2 `.page-wide` auf den Seiten Keller, Archiv, Regale, Regal-Detail und Kellerraum setzen (zusätzlich zu `.page stack`); verifizieren im Browser bei 1440 px Breite, dass der Inhalt breiter als 56 rem ist und bei 800 px unverändert bleibt
- [ ] 1.3 `dx-data-grid` auf volle Containerbreite setzen und prüfen, dass im Keller bei 1440 px alle Standardspalten ohne horizontales Scrollen sichtbar sind

## 2. 3D-Ansichten

- [x] 2.1 `rack-3d.ts`, `cellar-room-3d.ts` und `bottle-3d.ts` auf `height: var(--view3d-height)` umstellen; verifizieren, dass auf dem Handy (375 px) die Höhe unverändert bleibt
- [ ] 2.2 Zweispalter anpassen: Kellerraum `minmax(0, 3fr) minmax(18rem, 1fr)`, Regal-Detail Panel `22rem`, jeweils ab 960 px; verifizieren bei 1440×800, dass die 3D-Fläche den Platz nutzt und Reset-Schaltfläche sowie Hilfezeile sichtbar sind
- [ ] 2.3 Fokus auf eine Flasche (Beschreibungsleiste) und Seitennavigation zwischen Flaschen in der größeren Regalansicht prüfen und bei Abweichung `FOCUS_INSET`/Leistenhöhe nachziehen; verifizieren per Browser-Test bei 1440×800 und 1280×600
- [x] 2.4 Bestehende Frontend-Tests ausführen (`npm test` in `web/`) und bei Bedarf einen Unit-Test für die gewählten Höhen/Breiten ergänzen, falls Logik ausgelagert wurde; verifizieren, dass alle Tests grün sind

## 3. Abschluss

- [ ] 3.1 Alle Seiten bei 375 px, 768 px, 1440 px und 1920 px im Browser durchsehen (hell/dunkel) und Screenshots der Szenarien aus `specs/laptop-layout/spec.md` gegenprüfen
