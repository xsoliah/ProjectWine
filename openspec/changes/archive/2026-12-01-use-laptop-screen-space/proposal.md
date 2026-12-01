# Proposal

## Why

Auf dem Laptop bleibt der Großteil des Bildschirms ungenutzt: Jede Seite ist auf eine Spalte von 56 rem begrenzt (wie auf dem Handy), die 3D-Ansichten sind höchstens 36 rem hoch, und Tabellen sind unnötig schmal und müssen früh scrollen. Dadurch kommen Tabellen und vor allem die 3D-Ansichten (Regal, Kellerraum, Flasche) nicht zur Geltung und sind schwerer zu bedienen.

## What Changes

- Auf breiten Bildschirmen (Laptop, ab ca. 960 px neben der Seitennavigation) nutzen Seiten mit Tabellen, Kacheln und 3D-Ansichten die verfügbare Breite deutlich weiter aus, statt in einer 56-rem-Spalte zu stehen. Lesetexte, Formulare und Detailseiten bleiben lesbar schmal.
- Die Tabellenansicht (Keller, Archiv, Regale) füllt die volle Inhaltsbreite und zeigt dadurch mehr Spalten ohne horizontales Scrollen.
- Die 3D-Ansichten (Regal, Kellerraum, Flasche) werden auf großen Bildschirmen höher und breiter und passen sich der Fensterhöhe an, sodass sie den sichtbaren Bereich füllen.
- Die Regalseite zeigt 3D-Ansicht und Seitenpanel nebeneinander mit mehr Platz für die 3D-Fläche; der Kellerraum gibt der 3D-Fläche den Löwenanteil.
- Handy und Tablet (unter 960 px) bleiben unverändert.

## Capabilities

### New Capabilities
- `laptop-layout`: Verhalten der Seitenlayouts auf breiten Bildschirmen: Inhaltsbreite je Seitentyp, Platznutzung von Tabellen und 3D-Ansichten.

### Modified Capabilities

(keine; bestehende Funktionen ändern sich nicht, nur ihre Platznutzung auf breiten Bildschirmen)

## Impact

- Frontend `web/` (Angular): globale Layoutklassen in `web/src/styles.css` (`.page`), Seiten-CSS von Keller, Archiv, Regale, Regal-Detail und Kellerraum, die Hostgrößen der 3D-Komponenten `rack-3d.ts`, `cellar-room-3d.ts`, `bottle-3d.ts` sowie `dx-data-grid.ts`.
- Kein Backend, keine API, keine Datenbank, keine neuen Abhängigkeiten.
- Berührt dieselben Dateien wie die offenen Changes `add-cellar-door-and-rack-podium` und `navigate-focused-bottles` (3D-Komponenten); Reihenfolge beim Zusammenführen beachten.
