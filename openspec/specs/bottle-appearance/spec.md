# bottle-appearance Specification

## Purpose

Legt fest, wie die 3D-Flaschen aussehen: ob das Glas eines Weins durchscheint, welche Farbe es hat, welche Standardschulter ein Weißwein bekommt und wie der Verschluss einer Champagnerflasche aussieht.

## Requirements

### Requirement: Weißwein-Glas ist durchscheinend
Das System SHALL das Glas einer Weißweinflasche in der 3D-Ansicht durchscheinend darstellen, sodass Licht und Hintergrund durch das Glas sichtbar bleiben. Die Flasche MUST nicht als undurchsichtiger, matter Körper erscheinen.

#### Scenario: Weißwein in der Einzelansicht
- **WHEN** der Benutzer eine Flasche mit dem Weintyp „Weißwein“ in der 3D-Ansicht öffnet
- **THEN** ist das Glas durchscheinend und der Hintergrund hinter der Flasche ist an der Flasche sichtbar

#### Scenario: Weißwein im Regal
- **WHEN** der Benutzer ein Regal mit einer ausgefahrenen Weißweinflasche öffnet
- **THEN** wird die Weißweinflasche durchscheinend dargestellt

### Requirement: Glasfarbe des Weißweins
Das System SHALL für Weißwein eine helle, leicht grünliche Glasfarbe (Flintglas) verwenden. Die Farbe MUST heller sein als die Farbe von Rotwein und MUST nicht gelb oder bräunlich erscheinen.

#### Scenario: Farbe der Weißweinflasche
- **WHEN** eine Weißweinflasche in der 3D-Ansicht gezeigt wird
- **THEN** ist das Glas hell und leicht grünlich, nicht bernsteinfarben

### Requirement: Andere Weintypen haben getöntes Glas
Das System SHALL für Rotwein, Rosé, Schaumwein, Süß- und Likörwein sowie für Sonstige ein dunkleres, getöntes Glas verwenden, das leicht durchscheinend ist (siehe `red-bottle-translucency` und `bottle-fill-level`); es ist weniger durchsichtig als das Weißweinglas.

#### Scenario: Rotwein ist dunkler als Weißwein
- **WHEN** der Benutzer eine Flasche mit dem Weintyp „Rotwein“ in der 3D-Ansicht öffnet
- **THEN** ist das Glas dunkel und weniger durchsichtig als beim Weißwein

### Requirement: Standardschulter des Weißweins
Das System SHALL für eine Weißweinflasche ohne gewählte Form die Burgunderform verwenden: abfallende, runde Schultern und ein schlankerer Hals. Die Bordeaux-Form MUST weiterhin wählbar sein.

#### Scenario: Automatische Form für Weißwein
- **WHEN** der Weintyp „Weißwein“ ist und keine Flaschenform gewählt wurde
- **THEN** wird die Burgunderform verwendet

#### Scenario: Bordeaux-Form bleibt wählbar
- **WHEN** der Benutzer für einen Weißwein die Form „Bordeaux“ wählt
- **THEN** wird die Bordeaux-Form mit hohen Schultern gezeigt

### Requirement: Champagnerstopfen in Pilzform
Das System SHALL den Verschluss einer Champagnerflasche als Korkkopf in Pilzform darstellen: der Kopf ist breiter als der Hals, hat eine abgerundete Oberseite und sitzt unter dem Drahtkorb. Folie und Drahtkorb MUST wie bisher dargestellt werden.

#### Scenario: Korkkopf über der Mündung
- **WHEN** der Benutzer eine Champagnerflasche in der 3D-Ansicht öffnet
- **THEN** ist der Korkkopf breiter als der Hals und hat eine abgerundete Oberseite

#### Scenario: Drahtkorb bleibt sichtbar
- **WHEN** der Benutzer eine Champagnerflasche in der 3D-Ansicht öffnet
- **THEN** sind Folie und Drahtkorb weiterhin sichtbar
