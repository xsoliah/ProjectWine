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

- **Zwei Link-Gruppen in einer `<nav>`**: „Übersicht“ und „Keller“ sind gemeinsam. Desktop-Links (Kellerraum, Essen, Entwürfe, Archiv, Verkostungen, Feed, Freunde, Einstellungen, Regale) tragen `desktop-only`; die mobilen Tabs „Regale“, „Proben“, „Mehr“ tragen `mobile-only`. Alternative (ein Link je Bereich mit zwei aria-current-Regeln) wurde verworfen: Die Aktiv-Logik unterscheidet sich je Gerät, getrennte Links sind klarer. Die Duplikate („Regale“ in beiden Gruppen) sind klein.
- **Aktiver Tab als eigene Funktion `mobileTab()`** neben `section()`: `cellar` für /cellar und /wines; `racks` für /racks und /cellar-room (Achtung: Präfixprüfung `/cellar-room` vor `/cellar`); `tastings` für /tastings und /food; `more` für /more, /feed, /friends, /users, /drafts, /archive, /settings, /origins, /grapes. `section()` bleibt für den Desktop unverändert.
- **Umschalter als kleine Standalone-Komponente** `app-section-switch` mit Eingaben (zwei Einträge: Beschriftung + Route) und `aria-current`; im Seitenkopf der vier Seiten eingebunden, per CSS ab 960 px ausgeblendet (`display: none`).
- **Mehr-Seite `/more`** unter dem `authGuard`, Liste aus Links mit Icon, Beschriftung und optionalem Zähler; nutzt den vorhandenen `CaptureCountsService`. Auf dem Desktop nicht verlinkt, aber erreichbar; kein Redirect nötig.
- **Abzeichen**: Das bestehende `.badge`-Muster vom Entwürfe-Link wandert auf den Tab „Mehr“ (nur mobil).
- **CSS**: Mobil-Sonderregeln für sieben bis acht Einträge (kleine Schrift, `label-short`, `mobile-hidden`, `also-active`) entfallen; Schrift der Tabs wird auf ca. 0,75 rem angehoben. `label-long`/`label-short` werden nicht mehr gebraucht.

## Risks / Trade-offs

- **Weniger direkter Zugriff** auf Archiv, Entwürfe, Feed → ein Tipp mehr; Abzeichen auf „Mehr“ gleicht Entwürfe aus.
- **Einstellungen-Pfad geändert**: Mobil früher direkt über „Mehr“-Tab, jetzt Mehr → Einstellungen. Akzeptiert.
- **Regal-Detail/Verkostung erfassen** haben keinen Umschalter; der Tab bleibt trotzdem aktiv, Zurück führt zur Liste.
- **Desktop-Regressionsgefahr** durch geteilten Template-Code → Desktop-Prüfung bei 1440 px ist Pflichtschritt.

## Migration Plan

Reiner Frontend-Change, kein Datenbestand betroffen; Rollback über Revert.
