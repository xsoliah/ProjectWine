# Spec Delta

## ADDED Requirements

### Requirement: Ziel des Entwurfs
Eine Foto-Erfassung SHALL beim Start ein Ziel erhalten: „Keller“ (Standard, bisheriges Verhalten) oder „Verkostung“. Foto, Recherche, Status, Quellen, Wiederholung, Verwerfen und Tageslimit MUST für beide Ziele gleich funktionieren und dasselbe Kontingent teilen. Bei Ziel „Verkostung“ entfällt die Flaschenanzahl.

#### Scenario: Entwurf für Verkostung
- **WHEN** ich ein Etikett mit dem Ziel „Verkostung“ aufnehme
- **THEN** entsteht ein Entwurf, der in der Entwurfsliste als „Verkostung“ gekennzeichnet ist und kein Kontingent mehr verbraucht als ein Keller-Entwurf

### Requirement: Entwurf für Verkostung übernehmen
Das Öffnen eines fertigen Entwurfs mit Ziel „Verkostung“ SHALL die Verkostungsmaske statt des Wein-Formulars zeigen. Erst das Speichern dieser Maske MUST die Verkostung anlegen und den Entwurf als übernommen gelten lassen; es entsteht kein Wein und kein Etikettenbild im Keller.

#### Scenario: Entwurf übernehmen als Verkostung
- **GIVEN** ein fertiger Entwurf mit Ziel „Verkostung“
- **WHEN** ich ihn öffne, eine Bewertung ergänze und speichere
- **THEN** erscheint die Verkostung im Verkostungsbuch und der Entwurf verschwindet aus der Liste
- **AND** mein Keller enthält keinen neuen Wein

#### Scenario: Abbrechen
- **WHEN** ich die Verkostungsmaske eines Entwurfs abbreche
- **THEN** bleibt der Entwurf unverändert erhalten

### Requirement: Alkoholgehalt erkennen
Die Recherche SHALL zusätzlich den Alkoholgehalt in Prozent ermitteln, soweit er auf dem Etikett steht oder zuverlässig im Web zu finden ist, mit Kennzeichnung „vom Etikett“ oder „aus dem Web“. Ein nicht ermittelbarer Wert MUST leer bleiben. Werte außerhalb von 0 bis 25 MUST verworfen werden. Bei Ziel „Keller“ wird der Wert im Entwurf angezeigt, aber nicht gespeichert.

#### Scenario: Alkohol vom Etikett
- **GIVEN** das Etikett nennt „13,5 % vol.“
- **WHEN** die Recherche fertig ist
- **THEN** enthält der Entwurf den Alkoholgehalt 13,5 mit Herkunft „Etikett“

#### Scenario: Unplausibler Wert
- **GIVEN** die Recherche liefert 135 % als Alkoholgehalt
- **WHEN** das Ergebnis geprüft wird
- **THEN** bleibt der Alkoholgehalt leer
