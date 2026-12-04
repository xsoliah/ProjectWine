# Design

## Context

- `web/src/app/shared/cellar-room-3d.ts` (`CellarRoom3d`) zeigt den Raum mit `OrbitControls` (ohne Pan) um einen festen Zielpunkt. Die Flaschen sind ein `InstancedMesh` aus Flaschenböden je Regal. `focusRack()` fährt die Kamera per `flyTo()` vor ein Regal. Der Modus „Anordnen“ schaltet die Controls beim Ziehen ab.
- Die Raumdaten (`CellarRoom`/`RoomRack`/`RoomSlot`) enthalten je Fach nur das Nötigste für die Übersicht. Name, Etikett und Flaschenform eines Weins liefert erst ein volles `Rack` (`api.getRack`, beim Freund der entsprechende Freundes-Endpunkt).
- `web/src/app/shared/rack-3d.ts` (`Rack3d`) baut ein einzelnes Regal mit detaillierten Flaschen (Formen aus `bottle-forms`, `LabelAtlas`, Glas aus `rack-3d-look.ts`). Es enthält die Ausfahr-Animation (`slidePose`, `applyPull`), den Flaschenzoom (`focusTarget`/`focusDistance`, `moveCamera`) und Treffer auf Flaschen (`hitBottle`). Kamera, Renderer und Bauen des Regals stecken in derselben Komponente.
- `pages/rack-detail/` enthält die Weinbeschreibungsleiste, die Nachbarnavigation (`neighborSlot`, `rowPosition`, `focusKeyAction`) und die Fach-Aktionen.
- Die Seite `cellar-room` wird auch im Freundes-Keller (`pages/user-profile/`) schreibgeschützt verwendet.

## Goals / Non-Goals

**Goals:**
- Ego-Steuerung mit Kollision auf allen Geräten, ohne neue Bibliothek.
- Die Regal-Interaktion im Raum verhält sich genauso wie in der Regal-Einzelansicht und nutzt denselben Code.
- Die Übersicht bleibt bei vielen Regalen flüssig.

**Non-Goals:**
- Kein Pointer-Lock bzw. keine „Maus fangen“-Steuerung. Umsehen geht nur durch Ziehen, damit Klicks auf Flaschen weiter funktionieren.
- Keine Treppen, Höhenunterschiede, Schwerkraft oder Springen. Der Boden ist eben.
- Kein Durchgang durch die Tür und kein Wechsel in andere Räume.
- Die Regal-Einzelansicht ändert sich für den Benutzer nicht.

## Decisions

### 1. Zwei Kamerasteuerungen statt einer umgebauten OrbitControls
In der Übersicht bleiben die bestehenden `OrbitControls`. Für „Begehen“ kommt ein eigener, kleiner `WalkController` dazu: Er hält Position und Yaw/Pitch, liest Eingaben (Tastatur, Ziehen, Joystick, Tipp-Ziel) und bewegt die Kamera bildratenunabhängig mit `dt` aus der Renderschleife. Beim Moduswechsel wird der eine Controller abgeschaltet und der andere eingeschaltet; die Kamera fährt mit `flyTo()` zwischen den Posen.
- *Alternative:* `PointerLockControls` aus three/examples. Verworfen, weil Pointer-Lock Klicks auf Flaschen und die Bedienung auf Touch-Geräten verhindert.
- *Alternative:* `OrbitControls` mit Pan und sehr kleinem Abstand. Verworfen, weil das kein Gehen ist und sich auf Augenhöhe nicht stabil anfühlt.

### 2. Kollision in 2D auf dem Grundriss
Wände und Regal-Grundflächen werden als Rechtecke (in cm, aus `placement` und Drehung) um den Mindestabstand von 25 cm vergrößert. Die Bewegung wird getrennt nach x und z gegen diese Rechtecke geprüft. So gleitet die Kamera an Hindernissen entlang. Eine reine Funktion `resolveWalk(from, delta, obstacles)` in `cellar-room-walk.ts` lässt sich ohne WebGL testen. Für das Gehen per Tipp sucht dieselbe Funktion den letzten freien Punkt auf der Strecke. Eine Wegfindung um Hindernisse herum gibt es nicht, die Kamera bleibt davor stehen.

