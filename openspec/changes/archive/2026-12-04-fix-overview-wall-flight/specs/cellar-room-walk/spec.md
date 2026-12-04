## ADDED Requirements

### Requirement: Wände beim Wechsel der Ansicht
Im Modus „Begehen“ und während jeder Kamerafahrt MUST eine Wand nur so lange durchsichtig sein, wie die Kamera außerhalb dieser Wand steht; innerhalb des Raums MUST jede Wand undurchsichtig sein. In der ruhenden „Übersicht“ SHALL die Wand auf der Seite der Kamera durchsichtig sein.

#### Scenario: In den Raum fliegen
- **WHEN** ich von der „Übersicht“ zu „Begehen“ wechsle
- **THEN** bleibt die Vorderwand durchsichtig, bis die Kamera sie durchquert hat, und wird danach undurchsichtig

#### Scenario: Zurück zur Übersicht
- **GIVEN** ich stehe im Modus „Begehen“ nahe der linken Wand
- **WHEN** ich zur „Übersicht“ wechsle
- **THEN** bleibt die linke Wand während der ganzen Kamerafahrt undurchsichtig
- **AND** die Vorderwand wird erst durchsichtig, wenn die Kamera den Raum verlassen hat
