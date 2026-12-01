## Context

Siehe proposal.md – Why. Heute gibt es zwei Auswertungen: `pages/overview` (Server-Statistik über `ApiService.getStatistics`, Donut, Kennzahlen, Drill Land › Region / Cuvée) und `pages/cellar/cellar-stats` (client-seitig aus der geladenen Weinliste via `cellar.stats.ts`: Kennzahlen, Regalkarten, Listen Weinart / Land › Region / Trinkfenster, Tipp → `ListViewState.drill`). Doppelt sind Kennzahlen sowie die Aufteilung nach Weinart und Land/Region. Nur die Keller-Statistik hat Regalkarten und Trinkfenster; nur die Übersicht hat Winzer, Rebsorte, Cuvée und das Diagramm.

## Goals / Non-Goals

**Goals:** eine Stelle für die Keller-Statistik; Regal- und Trinkfenster-Auswertung bleiben erhalten; Aufschlüsseln in die Tabelle bleibt möglich.

**Non-Goals:** Filter/Suche auf der Übersicht, Archiv-Statistik, Backend-Änderung, Umbau des Diagramms.

## Decisions

1. **Übersicht ist das Ziel, nicht der Keller.** Sie ist Startseite und hat das Diagramm; die Statistik-Ansicht im Keller entfällt. Alternative (Übersicht in den Keller einbetten) verworfen: Die Startseite verlöre ihren Zweck, und Such-/Filterkopf des Kellers stünde vor einer Seite, die ihn nicht braucht.
2. **Datenquellen bleiben getrennt, Anzeige ohne Duplikate.** Kennzahlen und Diagramm weiter vom Server (`getStatistics`); Regalkarten und Trinkfenster client-seitig mit `cellarStats` aus der Weinliste, die die Übersicht zusätzlich lädt (gleicher Aufruf wie der Keller). Alternative: alles server-seitig neu – verworfen (Backend-Änderung; Regal-/Fachdaten liegen im Client-Modell).
3. **Entfallende Listen:** „Nach Weinart“ und „Nach Land und Region“ sind durch das Diagramm abgedeckt (Gruppierung Weintyp bzw. Land mit Drill auf Regionen). Die Wertangabe je Zeile geht dabei verloren – akzeptiert; der Gesamtwert bleibt als Kennzahl. `cellar.stats.ts` verliert `byType`, `byCountry` und `tiles`; `racks` und `byWindow` bleiben.
4. **Aufschlüsseln über die Adresse.** Ein Tipp navigiert nach `/cellar` mit `view=table` und serialisiertem Filter (`f`, Format aus `core/filter-expr`). `dr` wird nicht gesetzt, da es keine Keller-Statistik zum Zurückkehren gibt; der Browser-Zurück-Knopf führt zur Übersicht.
5. **Kellerliste ohne `stats`:** `ListViewConfig.views` des Kellers und `ViewSwitch` auf `['tiles','table']`; `parseView` fällt bei unzulässigem Wert auf `tiles` zurück (beim Umsetzen prüfen). Das Archiv behält `stats`.
6. `shared/stat-blocks` (`StatList`, `StatTiles`) bleiben für Archiv und die Trinkfenster-Liste.

## Risks / Trade-offs

- [Zwei Datenquellen auf der Übersicht] → parallel laden; Regal-/Trinkfenster-Abschnitt hat eigenen Ladezustand und Fehlerhinweis, Kennzahlen/Diagramm bleiben unabhängig nutzbar.
- [Filter wirken nicht mehr auf die Statistik] → bewusst; Filter bleiben in Kacheln und Tabelle.
- [Überlappung mit `replace-pivot-with-statistics`, dessen Keller-Teil (Aufgabe 2.3) noch offen ist] → Reihenfolge siehe tasks.md.
- [Lesezeichen mit `view=stats`] → Fallback auf Kacheln.
