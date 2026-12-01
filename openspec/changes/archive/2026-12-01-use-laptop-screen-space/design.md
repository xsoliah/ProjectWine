# Design

## Context

Alle Seiten nutzen die globale Klasse `.page` (`web/src/styles.css`, `width: min(100%, 56rem)`, zentriert). Ab 960 px steht links eine 15 rem breite Navigation (`main.with-nav` mit `padding-left: 15rem`). Die 3D-Hosts (`rack-3d.ts`, `cellar-room-3d.ts`) haben `height: min(70dvh, 36rem)`, `bottle-3d.ts` `min(65dvh, 30rem)`. Alle drei beobachten ihre Größe bereits per `ResizeObserver` und passen Renderer und Kamera an. Regal-Detail (`.three.with-panel`, ab 900 px 1fr + 20 rem) und Kellerraum (`.layout:has(.stage)`, ab 960 px 2fr + 1fr) haben schon Zweispalter, die aber in der 56-rem-Spalte eingeengt sind. Tabellen sind `dx-data-grid` mit `display: block`. Motivation: siehe proposal.md.

## Goals / Non-Goals

**Goals:**
- Breite Übersichtsseiten und 3D-Ansichten nutzen den Laptop-Bildschirm deutlich besser.
- Reine CSS-Änderung mit einer zentralen Stellschraube für Breite und einer für die 3D-Höhe.
- Handy/Tablet (< 960 px) bleibt pixelgleich.

**Non-Goals:**
- Kein neues Navigationskonzept, keine einklappbare Seitenleiste.
- Kein Vollbildmodus für 3D, keine Änderung an Kamera, Interaktion oder Inhalten der 3D-Szenen.
- Keine Umgestaltung von Formular- und Lesetextseiten.

## Decisions

1. **Zusätzliche Layoutklasse `.page-wide` statt `.page` zu verbreitern.** `.page-wide` setzt ab 960 px `width: min(100%, 100rem)` (Obergrenze 100 rem ≈ 1600 px, damit Ultrawide-Monitore nicht auseinanderlaufen); darunter erbt sie das Verhalten von `.page`. Angewandt auf Keller, Archiv, Regale, Regal-Detail und Kellerraum; alle anderen Seiten (u. a. Entwürfe, Einstellungen, Formulare) bleiben bei `.page`. *Alternative:* `.page` global verbreitern: würde Formulare und Lesetexte unleserlich breit ziehen. Die Seitenpolsterung bleibt gleich.

2. **3D-Höhe über eine CSS-Variable `--view3d-height`.** In `styles.css` mit Standard `min(70dvh, 36rem)` (Handy-Verhalten) und ab 960 px `clamp(28rem, 100dvh - 11rem, 60rem)`; die 3D-Hosts lesen `height: var(--view3d-height)`. So bleiben die Komponenten unabhängig von der Seite und die Höhe richtet sich nach der Fensterhöhe (Kopfzeile + Polsterung ≈ 11 rem), mit Mindesthöhe 28 rem für niedrige Fenster. Bottle-3d nutzt dieselbe Variable. *Alternative:* feste `vh`-Werte je Komponente: dupliziert Zahlen und passt nicht zu Seiten mit zusätzlicher Kopfzeile.

3. **Zweispalter gewichten die 3D-Fläche.** Regal-Detail: ab 960 px `minmax(0, 1fr) 22rem` bleibt (Panel fest, 3D nimmt den Rest). Kellerraum: Verhältnis von 2fr/1fr auf `minmax(0, 3fr) minmax(18rem, 1fr)`. Beides nur in Media Queries ab 960 px.

4. **Tabellen füllen den Container.** `dx-data-grid` bekommt `width: 100%` und `columnAutoWidth` bleibt; auf `.page-wide` steht dadurch mehr Breite zur Verfügung. Spalten werden nicht mit fester Breite gesetzt, damit gespeicherte Nutzerlayouts erhalten bleiben. Horizontales Scrollen bleibt auf schmalen Bildschirmen erhalten (DevExtreme-Standard).

5. **Wein-Detailseite bleibt `.page`**, nur die Flaschenansicht wird über `--view3d-height` höher. *Alternative:* Zweispalter mit Flasche links: eigener Change.

## Risks / Trade-offs

- [Sehr hohe 3D-Fläche verdrängt Bedienelemente unter dem Bild] → Höhe an `dvh` koppeln, Obergrenze 60 rem, Mindesthöhe 28 rem; per Browser-Test bei 1440×800 und 1280×600 prüfen.
- [Breite Tabellen werden bei wenigen Spalten leer wirken] → akzeptiert; Spalten verteilen sich über die Breite, Obergrenze 100 rem begrenzt das.
- [Merge-Konflikte mit `add-cellar-door-and-rack-podium` und `navigate-focused-bottles`, die dieselben 3D-Dateien ändern] → Änderungen hier bleiben im `styles`-Block der Komponenten minimal (nur die Höhenzeile).
- [Fokus-Ansicht der Flasche (Beschreibungsleiste, FOCUS_INSET in `rack-3d-look.ts`) rechnet mit Prozent der Höhe] → bleibt gültig, weil sie relativ zur Hosthöhe arbeitet; im Browser prüfen.
