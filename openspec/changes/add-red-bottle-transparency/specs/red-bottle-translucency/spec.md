# Spec Delta

## Purpose

Zeigt das Glas von Rotweinflaschen in der 3D-Ansicht leicht durchscheinend, damit die dunkle Flasche nicht wie ein massiver Körper wirkt. Die Durchsicht ist deutlich schwächer als beim durchscheinenden Weißweinglas.

## ADDED Requirements

### Requirement: Rotweinglas ist leicht durchscheinend
Das System SHALL das Glas einer Rotweinflasche in der 3D-Ansicht leicht durchscheinend darstellen, sodass Licht und Hintergrund an der Flasche schwach sichtbar bleiben. Die Flasche MUST dunkel bleiben und MUST weniger durchsichtig wirken als das Weißweinglas.

#### Scenario: Rotwein in der Einzelansicht
- **WHEN** der Benutzer eine Flasche mit dem Weintyp „Rotwein“ in der 3D-Ansicht öffnet
- **THEN** ist das Glas leicht durchscheinend und der Hintergrund schimmert schwach durch das Glas

#### Scenario: Rotwein im Regal
- **WHEN** der Benutzer ein Regal mit einer ausgefahrenen Rotweinflasche öffnet
- **THEN** wird die Rotweinflasche leicht durchscheinend dargestellt

#### Scenario: Rotwein bleibt dunkel
- **WHEN** der Benutzer eine Rotweinflasche in der 3D-Ansicht betrachtet
- **THEN** ist das Glas dunkel und nicht heller als in der Tönung „Dunkel“ bzw. „Grünlich“ vorgesehen

### Requirement: Rotwein ist weniger durchsichtig als Weißwein
Das System MUST für Rotweinglas eine höhere Deckkraft verwenden als für Weißweinglas, sodass Rotwein deutlich dunkler bleibt als Weißwein.

#### Scenario: Vergleich Rotwein und Weißwein
- **GIVEN** eine Rotweinflasche und eine Weißweinflasche stehen nebeneinander im Regal
- **WHEN** der Benutzer beide betrachtet
- **THEN** ist die Rotweinflasche deutlich weniger durchsichtig als die Weißweinflasche

### Requirement: Andere Weintypen bleiben undurchsichtig
Das System SHALL für Rosé, Schaumwein, Süß- und Likörwein sowie für Sonstige die bisherige, undurchsichtige Glasdarstellung beibehalten.

#### Scenario: Rosé bleibt undurchsichtig
- **WHEN** der Benutzer eine Flasche mit dem Weintyp „Rosé“ in der 3D-Ansicht öffnet
- **THEN** ist das Glas undurchsichtig wie bisher

#### Scenario: Schaumwein bleibt undurchsichtig
- **WHEN** der Benutzer eine Flasche mit dem Weintyp „Schaumwein“ in der 3D-Ansicht öffnet
- **THEN** ist das Glas undurchsichtig wie bisher

### Requirement: Glasfarbe des Rotweins bleibt unverändert
Das System MUST für Rotwein dieselbe Glasfarbe wie bisher verwenden; nur die Durchsichtigkeit ändert sich. Die Glasfarbe MUST sich weiterhin je nach gewählter Tönung unterscheiden.

#### Scenario: Tönung wirkt weiterhin
- **GIVEN** eine Rotweinflasche wird in der Tönung „Grünlich“ dargestellt
- **WHEN** der Benutzer in die Tönung „Dunkel“ wechselt
- **THEN** hat das Rotweinglas die Farbe der Tönung „Dunkel“ und bleibt leicht durchscheinend
