## Context

`app.html` rendert eine einzige `<nav>`: Auf dem Handy eine untere Leiste mit bis zu zehn Links (per CSS-Klassen `mobile-hidden`, `desktop-only`, `label-short`/`label-long` zurechtgebogen), ab 960 px eine Seitenleiste. `App.section()` ordnet die URL einem Bereich zu und setzt `aria-current`. Die Seiten Einstellungen, Länder & Regionen und Rebsorten liegen unter dem Bereich „settings“.

## Goals / Non-Goals

**Goals:**
- Mobil genau fünf Tabs, gut lesbar, ohne Schriftverkleinerung auf 0,625 rem.
- Desktop bleibt visuell und funktional unverändert.
- Keine Seite und keine bestehende Route entfällt.

**Non-Goals:**
- Kein Umbau der Seiteninhalte, kein Zusammenlegen von Seiten zu einer Komponente.
- Kein Backend; Archiv-Umschalter im Keller bleibt eine spätere Option.

## Decisions

- **Zwei Link-Gruppen in einer `<nav>`**: „Übersicht“ und „Keller“ sind gemeinsam. Desktop-Links (Regale, Kellerraum, Essen, Entwürfe, Archiv, Verkostungen, Feed, Freunde, Einstellungen) tragen `desktop-only`; die mobilen Tabs „Proben“, „Feed“, „Mehr“ tragen `mobile-only`. Alternative (ein Link je Bereich mit zwei aria-current-Regeln) wurde verworfen: Die Aktiv-Logik unterscheidet sich je Gerät, getrennte Links sind klarer. Die gemeinsamen Links „Übersicht“ und „Keller“ nutzen `mobileTab()`; auf dem Desktop ergibt das dieselbe Markierung wie `section()`, nur `/more` markiert dort nichts.
- **Aktiver Tab als eigene Funktion `mobileTab()`** neben `section()`: `cellar` für /cellar, /cellar-room, /wines und /racks; `tastings` für /tastings und /food; `feed` für /feed, /friends und /users; `more` für /more, /drafts, /archive, /settings, /origins, /grapes. `section()` bleibt für den Desktop unverändert.
- **Umschalter als kleine Standalone-Komponente** `app-section-switch` mit Eingaben (zwei oder drei Einträge: Beschriftung + Route) und `aria-current`, gestaltet als Segmented Control in voller Breite (aktiver Teil gefüllt); oben auf den Seiten Keller, Regale, Kellerraum, Verkostungen, Essen, Feed und Freunde, per CSS ab 960 px ausgeblendet. Er ersetzt die bisherige `app-social-tabs` (auf dem Desktop reichen die Seitenleisten-Links).
- **Mehr-Seite `/more`** unter dem `authGuard`, Gruppen („Keller“: Entwürfe, Archiv; „App“: Einstellungen) mit Icon, Beschriftung, kurzer Beschreibung, optionalem Zähler und Pfeil; nutzt den vorhandenen `CaptureCountsService`. Auf dem Desktop nicht verlinkt, aber erreichbar; kein Redirect nötig.
- **Abzeichen**: Das bestehende `.badge`-Muster vom Entwürfe-Link wandert auf den Tab „Mehr“ (nur mobil).
- **CSS**: Mobil-Sonderregeln für sieben bis acht Einträge (kleine Schrift, `label-short`, `mobile-hidden`, `also-active`) entfallen; Schrift der Tabs wird auf ca. 0,75 rem angehoben. `label-long`/`label-short` werden nicht mehr gebraucht.

## Risks / Trade-offs

- **Weniger direkter Zugriff** auf Archiv, Entwürfe, Regale, Kellerraum, Freunde → ein Tipp mehr; Abzeichen auf „Mehr“ gleicht Entwürfe aus.
- **Einstellungen-Pfad geändert**: Mobil früher direkt über „Mehr“-Tab, jetzt Mehr → Einstellungen. Akzeptiert.
- **Regal-Detail/Verkostung erfassen** haben keinen Umschalter; der Tab bleibt trotzdem aktiv, Zurück führt zur Liste.
- **Desktop-Regressionsgefahr** durch geteilten Template-Code → Desktop-Prüfung bei 1440 px ist Pflichtschritt.

## Migration Plan

Reiner Frontend-Change, kein Datenbestand betroffen; Rollback über Revert.
