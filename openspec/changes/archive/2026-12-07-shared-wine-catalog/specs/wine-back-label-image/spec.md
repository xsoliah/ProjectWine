## MODIFIED Requirements

### Requirement: Originalfoto der Rückseite löschen und schützen
Das Rückseitenbild gehört zum Katalogwein: Beim Löschen eines Kellereintrags MUST es samt Originalfoto erhalten bleiben. Das Rückseitenbild SHALL für alle angemeldeten Benutzer abrufbar sein, das Originalfoto nur für den Benutzer, der es aufgenommen hat; jeder Abruf MUST eine gültige Anmeldung erfordern.

#### Scenario: Wein löschen
- **GIVEN** „Sassicaia“ hat ein zugeschnittenes Rückseitenbild
- **WHEN** ich den Wein aus meinem Keller lösche
- **THEN** bleiben Rückseitenbild und Originalfoto am Katalogwein erhalten

#### Scenario: Fremdes Originalfoto
- **GIVEN** Benutzerin „anna“ hat ein Rückseitenbild mit Originalfoto
- **WHEN** Benutzer „ben“ das Originalfoto abruft
- **THEN** erhält er „nicht gefunden“
