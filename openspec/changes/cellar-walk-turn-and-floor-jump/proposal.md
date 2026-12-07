# Proposal

## Why

Im Modus „Begehen“ des Kellerraums laufen die Pfeiltasten links/rechts seitwärts. Intuitiver ist es, sich mit links/rechts zu drehen, wie man es aus vielen Spielen und Rundgängen kennt. Außerdem muss man heute erst „Begehen“ wählen und dann zur gewünschten Stelle laufen – ein Klick auf den Boden in der Übersicht soll direkt dorthin springen.

## What Changes

- Pfeiltasten links/rechts drehen im Modus „Begehen“ den Blick (gleichmäßige Drehgeschwindigkeit, unabhängig von der Bildrate) statt seitwärts zu gehen. A/D bleiben seitwärts gehen.
- In der „Übersicht“ wechselt ein Klick/Tipp auf eine freie Bodenstelle in den Modus „Begehen“ und die Kamera fährt an diese Stelle auf Augenhöhe, Blick in die Richtung, in die die Übersichtskamera schaute.
- Liegt die geklickte Stelle in einem Regal oder zu nah an einer Wand, steht man an der nächsten freien Stelle.
- Klick auf ein Regal in der Übersicht wählt weiterhin das Regal. Im Modus „Anordnen“ springt ein Bodenklick nicht.

## Capabilities

### New Capabilities

### Modified Capabilities
- `cellar-room-walk`: Pfeiltasten links/rechts drehen statt seitwärts zu gehen; neuer Einstieg ins Begehen per Bodenklick in der Übersicht.

## Impact

- `web/src/app/shared/cellar-room-3d.ts`: Tastenbelegung, Drehung in `stepWalk`, Tap-Verarbeitung in `onPointerUp` der Übersicht, Hinweis- und Ansagetexte.
- `web/src/app/shared/cellar-room-walk.ts` (+ Spec): ggf. Hilfsfunktion für Blickrichtung aus der Übersichtskamera.
- Keine Backend- oder Datenänderungen.
