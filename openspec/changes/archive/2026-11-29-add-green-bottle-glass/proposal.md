# Proposal

## Why

Die 3D-Flaschen wirken beim Glas fast schwarz (Rotwein, Schaumwein, Sonstige) oder blass (Weißwein). Echte Weinflaschen sind aus grünem Glas, das im Licht erkennbar grün schimmert. Mit etwas mehr Grün würden die Flaschen realistischer aussehen. Weil das Geschmackssache ist, soll die Tönung zusätzlich einstellbar sein.

## What Changes

- **Grünlicheres Flaschenglas:** Die Glasfarben für Rotwein, Schaumwein, Sonstige und (leicht) Weißwein werden in Richtung klassisches Flaschengrün verschoben. Rosé, Süßwein und Likörwein behalten ihre Farbe, weil deren Flaschen üblicherweise klar bzw. bernsteinfarben sind.
- **Einstellung „Flaschenglas“:** In den Einstellungen wählt man zwischen „Grünlich“ (neue Vorgabe) und „Dunkel“ (bisheriges Aussehen). Die Wahl wirkt sofort in der Einzel-, Regal- und Kellerraum-3D-Ansicht und wird auf dem Gerät gemerkt.
- **Keine Änderung der Daten:** Flaschenform, Etikett, Maße und Server bleiben unberührt; es ändert sich nur die Darstellungsfarbe.

## Capabilities

### New Capabilities
- `bottle-glass-tint`: Glasfarbe der 3D-Flaschen je Weintyp und die gerätebezogene Einstellung „Flaschenglas“ (Grünlich/Dunkel).

### Modified Capabilities
<!-- Keine: die Capability bottle-appearance der Änderung realistic-wine-bottles liegt noch nicht unter openspec/specs/; die Glasfarben werden hier eigenständig beschrieben. -->

## Impact

- `web/src/app/shared/rack-3d-look.ts`: `GLASS_BY_TYPE` wird zu zwei Paletten (grünlich/dunkel) mit Zugriffsfunktion.
- `web/src/app/shared/bottle-3d.ts`, `rack-3d.ts`, `cellar-room-3d.ts`: lesen die Palette der Einstellung statt der festen Tabelle und färben bei Wechsel neu ein.
- `web/src/app/core/`: neuer kleiner Dienst für die Einstellung (Muster wie `ThemeService`/`StorageService`).
- `web/src/app/pages/settings/`: Auswahl „Flaschenglas“.
- Tests: `rack-3d-look.spec.ts` (Paletten), Test für den Einstellungsdienst.
- Keine API-, Datenbank- oder Server-Änderung.
