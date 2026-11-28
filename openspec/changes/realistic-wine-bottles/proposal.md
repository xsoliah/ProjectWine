# Proposal

## Why

Die 3D-Flaschen wirken noch nicht wie echte Flaschen. Weißwein erscheint als undurchsichtig matt-weißer Körper, obwohl echte Weißweinflaschen aus hellem bis grünlichem Glas sind und den Wein und das Licht durchscheinen lassen. Die Schulterform des Standard-Weißweins stammt von der Bordeaux-Flasche, die gerade bei Weißweinen aus Burgund und an der Mosel anders aussieht. Die Champagnerflasche ist im Großen und Ganzen stimmig, der Stopfen (Korkkopf) ist aber nur ein einfacher Zylinder und passt nicht zu einem echten Champagnerkorken.

## What Changes

- **Weißwein-Glas transparent:** Die Flasche eines Weißweins wird durchscheinend dargestellt, in hellem, leicht grünlichem Flintglas. Lichter und Reflexe bleiben sichtbar, die Flasche wirkt nicht mehr wie ein weißer Körper. Rotwein, Rosé, Schaumwein und Süß-/Likörwein bleiben in dieser Änderung unverändert.
- **Schulterform für Weißwein realistischer:** Der Standard-Weißwein bekommt die Schulterform der Burgunderflasche (abfallende, runde Schultern, schlankerer Hals) statt der Bordeaux-Form mit hohen Schultern. Die Bordeaux-Form bleibt wählbar. Die Riesling-Form (Flute) wird nicht als Standard gesetzt.
- **Champagnerstopfen realistisch:** Der Korkkopf der Champagnerflasche bekommt die Pilzform eines echten Champagnerkorkens: ein breiterer, leicht ausladender Kopf über dem Drahtkorb mit abgerundeter Oberseite. Folie und Drahtkorb bleiben erhalten.
- **Keine Änderung der Datenmodelle:** Flaschenform, Etikett und Maße bleiben gleich; es ändern sich nur Darstellung und Standardform.

## Capabilities

### New Capabilities
- `bottle-appearance`: Aussehen der 3D-Flaschen je Weintyp und Form: Transparenz und Farbe des Glases, Standardschulter des Weißweins und Form des Champagnerstopfens.

### Modified Capabilities
<!-- Keine: die Capabilities der laufenden Änderungen (wine-bottle-3d-view, sparkling-bottle-model) liegen noch nicht unter openspec/specs/ und werden hier nicht verändert. Siehe Impact. -->

## Impact

- `web/src/app/shared/rack-3d-look.ts`: `GLASS_BY_TYPE` für Weißwein (Farbe, Transparenz); der bestehende Test in `rack-3d-look.spec.ts` (hell, wenig gesättigt, grüner als gelb) muss zur neuen Farbe passen.
- `web/src/app/shared/bottle-3d.ts`: Glas-Material für Weißwein transparent (Materialeinstellungen, Sortierung, `depthWrite`).
- `web/src/app/core/bottle.ts`: Standardform für Weißwein (Schulterkurve) in `resolveForm` bzw. `BOTTLE_FORM_SPECS`; Server-Gegenstück („Standardflasche“) muss gleich bleiben.
- `web/src/app/shared/sparkling-bottle.ts`: Geometrie des Korkkopfs (`sparklingParts`, `CORK_BOTTOM`/`CORK_TOP`); Spec-Test für Champagner anpassen.
- `web/src/app/shared/cellar-room-3d.ts` und Regal-3D: nutzen dieselbe Glasfarbe über Instanzfarben; transparentes Glas dort ist nur eingeschränkt möglich (siehe design.md).
- Abhängigkeiten zu laufenden Änderungen: `add-sparkling-bottle-model`, `refine-sparkling-neck-and-bottle-type-picker`, `add-bottle-forms`, `add-bottle-3d-view`. Diese berühren dieselben Dateien; die Umsetzung muss nach deren Abschluss oder rebasiert erfolgen.
- Keine API-, Datenbank- oder Server-Änderung.
