# Spec Delta

## ADDED Requirements

### Requirement: Fächer mit offenem Regalfoto meiden
Der Einlagerungsvorschlag SHALL Fächer, für die ein offenes Regalfoto existiert, wie belegte Fächer behandeln und nicht vorschlagen. Für die Frage, ob der Schritt „Einlagern“ angeboten wird, MUST ein solches Fach als nicht frei gelten. Wird das Regalfoto verworfen, MUST das Fach wieder vorgeschlagen werden können.

#### Scenario: Fotografiertes Fach wird übersprungen
- **GIVEN** in „Keller links“ sind nur Reihe 1 Spalte 1 und 2 frei, und für Spalte 1 gibt es ein offenes Regalfoto
- **WHEN** ich einen neuen Wein mit 1 Flasche einlagern möchte
- **THEN** schlägt das System Reihe 1 Spalte 2 vor

#### Scenario: Nach dem Verwerfen wieder frei
- **GIVEN** für Reihe 1 Spalte 1 gab es ein offenes Regalfoto, das ich verworfen habe
- **WHEN** ich einen neuen Wein einlagern möchte
- **THEN** kann Reihe 1 Spalte 1 vorgeschlagen werden
