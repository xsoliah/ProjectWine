## MODIFIED Requirements

### Requirement: Von Hand pflegen
Das System SHALL im Wein-Formular Trinkzeitpunkt und Streuung bearbeitbar machen und die Kurve dort zur Kontrolle anzeigen. Die Werte gehören zum Katalogwein und MUST für alle Besitzer gelten. Das Leeren beider Felder MUST die Kurve entfernen.

#### Scenario: Werte korrigieren
- **GIVEN** ein Wein mit geschätztem Trinkzeitpunkt 2031
- **WHEN** ich ihn im Formular auf 2029 ändere und speichere
- **THEN** zeigt die Einzelansicht den Höhepunkt bei 2029
- **AND** auch andere Besitzer dieses Weins sehen den Höhepunkt bei 2029
