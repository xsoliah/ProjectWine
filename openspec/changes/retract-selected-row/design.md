## Context

`rack-3d.ts` wertet Tipps in `onPointerUp` aus: erst `hitBottle()` (ausgefahrene Flasche → `bottleTapped`), dann Raycast auf die Fach-Treffer (`built.hits`). Trifft der Strahl nichts, wird nur im Flaschenzoom `emptyTapped` gesendet; sonst passiert nichts. Trifft er ein Fach, sendet die Komponente `rowSelected(row)`, auch wenn diese Reihe schon gewählt ist – das ändert nichts. Abwählen geht nur über das Kreuz im Seitenpanel (`selectedRow.set(null)` in `rack-detail.html`).

## Goals / Non-Goals

**Goals:**
- Ausgefahrene Reihe per Tipp ins Leere und per sichtbarem Knopf wieder einfahren.
- Bestehendes Flaschenzoom-Verhalten unverändert lassen.

**Non-Goals:**
- Kein Doppeltipp, keine neue Geste, keine Änderung der Animation.
- Keine Änderung am Seitenpanel (Kreuz bleibt).

## Decisions

- **Neues Ausgabe-Ereignis statt Wiederverwendung von `emptyTapped`.** `emptyTapped` heißt „zurück zur Reihenansicht“ (`clearFocus`). Für die Reihenansicht kommt `rowDeselected` dazu; `rack-detail` setzt dann `selectedRow` auf `null`. So bleibt die Zoom-Semantik getrennt.
- **Auswertung in `onPointerUp`:**
  - Kein Treffer, Reihe gewählt, nicht fokussiert → `rowDeselected`.
  - Kein Treffer, fokussiert → `emptyTapped` (wie bisher).
  - Fach-Treffer in der gewählten Reihe ohne Flasche (`hitBottle()` leer): fokussiert → `emptyTapped`, sonst → `rowDeselected`. Fach in anderer Reihe → `rowSelected` wie bisher.
  - Ziehen/Pinch zählt weiter nicht als Tipp (`TAP_TOLERANCE`, nur primärer Pointer), wählt also nie ab.
- **Knopf als Overlay im `canvas-wrap`** in `rack-detail.html`, sichtbar bei `selectedRow() !== null && !focusedSlot()`, mit `aria-label="Reihe einfahren"` und einem vorhandenen Icon. Position so, dass er weder den „Ansicht zurücksetzen“-Knopf noch die Navigationspfeile und das Sheet überdeckt. Er liegt in der Seiten-Template-Ebene, weil dort der Auswahl-Zustand lebt.
- **Hilfetext** in `rack-3d.ts` („Tippen wählt eine Reihe“) wird um „Tippen ins Leere fährt sie wieder ein“ ergänzt.

## Risks / Trade-offs

- Ein versehentlicher Tipp neben eine Flasche fährt die Reihe ein, obwohl man sie lesen wollte → akzeptiert; Wiederauswahl ist ein Tipp.
- Der schmale Regalrand liegt außerhalb der Fach-Treffer; ein Tipp dort gilt als „kein Treffer“ und wählt ab – gewollt.
