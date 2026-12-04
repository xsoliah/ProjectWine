## MODIFIED Requirements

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
