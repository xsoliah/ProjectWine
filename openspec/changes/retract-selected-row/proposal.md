## Why

In der 3D-Ansicht eines Regals fahren die Flaschen einer Reihe heraus, sobald man sie antippt. Wieder einfahren lässt sich die Reihe aber nur über das „Reihe schließen“-Kreuz im Seitenpanel. Ein Tipp auf eine Stelle ohne Flasche (Regalrand, leeres Fach der gewählten Reihe, Hintergrund) bewirkt nichts bzw. wählt dieselbe Reihe erneut. Das fühlt sich so an, als käme man nicht mehr zurück.

## What Changes

- Ein Tipp auf eine Stelle ohne Flasche in der 3D-Ansicht fährt die ausgewählte Reihe wieder ein: Hintergrund, Regalrand und leeres Fach der gewählten Reihe. Ein Fach einer anderen Reihe wählt weiterhin diese Reihe.
- Zusätzlich erscheint, solange eine Reihe ausgefahren ist, ein kleiner Knopf „Reihe einfahren“ direkt auf der 3D-Fläche. Er ist per Tastatur erreichbar.
- Im Flaschenzoom bleibt das Verhalten: Tipp ins Leere geht zurück zur Reihenansicht (nicht gleich ganz einfahren).

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `wine-racks`: Anforderung „Reihe antippen zeigt ihre Weine“ wird um das Einfahren per Tipp ins Leere und per Knopf auf der 3D-Fläche ergänzt.

## Impact

- `web/src/app/shared/rack-3d.ts` (Tipp-Auswertung, neues Ereignis für „Leertipp in Reihenansicht“)
- `web/src/app/pages/rack-detail/rack-detail.html` / `.ts` / Styles (Knopf, Handler)
- Keine Änderungen an Backend oder Datenmodell.
