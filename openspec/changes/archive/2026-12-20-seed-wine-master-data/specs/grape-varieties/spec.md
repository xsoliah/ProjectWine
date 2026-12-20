## ADDED Requirements

### Requirement: Grundbestand an Rebsorten
Das System SHALL mit den gängigen Rebsorten (z. B. Cabernet Sauvignon, Merlot, Pinot Noir, Sangiovese, Nebbiolo, Riesling, Chardonnay) in der gemeinsamen Rebsortenliste ausgeliefert werden. Sie MUST sich wie selbst angelegte verhalten, also umbenennbar sein, und dürfen nicht doppelt zu bereits vorhandenen Rebsorten gleichen Namens angelegt werden.

#### Scenario: Rebsorte sofort wählbar
- **GIVEN** ich habe noch nie eine Rebsorte angelegt
- **WHEN** ich im Wein-Formular „Sangiovese“ eingebe
- **THEN** wird die vorhandene Rebsorte vorgeschlagen
