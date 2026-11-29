# Proposal

## Why

Rotwein-Flaschen wirken in der 3D-Ansicht wie undurchsichtige, fast schwarze bzw. dunkelgrüne Körper. Echtes Rotweinglas ist dunkel, aber leicht durchscheinend, sodass Licht und Hintergrund an den Rändern sichtbar werden. Weißwein ist mit der Änderung `realistic-wine-bottles` bereits durchscheinend; Rotwein soll dem Look leicht angenähert werden, ohne so durchsichtig zu werden wie Weißwein.

## What Changes

- **Leicht durchscheinendes Rotweinglas:** Rotweinflaschen erhalten das transparente Glasmaterial mit einer deutlich höheren Deckkraft als Weißwein (Vorschlag: ca. 0,75 statt 0,4), damit die Flasche dunkel bleibt und nur leicht Licht durchlässt.
- **Gleiche Wirkung in allen 3D-Ansichten:** Einzelansicht und Regal zeigen das Rotweinglas gleich. Der Kellerraum bleibt bei undurchsichtigen Farbpunkten (wie bei Weißwein).
- **Keine Änderung der Farben, Daten oder Formen:** Die Glasfarbe (Tönung „Grünlich“/„Dunkel“), die Flaschenform und die Kapsel bleiben unverändert. Nur die Deckkraft des Rotweinglases ändert sich.
- **Nicht betroffen:** Weißwein (bleibt bei seiner Deckkraft), Rosé, Schaumwein, Süß-, Likörwein und Sonstige bleiben undurchsichtig.

## Capabilities

### New Capabilities
- `red-bottle-translucency`: Leichte Durchsichtigkeit des Rotweinglases in der 3D-Ansicht (Einzelansicht und Regal), abgegrenzt vom durchscheinenden Weißweinglas.

### Modified Capabilities
<!-- Keine im Hauptbestand: Die Anforderung „Andere Weintypen bleiben undurchsichtig“ liegt in der noch nicht archivierten Änderung realistic-wine-bottles (bottle-appearance). Sie nennt Rotwein ausdrücklich als undurchsichtig; siehe Impact. -->

## Impact

- `web/src/app/shared/rack-3d-look.ts`: Materialwahl je Weintyp. Rotwein bekommt eine eigene Deckkraft (neben der Konstante `CLEAR_GLASS` für Weiß).
- `web/src/app/shared/bottle-3d.ts`: Einzelansicht wählt für Rotwein das leicht transparente Material.
- `web/src/app/shared/rack-3d.ts`: Im Regal eigene Instanzgruppe für Rotwein mit dem leicht transparenten Material, damit Rotwein nicht die Deckkraft von Weißwein erbt.
- Tests: `rack-3d-look.spec.ts` (bisher „nur Weiß transparent“ wird zu „Weiß und Rotwein mit unterschiedlicher Deckkraft“) und Regal-Tests für die neue Instanzgruppe.
- **Abhängigkeit:** Die noch offene Änderung `realistic-wine-bottles` enthält die Anforderung „Rotwein bleibt undurchsichtig“. Beim Archivieren muss diese Anforderung auf den neuen Stand gebracht werden (Reihenfolge: `realistic-wine-bottles` zuerst archivieren und dann dieses Delta anwenden, oder beide zusammen abstimmen).
- Keine API-, Datenbank- oder Server-Änderung.
