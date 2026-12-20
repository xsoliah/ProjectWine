## ADDED Requirements

### Requirement: Grundbestand an Herkunftsdaten
Das System SHALL mit einem Grundbestand bekannter Weinländer und -regionen ausgeliefert werden, in dem Regionen unter Ländern und bei Bedarf unter Elternregionen stehen (z. B. Italien › Toskana › Bolgheri) und gängige Fremdschreibungen als Aliase hinterlegt sind (z. B. „Italy“, „Tuscany“). Die Daten des Grundbestands MUST sich wie selbst angelegte verhalten, also umbenennbar und zusammenführbar sein.

#### Scenario: Region sofort wählbar
- **GIVEN** ich habe noch nie eine Region angelegt
- **WHEN** ich im Wein-Formular Land „Frankreich“ wähle
- **THEN** bietet die Regionsauswahl „Bordeaux“ mit „Médoc“ als Unterregion an

#### Scenario: Alias trifft
- **WHEN** ich im Formular die Region „Tuscany“ eingebe
- **THEN** wird „Toskana“ als Treffer ausgewählt und keine neue Region angelegt
