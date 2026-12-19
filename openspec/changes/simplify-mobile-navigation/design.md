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

- **Zwei Link-Gruppen in einer `<nav>`**: Alle Desktop-Links (Übersicht, Keller, Regale, Kellerraum, Essen, Entwürfe, Archiv, Verkostungen, Feed, Freunde, Einstellungen) tragen `desktop-only`; die mobilen Tabs „Keller“ (öffnet `/`), „Proben“, „Hinzufügen“ (öffnet `/wines/new`), „Feed“, „Mehr“ tragen `mobile-only`. Alternative (ein Link je Bereich mit zwei aria-current-Regeln) wurde verworfen: Die Aktiv-Logik unterscheidet sich je Gerät, getrennte Links sind klarer.
- **Aktiver Tab als eigene Funktion `mobileTab()`** neben `section()`: `add` für /wines/new (vor allen anderen geprüft); `tastings` für /tastings und /food; `feed` für /feed, /friends und /users; `more` für /more, /archive, /settings, /origins, /grapes; alles andere (/, /cellar, /wines, /racks, /cellar-room, /drafts) ist `cellar`. `section()` bleibt für den Desktop unverändert.
- **Umschalter als kleine Standalone-Komponente** `app-section-switch` mit Eingaben (zwei bis vier Einträge: Beschriftung + Route) und `aria-current`, gestaltet als Segmented Control in voller Breite (aktiver Teil gefüllt); oben auf den Seiten Übersicht, Keller, Regale, Kellerraum, Verkostungen, Essen, Feed und Freunde, per CSS ab 960 px ausgeblendet. Er ersetzt die bisherige `app-social-tabs` (auf dem Desktop reichen die Seitenleisten-Links).
- **Mehr-Seite `/more`** unter dem `authGuard`, Gruppen („Keller“: Archiv; „App“: Einstellungen) mit Icon, Beschriftung, kurzer Beschreibung, optionalem Zähler und Pfeil; nutzt den vorhandenen `CaptureCountsService`. Auf dem Desktop nicht verlinkt, aber erreichbar; kein Redirect nötig.
- **Entwürfe**: Karte mit Zähler oben auf der Übersicht (nur mobil, nur wenn Entwürfe vorhanden); das bestehende `.badge`-Muster vom Entwürfe-Link wandert auf den mobilen Tab „Keller“.
- **Hinzufügen-Tab**: goldener runder Knopf in der Mitte, öffnet vorerst den bestehenden Ablauf; der neue Zweck-Ablauf (Einlagern / Verkosten / Merkliste) ist ein eigener Change.
- **CSS**: Mobil-Sonderregeln für sieben bis acht Einträge (kleine Schrift, `label-short`, `mobile-hidden`, `also-active`) entfallen; Schrift der Tabs wird auf ca. 0,75 rem angehoben. `label-long`/`label-short` werden nicht mehr gebraucht.

## Risks / Trade-offs

- **Weniger direkter Zugriff** auf Archiv, Entwürfe, Regale, Kellerraum, Freunde → ein Tipp mehr; Abzeichen am Tab „Keller“ und die Karte auf der Übersicht gleichen Entwürfe aus.
- **Einstellungen-Pfad geändert**: Mobil früher direkt über „Mehr“-Tab, jetzt Mehr → Einstellungen. Akzeptiert.
- **Regal-Detail/Verkostung erfassen** haben keinen Umschalter; der Tab bleibt trotzdem aktiv, Zurück führt zur Liste.
- **Desktop-Regressionsgefahr** durch geteilten Template-Code → Desktop-Prüfung bei 1440 px ist Pflichtschritt.

## Migration Plan

Reiner Frontend-Change, kein Datenbestand betroffen; Rollback über Revert.
