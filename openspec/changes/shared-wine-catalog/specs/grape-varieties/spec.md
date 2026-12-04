## ADDED Requirements

### Requirement: Rebsorten sind gemeinsam
Rebsorten SHALL eine gemeinsame Liste aller Benutzer sein. Jeder angemeldete Benutzer MUST alle Rebsorten sehen, Weinen zuweisen, anlegen, umbenennen, zusammenführen und löschen können.

#### Scenario: Rebsorte eines anderen Benutzers verwenden
- **GIVEN** Benutzerin „anna“ hat die Rebsorte „Furmint“ angelegt
- **WHEN** Benutzer „ben“ die Rebsorten auflistet und einem Wein „Furmint“ zuweist
- **THEN** erscheint „Furmint“ in seiner Liste und die Zuweisung gelingt

### Requirement: Private Rebsortenlisten zusammenführen
Bei der Umstellung SHALL das System gleichnamige Rebsorten aller Benutzer zu je einem Eintrag zusammenführen. Jeder Wein und jede Verkostung MUST danach auf den zusammengeführten Eintrag verweisen.

#### Scenario: Zwei Benutzer mit „Merlot“
- **GIVEN** „anna“ und „ben“ haben je eine Rebsorte „Merlot“
- **WHEN** die Umstellung läuft
- **THEN** gibt es eine Rebsorte „Merlot“, auf die alle Weine und Verkostungen beider verweisen

## REMOVED Requirements

### Requirement: Rebsorten sind privat
**Reason**: Katalogweine sind gemeinsam; ihre Rebsorten müssen für alle sichtbar und verwendbar sein.
**Migration**: Private Rebsorten werden zu einer gemeinsamen Liste zusammengeführt (siehe „Private Rebsortenlisten zusammenführen“).
