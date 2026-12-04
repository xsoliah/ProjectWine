## Why

Beim Wechsel zwischen „Übersicht“ und „Begehen“ wurden Wände zur falschen Zeit durchsichtig: die Vorderwand war beim Hineinfliegen schon undurchsichtig, solange die Kamera noch draußen war, und beim Rückflug zur Übersicht wurde eine Seitenwand durchsichtig, bis die Kamera wieder in ihrer Grundstellung war.

## What Changes

- Beim Begehen und während jeder Kamerafahrt ist eine Wand nur durchsichtig, solange die Kamera außerhalb dieser Wand steht.
- In der ruhenden Übersicht bleiben die Wände auf der Seite der Kamera wie bisher durchsichtig.

## Capabilities

### New Capabilities

### Modified Capabilities

- `cellar-room-walk`: neue Anforderung zur Sichtbarkeit der Wände beim Wechsel der Ansicht.

## Impact

Nur `web/src/app/shared/cellar-room-3d.ts` (`updateWalls`, Ende der Kamerafahrt). Bereits umgesetzt und in main gemergt.
