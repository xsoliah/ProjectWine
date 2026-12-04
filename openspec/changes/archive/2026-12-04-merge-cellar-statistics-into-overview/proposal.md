## Why

Keller-Statistik (Ansicht „Statistik“ im Keller) und Startseite „Übersicht“ zeigen heute dasselbe zweimal: Flaschen, Weine und Wert als Kennzahlen sowie die Verteilung nach Weinart und Land/Region. Zwei Orte für dieselbe Auswertung verwirren und müssen doppelt gepflegt werden.

## What Changes

- **Übersicht wird die eine Statistik-Seite des Kellers.** Sie behält Kennzahlen und Verteilungs-Diagramm (Weintyp, Land › Region, Winzer, Rebsorte, Cuvée) und übernimmt, was nur die Keller-Statistik hatte:
  - **Regale:** je Regal (und „Ohne Fach“) eine Karte mit Flaschen, Weinarten, Regionen und geschätztem Wert;
  - **Trinkfenster:** Aufteilung der Flaschen nach Trinkfenster als Liste.
- Ein Tipp auf eine Regalkarte oder Trinkfenster-Zeile öffnet die Keller-Tabelle mit passendem Filter.
- **BREAKING (Oberfläche):** Die Ansicht „Statistik“ im Keller entfällt; der Umschalter dort zeigt nur „Kacheln · Tabelle“. Eine gemerkte oder in der Adresse stehende Ansicht „Statistik“ öffnet „Kacheln“. Die Aufteilungen „Nach Weinart“ und „Nach Land und Region“ der Keller-Statistik entfallen (das Diagramm deckt sie ab), ebenso das „Zurück zur Statistik“ im Keller.
- Der Gesamtwert erscheint nur noch einmal (Übersicht, „Gesamtwert (Einkaufspreis)“).
- Die Statistik des Archivs bleibt unverändert.

Nicht Teil: Statistik des Archivs, Filter auf der Übersicht, neue Diagramme, Backend-Änderungen.

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `cellar-statistics`: Übersicht zeigt zusätzlich Regalinhalt und Trinkfenster mit Aufschlüsselung in die Keller-Tabelle; der Keller bietet keine eigene Statistik-Ansicht mehr.

## Impact

- Übersicht: `web/src/app/pages/overview/*` (Weinliste laden, Regal- und Trinkfenster-Abschnitt, Navigation in die Tabelle).
- Keller: `pages/cellar/cellar.ts|html` (Statistik-Zweig, Banner „Zurück zur Statistik“), `shared/view-switch.ts` (Einsatz mit zwei Ansichten); `cellar-stats.ts` entfällt, `cellar.stats.ts` bleibt als Auswertung für die Übersicht (Weinart-/Länderlisten entfallen); `core/list-view-state.ts` (Fallback für „stats“ im Keller).
- Abhängigkeit: Der laufende Change `replace-pivot-with-statistics` führt die Keller-Statistik (Spec `list-statistics`) ein und ist noch nicht archiviert. Dessen Keller-Anforderungen werden beim Archivieren dieses Changes durch REMOVED-Deltas ersetzt (siehe tasks.md „Workflow follow-up“).
- Kein Backend, keine neuen Daten.
