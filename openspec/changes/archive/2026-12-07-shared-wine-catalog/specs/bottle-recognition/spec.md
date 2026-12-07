## MODIFIED Requirements

### Requirement: Flaschenbild in den Ansichten
Hat ein Wein ein Flaschenbild, SHALL die Kellerliste es statt des reinen Etikettenbilds als Vorschau zeigen, mit Textersatz „<Weinname>“. Ohne Flaschenbild MUST die bisherige Darstellung erhalten bleiben. Flaschenmaß und Flaschenbild gehören zum Katalogwein: Sie MUST beim Löschen eines Kellereintrags erhalten bleiben und für alle angemeldeten Benutzer abrufbar sein.

#### Scenario: Wein mit Flaschenbild
- **GIVEN** „Sassicaia“ hat ein Flaschenbild
- **WHEN** ich den Keller öffne
- **THEN** zeigt der Eintrag die freigestellte Flasche

#### Scenario: Fremdes Bild
- **GIVEN** Benutzerin „anna“ hat ein Flaschenbild zu einem Katalogwein
- **WHEN** Benutzer „ben“ es abruft
- **THEN** erhält er das Bild
