# Tasks

## 1. Auswertung

- [x] 1.1 `pages/cellar/cellar.stats.ts`: `byType`, `byCountry` und `tiles` aus `CellarStats` entfernen, `racks` und `byWindow` behalten; `cellar.stats.spec.ts` anpassen (Szenarien Regal mit Inhalt, Ohne Fach, Trinkfenster) – Verifikation: `npm test` für diese Datei grün

## 2. Übersicht

- [x] 2.1 `Overview`: Weinliste zusätzlich laden (parallel zu `getStatistics`, eigener Ladezustand und Fehlerhinweis), `cellarStats(wines, year)` berechnen – Verifikation: Dev-Server zeigt Daten; ein Fehler in einem Teil blockiert den anderen nicht
- [x] 2.2 Abschnitt „Regale“ (Karten wie bisher: Name, Flaschen, Weinarten, Regionen mit „+ n weitere“, Wert bzw. „Wert unbekannt“) und Abschnitt „Trinkfenster“ (`StatList`) unterhalb des Diagramms; Tipp → Navigation nach `/cellar` mit `view=table` und serialisiertem Filter; Styles aus `cellar-stats.css` übernehmen; leerer Keller zeigt weiter nur den Hinweis – Verifikation: Klick auf Regalkarte öffnet die gefilterte Tabelle; Hell/Dunkel und 375 px im Browser geprüft
- [x] 2.3 Test: Regalkarte und Trinkfenster-Zeile erzeugen den erwarteten Filter in der Zieladresse – Verifikation: `npm test` grün

## 3. Keller

- [x] 3.1 Kellerseite: Ansicht „Statistik“ entfernen (`views: ['tiles','table']`, `ViewSwitch` mit zwei Ansichten, Statistik-Zweig und Banner „Zurück zur Statistik“ in `cellar.html`/`cellar.ts`), `cellar-stats.ts`/`.css` löschen; gemerktes bzw. URL-`stats` → `tiles` – Verifikation: Test für `ListViewState` mit `view=stats` und zwei Ansichten; `npm run build` ohne Fehler
- [x] 3.2 README-Abschnitt „Ansichten“ anpassen (Keller: Kacheln · Tabelle; Statistik auf der Übersicht; Archiv behält Statistik) – Verifikation: README nennt keine Keller-Statistik-Ansicht mehr

## 4. Abschluss

- [x] 4.1 Gesamtprüfung im Browser: Übersicht (alle Gruppierungen, Drill, Regalkarte, Trinkfenster), Keller ohne Statistik-Umschalter, Archiv unverändert, Konsole ohne Fehler; `npm test` und `npm run build` grün – Verifikation: Ergebnis in der Zusammenfassung des Apply-Laufs

## Workflow follow-up

- `replace-pivot-with-statistics` zuerst abschließen (oder dessen offene Aufgabe 2.3 streichen); beim Archivieren dieses Changes die Keller-Anforderungen aus `list-statistics` per REMOVED-Delta entfernen und `openspec validate` ausführen.
