## MODIFIED Requirements

### Requirement: Flaschen aus der Nähe im Detail
Im Kellerraum SHALL jede Flasche eines Regals, das im Modus „Begehen“ höchstens etwa 3 m entfernt ist, sowie jede Flasche einer ausgefahrenen Reihe mit der Form, Glasfarbe und dem Etikett ihres Weins dargestellt werden, wie in der Regal-Einzelansicht. Weiter entfernte Flaschen und alle Flaschen in der Übersicht MUST in der vereinfachten Darstellung (Flaschenboden in Glasfarbe) bleiben. Lässt sich ein Etikett nicht laden, MUST das neutrale Etikett erscheinen. Die Etiketten der Detailflaschen MUST schon ab etwa 3 m Abstand scharf und ohne Farbsäume benachbarter Etiketten erscheinen, nicht erst aus nächster Nähe.

#### Scenario: Näher herangehen
- **GIVEN** ich stehe 5 m vor „Keller links“
- **WHEN** ich bis auf 2 m herangehe
- **THEN** zeigen die Flaschen von „Keller links“ ihre Flaschenform und ihr Etikett

#### Scenario: Etikett aus 2–3 m lesbar
- **GIVEN** in „Keller links“ liegt eine Flasche mit Etikettenfoto
- **WHEN** ich 2,5 m vor dem Regal stehe
- **THEN** ist das Etikett scharf erkennbar und nicht mit Farben anderer Etiketten vermischt

#### Scenario: Übersicht bleibt einfach
- **WHEN** ich den Raum in der Übersicht ansehe
- **THEN** sind die belegten Fächer als Flaschenböden in Glasfarbe erkennbar

## ADDED Requirements

### Requirement: Flaschen bleiben im Regal
Im Kellerraum MUST keine Flasche – weder in der vereinfachten noch in der Detaildarstellung – hinten oder seitlich aus dem Regalkörper herausragen, unabhängig von der Regaltiefe und dem Regaltyp. Eine ausgefahrene Reihe ist davon ausgenommen, solange sie nach vorne ausgefahren ist.

#### Scenario: Flaches Regal von hinten
- **GIVEN** ein Regal ist weniger tief als eine Flasche lang
- **WHEN** ich das Regal in der Übersicht oder beim Begehen von hinten ansehe
- **THEN** sind keine Flaschenböden oder -hälse hinter der Regalrückseite sichtbar

#### Scenario: Flaschenböden vorne sichtbar
- **WHEN** ich ein belegtes Regal von vorne ansehe
- **THEN** sind die Flaschenböden in Glasfarbe vorne im Fach sichtbar
