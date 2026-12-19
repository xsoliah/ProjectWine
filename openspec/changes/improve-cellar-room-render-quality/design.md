## Context

Der Kellerraum (`cellar-room-3d.ts`) zeigt jedes Regal als einfaches Modell (InstancedMesh-Zylinder, 30 cm lang, Radius 3,7 cm, vorne bündig bei `d/2 - L/2 - 1,5 cm`). Nahe Regale (≤ `NEAR_CM` = 300 cm, Hysterese `FAR_CM` = 350 cm, max. 4) werden durch Detailmodelle aus `rack-model.ts` ersetzt. Deren Etiketten liegen in einem gemeinsamen `CanvasTexture`-Atlas (2048², Kacheln 128×171 px, Anisotropie 4).

Beobachtete Ursachen:
1. **Herausragen**: Die Zylinderlänge ist fix; ist ein Regal flacher als ~31,5 cm, ragt das Ende hinten heraus.
2. **Unschärfe**: 128×171 px pro Etikett ist niedrig; Mipmaps über den Atlas mischen benachbarte Kacheln (keine Ränder), dadurch matschig/farbig aus der Distanz. Erst sehr nah wird Mip-Level 0 genutzt – das deckt sich mit „scharf erst ab ~1 m“.

## Goals / Non-Goals

**Goals:** keine Flasche außerhalb des Regalkörpers; Etiketten ab ~3 m scharf; keine spürbare Leistungseinbuße auf Mobilgeräten.

**Non-Goals:** neues Beleuchtungs-/Schattenmodell, Postprocessing, Änderung der Detail-Abstände im Spec.

## Decisions

- **Flaschenlänge clampen**: Länge = `min(BOTTLE_LENGTH, d - 2·Inset)`, Position vorne bündig. Alternative (Flasche skalieren über Instanzmatrix) ist gleichwertig; wir nehmen die Instanz-Skalierung in z, damit die Geometrie geteilt bleibt.
- **Detailmodell prüfen**: Im Detailmodell die Flaschen-z-Ausdehnung gegen die Regaltiefe begrenzen (gleiches Prinzip, ggf. Flasche nach vorne schieben statt kürzen, damit der Hals hinten im Regal bleibt).
- **Atlas**: Kacheln auf 256×342 px (Atlas 4096² nur, wenn `maxTextureSize` ≥ 4096, sonst weniger Kacheln bzw. 2048 beibehalten), je Kachel 4–8 px Gutter mit gestrecktem Randpixel, `anisotropy = renderer.capabilities.getMaxAnisotropy()` (gedeckelt auf 8–16). Alternative Einzeltexturen pro Etikett verworfen (mehr Draw-Calls).
- **Vorladen**: Labels der Detailregale starten mit dem Laden, sobald ein Regal in `FAR_CM` kommt, damit beim Umschalten nicht kurz das neutrale Etikett erscheint.

## Risks / Trade-offs

- Größerer Atlas → mehr GPU-Speicher (4096² RGBA ≈ 64 MB mit Mips) → bei schwachen Geräten Fallback auf 2048.
- Kürzere Flaschen in flachen Regalen wirken minimal anders – akzeptabel, sie sind von vorne kaum unterscheidbar.

## Open Questions

- Bestätigen beim Umsetzen per Browser, dass die Unschärfe tatsächlich vom Atlas kommt (und nicht vom Umschaltabstand); falls doch der Abstand, `NEAR_CM` nur intern feinjustieren.
