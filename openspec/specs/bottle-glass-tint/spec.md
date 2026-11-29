# bottle-glass-tint Specification

## Purpose

TBD - created by archiving change add-green-bottle-glass. Update Purpose after archive.

## Requirements

### Requirement: Grünliches Flaschenglas
Die 3D-Flaschen SHALL in der Tönung „Grünlich“ ein erkennbar grünes Glas zeigen: Rotwein, Schaumwein und Sonstige in dunklem Flaschengrün, Weißwein in hellem Grün. Rosé-, Süß- und Likörwein MUST ihre bisherige Glasfarbe behalten. Die Tönung SHALL in der Einzelansicht, im Regal und im Kellerraum gleich aussehen. Die Transparenz des Weißweinglases MUST unverändert bleiben.

#### Scenario: Rotwein wirkt grün statt schwarz
- **GIVEN** die Tönung „Grünlich“ ist aktiv
- **WHEN** ich eine Rotweinflasche in der 3D-Ansicht betrachte
- **THEN** schimmert das Glas im Licht dunkelgrün und nicht schwarz

#### Scenario: Rosé bleibt unverändert
- **GIVEN** die Tönung „Grünlich“ ist aktiv
- **WHEN** ich eine Roséflasche betrachte
- **THEN** hat sie dieselbe Glasfarbe wie in der Tönung „Dunkel“

### Requirement: Einstellung „Flaschenglas“
Die Einstellungen SHALL eine Auswahl „Flaschenglas“ mit „Grünlich“ und „Dunkel“ anbieten, per Tastatur bedienbar und mit kenntlich gemachter aktiver Wahl. Die Wahl MUST sofort in allen offenen 3D-Ansichten wirken, ohne Neuladen und ohne Speichern-Knopf. „Dunkel“ SHALL exakt die bisherigen Glasfarben zeigen.

#### Scenario: Tönung wechseln
- **GIVEN** die Tönung „Grünlich“ ist aktiv und eine 3D-Ansicht ist offen
- **WHEN** ich in den Einstellungen „Dunkel“ wähle und zurückkehre
- **THEN** sind die Flaschen im bisherigen dunklen Glas dargestellt

### Requirement: Vorgabe und Merken der Wahl
Ohne gemerkte Wahl SHALL „Grünlich“ gelten. Die Wahl MUST auf dem Gerät gemerkt werden und nach einem Neustart gelten. Ein unbekannter oder beschädigter gemerkter Wert SHALL wie keine Wahl behandelt werden.

#### Scenario: Erster Start
- **GIVEN** keine gemerkte Wahl
- **WHEN** ich die App öffne
- **THEN** sind die Flaschen grünlich

#### Scenario: Beschädigter Wert
- **GIVEN** der gemerkte Wert ist unlesbar
- **WHEN** ich die App öffne
- **THEN** gilt „Grünlich“ und es erscheint kein Fehler
