## Why

In der 3D-Ansicht des Kellerraums gibt es sichtbare Renderfehler: Die vereinfachten Flaschenböden ragen bei flacheren Regalen hinten aus dem Regal heraus, und Flaschen/Etiketten wirken erst scharf, wenn man etwa 1 m vor dem Regal steht – obwohl die Detaildarstellung schon ab ca. 3 m greifen soll.

## What Changes

- Vereinfachte Flaschen im Raum (`cellar-room-3d.ts`) werden an die Regaltiefe angepasst: Länge und Position so, dass keine Flasche hinten (oder seitlich) aus dem Regalkörper ragt.
- Detail-Flaschen im Raum ragen ebenfalls nicht hinten heraus (Prüfung des Detailmodells gegen die Regaltiefe).
- Etiketten im Raum werden aus der Entfernung schärfer dargestellt: höhere Atlas-Kachelauflösung, Mipmaps ohne Ausbluten zwischen den Kacheln (Padding/Gutter), höhere Anisotropie.
- Der Übergang einfach → Detail wird sichtbar ruhiger: Detailregale werden früh genug geladen, dass sie bei ca. 3 m bereits mit Etikett erscheinen.

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `cellar-room-walk`: „Flaschen aus der Nähe im Detail“ wird um Anforderungen an Schärfe und an das Nicht-Herausragen der Flaschen ergänzt.

## Impact

- `web/src/app/shared/cellar-room-3d.ts` (einfache Flaschen, Detail-Platzierung)
- `web/src/app/shared/rack-model.ts`, `rack-3d-look.ts` (Etiketten-Atlas, Textur-Filter)
- ggf. `web/src/app/shared/cellar-room-walk.ts` (Detail-Abstände)
- Keine API- oder Datenänderung.
