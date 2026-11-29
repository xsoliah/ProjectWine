# bottle-type-picker Specification

## Purpose

Der Flaschentyp eines Weins lässt sich direkt in der 3D-Ansicht ersetzen, und es stehen neben den bisherigen Formen zwei weitere Typen zur Auswahl.

## Requirements

### Requirement: Flaschentyp in der 3D-Ansicht wählen
Die Einzelansicht eines Weins SHALL eine Auswahl des Flaschentyps anbieten („Automatisch“ und alle Flaschenformen). Die Wahl MUST am Wein gespeichert und die Flasche sofort neu dargestellt werden. Schlägt das Speichern fehl, MUST der bisherige Typ erhalten bleiben und eine Meldung erscheinen.

#### Scenario: Typ ersetzen
- **GIVEN** „Crémant“ wird als Champagnerflasche dargestellt
- **WHEN** ich in der 3D-Ansicht den Typ „Burgunder“ wähle
- **THEN** wird die Flasche sofort als Burgunderflasche gezeichnet
- **AND** nach dem Neuladen ist „Burgunder“ noch gewählt

#### Scenario: Zurück auf Automatik
- **GIVEN** „Crémant“ hat den Typ Burgunder gewählt
- **WHEN** ich „Automatisch“ wähle
- **THEN** wird er wieder nach Weintyp dargestellt (Schaumwein als Champagner)

#### Scenario: Speichern schlägt fehl
- **GIVEN** der Server ist nicht erreichbar
- **WHEN** ich einen anderen Typ wähle
- **THEN** zeigt die Ansicht den bisherigen Typ
- **AND** eine Fehlermeldung erscheint

### Requirement: Zusätzliche Flaschentypen
Das System SHALL zusätzlich die Typen Port (gedrungene Flasche mit Bauch am Hals) und Bocksbeutel (flach-bauchig) unterstützen. Beide MUST in Einzelansicht, 3D-Regal, Formular und Detailansicht wählbar und erkennbar anders als die übrigen Formen sein; ungültige Typen MUST abgelehnt werden.

#### Scenario: Port wählen
- **GIVEN** ein Dessertwein ohne gewählten Typ
- **WHEN** ich den Typ „Port“ wähle
- **THEN** zeigt die 3D-Ansicht eine gedrungene Flasche mit Bauch am Hals

#### Scenario: Unbekannter Typ
- **WHEN** ein Wein mit unbekanntem Flaschentyp gespeichert werden soll
- **THEN** wird das Speichern abgelehnt
