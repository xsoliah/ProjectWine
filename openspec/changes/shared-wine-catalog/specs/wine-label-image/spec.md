## MODIFIED Requirements

### Requirement: Etikettenbild entfernen
Das System SHALL jedem angemeldeten Benutzer erlauben, das Etikettenbild eines Katalogweins zu entfernen; dabei MUST das Etikettenbild samt Originalfoto gelöscht werden. Löscht ein Benutzer nur seinen Kellereintrag, MUST das Etikettenbild des Katalogweins erhalten bleiben.

#### Scenario: Bild entfernen
- **WHEN** ich bei „Sassicaia“ das Etikettenbild entferne
- **THEN** hat „Sassicaia“ kein Etikettenbild mehr und Etikettenbild und Originalfoto sind gelöscht

#### Scenario: Kellereintrag löschen
- **GIVEN** „Sassicaia“ hat ein Etikettenbild
- **WHEN** ich den Wein „Sassicaia“ aus meinem Keller lösche
- **THEN** bleibt das Etikettenbild des Katalogweins erhalten

### Requirement: Bilder sind privat
Etikettenbilder, Rückenetiketten und Flaschenbilder eines Katalogweins SHALL für alle angemeldeten Benutzer abrufbar sein. Originalfotos und Entwurfsfotos SHALL nur für den Benutzer abrufbar sein, der sie aufgenommen hat. Jeder Abruf MUST eine gültige Anmeldung erfordern.

#### Scenario: Fremdes Bild
- **GIVEN** Benutzerin „anna“ hat ein Originalfoto aufgenommen
- **WHEN** Benutzer „ben“ dieses Originalfoto abruft
- **THEN** erhält er „nicht gefunden“

#### Scenario: Etikett eines Katalogweins
- **GIVEN** ein Katalogwein hat ein Etikettenbild, das „anna“ eingereicht hat
- **WHEN** Benutzer „ben“ dieses Etikettenbild abruft
- **THEN** erhält er das Bild

#### Scenario: Ohne Anmeldung
- **WHEN** jemand ein Bild ohne Anmeldung abruft
- **THEN** wird der Abruf abgelehnt