### 3. Regal-Baustein aus `Rack3d` herauslösen
Bauen, Synchronisieren, Ausfahren und Treffer-Test eines Regals wandern aus `Rack3d` in eine Klasse `RackModel` (Object3D plus Zustand, ohne eigene Kamera und ohne eigenen Renderer). `Rack3d` verwendet sie unverändert weiter (Regressionsschutz durch die vorhandenen Tests). `CellarRoom3d` setzt `RackModel`-Instanzen an die Platzierung der Regale in der Raumszene. `LabelAtlas` und die Glasmaterialien gibt es je Szene einmal.
- *Alternative:* Ausfahren und Zoom im Raum neu bauen. Verworfen, weil das Verhalten doppelt gepflegt werden müsste und auseinanderliefe.

### 4. Detailstufen je Regal
Jedes Regal im Raum hat zwei Darstellungen: das bisherige `InstancedMesh` mit Flaschenböden und, bei Bedarf, ein `RackModel`. Ein Regal wechselt auf Detail, wenn es in „Begehen“ höchstens 3 m entfernt ist oder eine seiner Reihen ausgefahren ist. Den Wechsel zurück gibt es erst ab 3,5 m (Hysterese gegen Flackern). Für das Detail wird das volle `Rack` einmal je Seitenbesuch nachgeladen und zwischengespeichert. Bis es da ist, bleibt die einfache Darstellung, und Antippen wartet auf die Daten. Nach Fach-Aktionen wird das `Rack` neu geladen.

### 5. Weinbeschreibung als gemeinsame Komponente
Die Leiste aus `rack-detail` (Beschreibung, Position, „Vorherige“/„Nächste“, „Fach-Aktionen“, „Zum Wein“) wird zu `shared/bottle-sheet` mit Eingaben `slot`, `wine`, `position`, `readonly` und Ausgaben für die Navigation und die Aktionen. `rack-detail` und `cellar-room` verwenden beide diese Komponente. Die Fach-Aktionen (`ConsumeDialog` usw.) öffnet weiter die jeweilige Seite.

### 6. Zustand der Seite
`cellar-room` bekommt die Signale `view: 'overview' | 'walk'`, `selectedRow: { rackId, row } | null` und `focusedSlotId`. `CellarRoom3d` erhält sie als Inputs und meldet Treffer (Boden, Regal, Flasche) als Outputs, wie `Rack3d` heute. Der Standort vor dem Zoom wird in `CellarRoom3d` gemerkt, damit „Zurück zur Reihe“ dorthin zurückführt.

### 7. Eingaben
- **Tastatur:** Die Keydown/Keyup-Listener hängen am Canvas-Container, nicht am `window`. Eingabefelder und Dialoge stehlen dadurch keine Tasten. Damit die Pfeiltasten nicht scrollen, wird beim Begehen `preventDefault` aufgerufen. Im Flaschenzoom gehören die Pfeiltasten der Nachbarnavigation, nicht dem Gehen.
- **Ziehen vs. Tippen:** Die bestehende Schwelle für Ziehen gegen Tippen (wie in `Rack3d`) wird wiederverwendet. Ein Tipp prüft die Treffer in dieser Reihenfolge: zuerst Flasche, dann Regal, dann Boden.
- **Joystick:** Ein DOM-Overlay (kein 3D) mit Pointer-Events und `touch-action: none`. Er erscheint nur bei `(pointer: coarse)`. Seine Pointer-ID wird getrennt von der Wisch-Geste geführt, damit beide gleichzeitig funktionieren.

## Risks / Trade-offs

- [Viele Detailregale gleichzeitig (kleiner Raum, viele volle Regale)] → Höchstens 4 `RackModel` gleichzeitig. Die nächstgelegenen gewinnen, die übrigen bleiben einfach.
- [Das Herauslösen von `RackModel` bricht die Regal-Einzelansicht] → Erst refaktorieren und die vorhandenen Tests und die Abnahme der Regalansicht bestehen, dann den Raum anbinden.
- [Bewegungsübelkeit beim Gehen] → Mäßige Geschwindigkeit, keine Kopfbewegung beim Gehen, sanftes Beschleunigen und Abbremsen (etwa 150 ms). „Bewegung reduzieren“ schaltet die automatischen Fahrten ab.
- [Das Etikett ist aus der Ferne unscharf, weil der Atlas klein ist] → Für das Lesen gibt es den Flaschenzoom, der Atlas bleibt wie in `Rack3d`.
- [Zwei Controller auf derselben Kamera] → Immer nur einer aktiv. Beim Umschalten wird die Pose aus der Kamera übernommen.

## Migration Plan

Reines Frontend ohne Datenänderung. Der Rückbau ist ein Revert. Weil die Übersicht Startansicht bleibt, ändert sich für Benutzer, die „Begehen“ nicht wählen, nichts.
