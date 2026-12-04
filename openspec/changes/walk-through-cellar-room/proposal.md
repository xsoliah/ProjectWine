# Proposal

## Why

Die 3D-Ansicht des Kellerraums kreist heute um einen festen Punkt: Man kann den Raum nur von außen drehen und zoomen, aber nicht zwischen den Regalen hindurchgehen. Wer im Raum eine Flasche finden oder ansehen will, muss in die Regal-Einzelansicht wechseln und verliert dabei den Überblick, wo im Keller er gerade steht. Der Kellerraum soll sich anfühlen wie ein echter Gang durch den eigenen Keller.

## What Changes

- Neuer Modus „Begehen“ im Kellerraum: Kamera auf Augenhöhe in Ego-Perspektive. Gehen per WASD/Pfeiltasten, Umsehen per Maus-Ziehen; auf dem Handy virtueller Joystick zum Gehen und Wischen zum Umsehen; auf allen Geräten Tippen auf den Boden = dorthin gehen. Wände und Regale halten die Kamera auf (keine Kollision durch Regale oder aus dem Raum).
- Die bisherige Übersicht (von oben auf den ganzen Raum) bleibt als Ansicht „Übersicht“ erhalten und ist Ausgangspunkt beim Öffnen; ein Umschalter wechselt zwischen „Übersicht“ und „Begehen“. „Ansicht zurücksetzen“ führt zur Übersicht.
- Vor einem Regal stehend lassen sich direkt in der Raumszene Reihen antippen: Die Flaschen fahren heraus und richten sich mit dem Etikett zum Betrachter auf, wie in der Regal-Einzelansicht. Eine Flasche antippen zoomt auf sie, die Weinbeschreibung erscheint unten, und mit „Vorherige“/„Nächste“ lässt sich durch die Reihe blättern. „Fach-Aktionen“ und „Zum Wein“ funktionieren wie dort.
- Flaschen im Raum zeigen aus der Nähe Form, Glasfarbe und Etikett (wie im Regal); aus der Ferne bleibt die einfache Darstellung, damit die Szene flüssig bleibt.
- Antippen eines Regals in der Übersicht fährt die Kamera vor das Regal und wechselt in „Begehen“; die Infoleiste mit „Regal öffnen“ bleibt.
- Im Freundes-Keller ist Begehen ebenfalls möglich, aber ohne Fach-Aktionen.

## Capabilities

### New Capabilities
- `cellar-room-walk`: Durch den 3D-Kellerraum in Ego-Perspektive gehen und an den Regalen im Raum Reihen ausfahren, Flaschen zoomen und durchblättern.

### Modified Capabilities
- `cellar-room`: „Kellerraum in 3D ansehen“ (Übersicht statt einziger Ansicht, Umschalter, Detaildarstellung der Flaschen aus der Nähe) und „Regal im Raum antippen“ (Kamera fährt vor das Regal in den Modus „Begehen“).

## Impact

- Frontend: `web/src/app/shared/cellar-room-3d.ts` (Kamerasteuerung, Kollision, Reihen-/Flascheninteraktion, Detail-Flaschen), `web/src/app/pages/cellar-room/` (Umschalter, Joystick, Weinbeschreibungsleiste, Fach-Aktionen), `web/src/app/pages/user-profile/` (Freundes-Keller, nur lesend).
- Wiederverwendung aus `rack-3d.ts`/`rack-3d-look.ts` (Ausfahr-Animation, Flaschenmodelle, Etiketten, Nachbarnavigation) und der Weinbeschreibung aus `pages/rack-detail/` – voraussichtlich als gemeinsame Bausteine herausgelöst.
- Kein Backend- und kein API-Wechsel: Regalbelegung und Weindaten werden über die vorhandenen Endpunkte geladen.
- Leistung: mehr Detailgeometrie im Raum; Detailflaschen nur in der Nähe bzw. für die ausgewählte Reihe.
