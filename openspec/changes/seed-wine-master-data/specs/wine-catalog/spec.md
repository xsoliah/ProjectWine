## ADDED Requirements

### Requirement: Katalogweine aus dem Grundbestand
Das System SHALL Katalogweine, die aus dem mitgelieferten Grundbestand stammen, wie jeden anderen Katalogwein behandeln: sichtbar und durchsuchbar für alle angemeldeten Benutzer, durch alle bearbeitbar und über einen Kellereintrag hinzufügbar. Der Grundbestand MUST dabei keinen Kellereintrag eines Benutzers anlegen.

#### Scenario: Grundbestandswein ins eigene Kellerbuch übernehmen
- **GIVEN** der Katalogwein „Sassicaia 2019“ stammt aus dem Grundbestand
- **WHEN** ich ihn über die Katalogsuche hinzufüge
- **THEN** entsteht mein Kellereintrag zu diesem Katalogwein ohne neuen Katalogwein

#### Scenario: Kein Bestand für niemanden
- **WHEN** der Grundbestand eingespielt wird
- **THEN** hat kein Benutzer dadurch Flaschen im Keller
