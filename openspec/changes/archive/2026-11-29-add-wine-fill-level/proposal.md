# Proposal

## Why

In den 3D-Ansichten wirken Weinflaschen leer bzw. wie massive Körper: Man sieht die Flasche, aber nicht, dass Wein darin ist. Eine sichtbare Füllhöhe macht die 3D-Darstellung glaubwürdiger und zeigt auf einen Blick, dass die Flasche gefüllt ist. Die Füllhöhe ist rein visuell; es gibt dafür keine Mengenangabe in den Daten.

## What Changes

- **Simulierter Wein in der Flasche:** Jede Weinflasche in der 3D-Einzelansicht zeigt einen Weinkörper im Glas, der bis zu einer festen Füllhöhe im Hals-Schulter-Bereich reicht, darüber Luft.
- **Sichtbarer Flüssigkeitsspiegel:** Der Weinspiegel ist als horizontale Fläche erkennbar; die Oberfläche wird im Glas von oben bzw. leicht schräg sichtbar, wenn die Flasche gedreht wird.
- **Weinfarbe je Weintyp:** Die Farbe des simulierten Weins folgt dem Weintyp (z. B. Rot dunkel-rubin, Weiß hellgelb, Rosé lachsrosa, Schaumwein hellgold). Die Glasfarbe und Tönung bleiben unverändert.
- **Gleiche Wirkung im Regal:** Die Flaschen im Regal (`rack-3d`) zeigen dieselbe Füllhöhe, damit Einzelansicht und Regal übereinstimmen.
- **Sichtbarkeit durch das Glas:** Der Füllstand ist nur erkennbar, wenn das Glas den Inhalt zeigt. Weißwein ist bereits durchscheinend; bei den übrigen, heute undurchsichtigen Glasfarben (Rot, Rosé, Schaumwein, Sonstige) muss das Glas so weit durchscheinend werden, dass der Wein sichtbar bleibt. Wie stark, ist eine offene Entscheidung (siehe Design).
- **Nicht betroffen:** Etiketten, Kapsel, Korken, Flaschenform, Datenmodell, API und Datenbank bleiben unverändert. Der Kellerraum (`cellar-room-3d`) bleibt bei seinen Farbpunkten.

Annahmen (bitte bei der Umsetzung bestätigen):
- Die Füllhöhe ist für alle Flaschen gleich (z. B. ca. 85 % der Flaschenhöhe im Körper bis zur Schulter); es gibt keine erfasste Restmenge.
- Schaumwein (eigene Komponente `sparkling-bottle`) bekommt denselben Weinkörper und dieselbe Füllhöhe (durch Nutzer bestätigt).
- Dunkles Glas wird durchscheinend, damit der Füllstand sichtbar ist (durch Nutzer bestätigt, siehe Design).

## Capabilities

### New Capabilities
- `bottle-fill-level`: Simulierter Weinkörper mit sichtbarem Flüssigkeitsspiegel in der 3D-Flasche (Einzelansicht und Regal), farbig nach Weintyp.

### Modified Capabilities
<!-- Keine: Die Anforderungen an Glas-Transparenz (realistic-wine-bottles, add-red-bottle-transparency) bleiben unverändert, es ändert sich nur das Innere der Flasche. -->

## Impact

- `web/src/app/shared/bottle-3d.ts`: Zusätzliche Mesh-Gruppe für den Weinkörper und den Spiegel innerhalb des Glaskörpers; Material je Weintyp; Aufbau zusammen mit dem Glaskörper neu erzeugen.
- `web/src/app/shared/rack-3d.ts`: Instanziierte Weinkörper je Flaschenreihe bzw. Flaschenposition, sofern das Regal die Flaschen instanziiert.
- `web/src/app/shared/sparkling-bottle.ts`: Gleicher Weinkörper und Spiegel für die Schaumweinflasche.
- `web/src/app/shared/rack-3d-look.ts`: Farben des Weins je Weintyp (neben `GLASS_PALETTES`) und Füllhöhe.
- Tests: Unit-Tests für Füllhöhen- und Farbfunktionen (Rack-Look-Spec bzw. neue Spec für die Füllgeometrie); Sichtprüfung in der Einzel- und Regalansicht.
- Abhängigkeit: Die noch offenen Änderungen `realistic-wine-bottles` und `add-red-bottle-transparency` ändern dieselben Dateien (`bottle-3d.ts`, `rack-3d.ts`, `rack-3d-look.ts`). Die Umsetzung sollte nach deren Abschluss erfolgen oder eng abgestimmt werden.
- Keine API-, Datenbank- oder Server-Änderung.
