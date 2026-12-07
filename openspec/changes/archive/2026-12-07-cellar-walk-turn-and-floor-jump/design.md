# Design

## Context

`cellar-room-3d.ts` hält gedrückte Tasten in `keys`; `WALK_KEYS` bildet jede Taste auf `[forward, strafe]` ab, `walkInput()` summiert, `stepWalk(dt)` bewegt. In der Übersicht endet ein Tipp in `onPointerUp` mit `rackTapped.emit(this.rackAt(event))` (bei Boden `null` → Auswahl aufheben). Der Wechsel in „Begehen“ nutzt `lastWalk`/`nextPitch` und `view.set('walk')` (wie `focusRack`), die Kamerafahrt in `enterView` beachtet bereits „Bewegung reduzieren“.

## Goals / Non-Goals

**Goals:**
- Pfeiltasten links/rechts drehen, A/D gehen weiterhin seitwärts.
- Bodenklick in der Übersicht springt in „Begehen“ an diese Stelle.

**Non-Goals:**
- Keine Änderung an Maus-Ziehen, Touch-Joystick oder Wischen.
- Kein Bodenklick-Sprung im Keller-Grundriss (2D) oder in der Regal-Einzelansicht.

## Decisions

- **Drehtasten getrennt von Gehtasten:** `ArrowLeft`/`ArrowRight` aus `WALK_KEYS` entfernen und in eine neue Tabelle `TURN_KEYS` (−1/+1) aufnehmen. `stepWalk` dreht `walk.yaw` um `TURN_SPEED_RAD_PER_S (≈ π/2) * dt * richtung` (positive yaw = links, siehe `cellar-room-walk.ts`). Drehen bricht `autoWalk` ab wie andere Eingaben. `onKeyDown` muss die Pfeiltasten weiterhin als Bewegungstasten erkennen (preventDefault), und die „läuft noch“-Prüfung der Renderschleife (`keys.size > 0`) deckt Drehen bereits ab. Alternative „auch A/D drehen“ verworfen: Seitwärtsgehen bliebe sonst nur über den Joystick.
- **Bodenpunkt:** In `onPointerUp` der Übersicht, wenn `rackAt(event)` null ist, kein Arrangieren aktiv (`!canArrange()`) und kein Tür-/Regal-Ziehen: Strahl mit der Bodenebene y = 0 schneiden (`pointerRay` + `Plane`). Liegt der Treffer außerhalb des Raumrechtecks, wie bisher nur Auswahl aufheben. Sonst Punkt in cm, mit `nearestFree` (bzw. bestehender Hilfsfunktion in `cellar-room-walk.ts`) auf eine freie Stelle schieben.
- **Blickrichtung:** yaw aus der horizontalen Projektion der Übersichtskamera-Blickrichtung (`atan2(-dir.x, -dir.z)`), als reine Funktion `yawFromDirection` in `cellar-room-walk.ts` mit Unit-Test. Pitch = `WALK_PITCH`.
- **Wechsel:** `lastWalk = pose; nextPitch = WALK_PITCH; rackTapped.emit(null); view.set('walk')` – derselbe Weg wie `focusRack`, damit Wände, Fov, Ansage und „Bewegung reduzieren“ unverändert funktionieren.
- **Texte:** Ansage in „Begehen“ zu „Mit W/S oder Pfeil hoch/runter gehen, A/D seitwärts, Pfeil links/rechts drehen, durch Ziehen umsehen.“ ändern; Übersichtshinweis um „Klick auf den Boden springt in den Raum“ ergänzen.

## Risks / Trade-offs

- Bisher hob ein Bodentipp in der Übersicht nur die Regalauswahl auf; jetzt springt er zusätzlich. Wer nur abwählen wollte, landet im Raum → mit „Übersicht“ schnell zurück; die Auswahl wird trotzdem aufgehoben.
- Auf Touch-Geräten kann ein kurzer Tipp beim Zoom-Start als Sprung gelten → Toleranz `TAP_TOLERANCE` und Ein-Finger-Bedingung beibehalten.
