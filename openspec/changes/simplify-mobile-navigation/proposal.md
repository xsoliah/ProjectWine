## Why

Die mobile Navigationsleiste hat inzwischen bis zu zehn Einträge (Übersicht, Keller, Regale, Kellerraum, Essen, Entwürfe, Archiv, Proben, Freunde, Mehr). Auf 375 px ist sie überfüllt: winzige Schrift, kaum Platz je Eintrag. Auf dem Handy sollen höchstens fünf Einträge in der Leiste stehen; der Desktop gefällt dem Benutzer so, wie er ist.

## What Changes

- **Nur mobil (unter 960 px)**: Die untere Leiste zeigt genau fünf Einträge: **Übersicht, Keller, Proben, Feed, Mehr**.
- **Keller** fasst „Keller“, „Regale“ und „Kellerraum“ zusammen: Auf diesen Seiten steht mobil oben ein Umschalter „Keller | Regale | Kellerraum“ (Segmented Control); der Tab „Keller“ ist auf allen aktiv. Der doppelte Knopf „Kellerraum“ im Kopf der Regale-Seite entfällt mobil.
- **Proben** fasst „Verkostungen“ und „Wein zum Essen“ zusammen: Umschalter „Verkostungen | Essen“; der Tab „Proben“ ist auf beiden Seiten aktiv.
- **Feed** fasst „Feed“ und „Freunde“ zusammen: Umschalter „Feed | Freunde“ (ersetzt die bisherigen Feed/Freunde-Chips); der Tab „Feed“ ist auf Feed, Freunde und Profilen aktiv.
- **Mehr** wird eine neue Übersichtsseite (`/more`) mit den restlichen Bereichen in Gruppen mit kurzer Beschreibung: Keller (Entwürfe mit Zähler „fertig“, Archiv) und App (Einstellungen). Der Tab „Mehr“ zeigt ein Abzeichen, wenn Entwürfe fertig sind, und ist auf diesen Seiten aktiv.
- Der bisherige Sonderfall „Entwürfe nur bei vorhandenen Entwürfen in der Leiste“ entfällt; Entwürfe stehen immer in „Mehr“.
- **Desktop unverändert**: Die Seitenleiste ab 960 px behält alle bisherigen Einträge und Seiten; die Umschalter und die „Mehr“-Seite erscheinen dort nicht.
- Keine Seite wird entfernt, keine Route ändert sich; neu ist nur `/more`.

## Capabilities

### New Capabilities

_(keine)_

### Modified Capabilities

- `app-navigation`: Mobile Leiste mit fünf Einträgen (Übersicht, Keller, Proben, Feed, Mehr), zusammengefasste Bereiche mit Umschaltern, neue „Mehr“-Seite; ersetzt die Anforderungen zu „Kellerraum immer sichtbar“, „Entwürfe nur bei Entwürfen“ und „sieben Einträge in einer Leiste“.

## Impact

- Frontend (`web/src/app`): `app.html`, `app.ts`, `app.css` (Leiste, aktiver Tab je Bereich), neue Seite `pages/more`, Route `more` in `app.routes.ts`, kleine gemeinsame Umschalter-Komponente für die Seiten Keller, Regale, Kellerraum, Verkostungen, Essen, Feed und Freunde; die bisherige Komponente `social-tabs` entfällt.
- Kein Backend, keine Datenbank, keine API-Änderung.
- Betroffene Specs: `app-navigation`. `laptop-layout` bleibt gültig (Desktop unverändert).

## Annahmen (bitte prüfen)

- Archiv und Entwürfe liegen unter „Mehr“ und nicht im Keller; ein Umschalter „Bestand | Archiv“ im Keller wäre eine spätere Option.
- Freunde und Feed bleiben getrennte Seiten, beide über den Tab „Feed“ erreichbar.
