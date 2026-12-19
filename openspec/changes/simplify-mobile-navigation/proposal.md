## Why

Die mobile Navigationsleiste hat inzwischen bis zu zehn Einträge (Übersicht, Keller, Regale, Kellerraum, Essen, Entwürfe, Archiv, Proben, Freunde, Mehr). Auf 375 px ist sie überfüllt: winzige Schrift, kaum Platz je Eintrag. Auf dem Handy sollen höchstens fünf Einträge in der Leiste stehen; der Desktop gefällt dem Benutzer so, wie er ist.

## What Changes

- **Nur mobil (unter 960 px)**: Die untere Leiste zeigt genau fünf Einträge: **Übersicht, Keller, Regale, Proben, Mehr**.
- **Regale** fasst „Regale“ und „Kellerraum“ zusammen: Auf beiden Seiten steht mobil oben ein Umschalter „Regale | Kellerraum“; der Tab „Regale“ ist auf beiden Seiten aktiv.
- **Proben** fasst „Verkostungen“ und „Wein zum Essen“ zusammen: Auf beiden Seiten steht mobil oben ein Umschalter „Verkostungen | Essen“; der Tab „Proben“ ist auf beiden Seiten aktiv.
- **Mehr** wird eine neue Übersichtsseite (`/more`) mit den restlichen Bereichen als Liste: Feed, Freunde, Entwürfe (mit Zähler „fertig“), Archiv, Einstellungen. Der Tab „Mehr“ zeigt ein Abzeichen, wenn Entwürfe fertig sind, und ist auf diesen Seiten aktiv.
- Der bisherige Sonderfall „Entwürfe nur bei vorhandenen Entwürfen in der Leiste“ entfällt; Entwürfe stehen immer in „Mehr“.
- **Desktop unverändert**: Die Seitenleiste ab 960 px behält alle bisherigen Einträge und Seiten; die Umschalter und die „Mehr“-Seite erscheinen dort nicht.
- Keine Seite wird entfernt, keine Route ändert sich; neu ist nur `/more`.

## Capabilities

### New Capabilities

_(keine)_

### Modified Capabilities

- `app-navigation`: Mobile Leiste mit fünf Einträgen, zusammengefasste Bereiche mit Umschaltern, neue „Mehr“-Seite; ersetzt die Anforderungen zu „Kellerraum immer sichtbar“, „Entwürfe nur bei Entwürfen“ und „sieben Einträge in einer Leiste“.

## Impact

- Frontend (`web/src/app`): `app.html`, `app.ts`, `app.css` (Leiste, aktiver Tab je Bereich), neue Seite `pages/more`, Route `more` in `app.routes.ts`, kleine gemeinsame Umschalter-Komponente für die Seiten Regale, Kellerraum, Verkostungen und Essen.
- Kein Backend, keine Datenbank, keine API-Änderung.
- Betroffene Specs: `app-navigation`. `laptop-layout` bleibt gültig (Desktop unverändert).

## Annahmen (bitte prüfen)

- Archiv und Entwürfe liegen unter „Mehr“ und nicht im Keller; ein Umschalter „Bestand | Archiv“ im Keller wäre eine spätere Option.
- Freunde und Feed bleiben getrennte Seiten, beide über „Mehr“ erreichbar.
- Die Bezeichnung des Tabs für Kellerraum/Regale lautet „Regale“.
