## ADDED Requirements

### Requirement: Herkunft ist gemeinsam
Länder und Regionen SHALL eine gemeinsame Liste aller Benutzer sein. Jeder angemeldete Benutzer MUST alle Länder und Regionen sehen, Weinen zuweisen, anlegen, umbenennen, zusammenführen und löschen können.

#### Scenario: Land eines anderen Benutzers verwenden
- **GIVEN** Benutzerin „anna“ hat das Land „Spanien“ angelegt
- **WHEN** Benutzer „ben“ die Länder auflistet und einem Wein „Spanien“ zuweist
- **THEN** erscheint „Spanien“ in seiner Liste und die Zuweisung gelingt

#### Scenario: Kein zweites gleiches Land
- **GIVEN** es gibt das Land „Österreich“
- **WHEN** ein anderer Benutzer „österreich“ anlegen will
- **THEN** wird das vorhandene Land verwendet und kein zweites angelegt

### Requirement: Private Herkunftslisten zusammenführen
Bei der Umstellung SHALL das System gleichnamige Länder (und je Land gleichnamige Regionen am selben Platz der Hierarchie) aller Benutzer zu je einem Eintrag zusammenführen. Aliase MUST erhalten bleiben, und jeder Wein MUST danach auf den zusammengeführten Eintrag verweisen.

#### Scenario: Zwei Benutzer mit „Italien“
- **GIVEN** „anna“ und „ben“ haben je ein Land „Italien“ mit der Region „Toskana“
- **WHEN** die Umstellung läuft
- **THEN** gibt es ein Land „Italien“ mit einer Region „Toskana“, und alle Weine beider verweisen darauf

## REMOVED Requirements

### Requirement: Herkunft ist privat
**Reason**: Katalogweine sind gemeinsam; ihre Herkunft muss für alle sichtbar und verwendbar sein.
**Migration**: Private Länder und Regionen werden zu einer gemeinsamen Liste zusammengeführt (siehe „Private Herkunftslisten zusammenführen“).
