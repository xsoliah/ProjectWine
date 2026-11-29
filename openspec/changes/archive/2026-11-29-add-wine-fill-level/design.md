# Design

## Context

- `web/src/app/shared/bottle-3d.ts`: Die Einzelansicht baut die Flasche aus einer `LatheGeometry` (Außenkontur `outline` je Formtyp). Der Glaskörper nutzt `glass` (undurchsichtig) bzw. `clearGlass` (transparent, `opacity` 0,4) für Weißwein (`isClearGlass`). Etikett, Korken, Folie und Draht sind eigene Meshes in `group`; `clearMeshes()` räumt beim Neuaufbau auf.
- `web/src/app/shared/rack-3d-look.ts`: `GLASS_PALETTES` legt Glasfarben je Weintyp und Tönung fest; `CLEAR_GLASS` enthält die Transparenz-Einstellungen.
- `web/src/app/shared/rack-3d.ts`: Regal mit Flaschen; die Glasmaterialien kommen aus `rack-3d-look.ts`.
- Es gibt kein Datenfeld für eine Restmenge oder Füllhöhe am Wein. Die Füllhöhe ist daher eine feste visuelle Konstante.
- Laufende Änderungen greifen auf dieselben Dateien zu: `realistic-wine-bottles` (Glasmaterial, Burgunderform, Kapsel) und `add-red-bottle-transparency` (Rotwein-Deckkraft 0,75).

## Goals / Non-Goals

**Goals**
- Sichtbarer Weinkörper mit Spiegel in Einzelansicht und Regal, mit gleicher Füllhöhe.
- Weinfarbe je Weintyp, ohne Änderung der Glasfarben.
- Rein clientseitig, keine Datenänderung.

**Non-Goals**
- Keine echte Füllmenge pro Flasche (Restmenge, geöffnet/leer). Das wäre eine eigene Datenänderung.
- Keine Flüssigkeitsphysik, keine Wellen oder Schwappen-Animation.
- Kellerraum (`cellar-room-3d`) bleibt bei seinen Farbpunkten.

## Decisions

### 1. Weinkörper als Lathe-Geometrie aus der Flaschenkontur
Der Wein wird aus derselben Außenkontur wie das Glas erzeugt, radial leicht nach innen versetzt (Glasstärke, Richtwert ca. 5 %), und nur bis zur Füllhöhe abgeschnitten. Dadurch passt der Wein auch zu Burgunder- und Sektformen, ohne eine zweite Formdefinition.

### 2. Spiegel als Kreisfläche auf der Füllhöhe
Eine `CircleGeometry` mit dem Radius der Kontur auf Füllhöhe bildet den Spiegel. Sie ist leicht glänzend (niedrige Rauheit), damit sie bei gedrehter Flasche erkennbar ist.

### 3. Füllhöhe als feste Konstante
Die Füllhöhe ist eine Konstante (Richtwert: Schulteransatz, ca. 85 % der Körperhöhe) in einem gemeinsamen Modul, damit Einzelansicht und Regal denselben Wert nutzen. Sie liegt im Hals-Schulter-Bereich, damit der Hals leer bleibt.

### 4. Weinfarbe über eine eigene Palette
Neben `GLASS_PALETTES` eine Palette `WINE_COLORS` je `WineType`, unbekannte Typen fallen auf eine neutrale Farbe zurück (wie `glassColor`).

### 5. Sichtbarkeit durch das Glas (offene Entscheidung)
Der Wein ist nur sichtbar, wenn das Glas durchscheinend ist. Weißwein nutzt bereits `clearGlass` (0,4). Für Rot, Rosé, Schaumwein und Sonstige liegt die Glasdeckkraft heute bei 1 (undurchsichtig). Optionen:
- **A (Empfehlung):** Alle Weintypen nutzen eine durchscheinende Glasschicht mit einer typabhängigen Deckkraft, bei Rotwein etwa 0,75 wie in `add-red-bottle-transparency`. Der Wein bleibt durch das dunkle Glas sichtbar.
- **B:** Undurchsichtiges Glas bleibt, Wein wird nicht sichtbar. Das Feature würde für diese Typen wirkungslos bleiben. Nicht empfohlen.

**Entschieden:** Option A. Dunkles Glas wird durchscheinend, Rotwein mit ca. 0,75 Deckkraft.

### 6. Rendering-Reihenfolge
Der Wein wird vor dem Glas gezeichnet (`renderOrder` unter dem Glas), damit die durchscheinende Glasschicht darüber liegt. Der Spiegel bekommt `depthWrite: false`, wenn die Glasschicht transparent ist.

## Risks / Trade-offs

- **Konflikt mit laufenden Änderungen:** `realistic-wine-bottles` und `add-red-bottle-transparency` ändern dasselbe Glasmaterial. Reihenfolge abstimmen oder die Umsetzung nach deren Archivierung starten.
- **Rendering-Artefakte bei Transparenz:** Mehrere transparente Schichten (Glas, Wein, Spiegel) können sich überlagern. Mit `renderOrder` und `depthWrite` beherrschbar; Sichtprüfung nötig.
- **Performance im Regal:** Viele zusätzliche Meshes. Wenn das Regal instanziiert, ist ein weiterer Instanz-Mesh günstig; andernfalls gemeinsame Geometrie und Material je Typ verwenden.

## Entschiedene Fragen

- Sichtbarkeit durch dunkles Glas: Option A (durchscheinend, siehe Entscheidung 5).
- Schaumwein: bekommt einen eigenen Weinkörper in `sparkling-bottle.ts` (siehe Tasks), gleiche Füllhöhe und Weinfarbe Hellgold.
