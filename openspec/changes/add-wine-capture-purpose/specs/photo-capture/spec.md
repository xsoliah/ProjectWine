## MODIFIED Requirements

### Requirement: Ziel des Entwurfs
Eine Foto-Erfassung SHALL beim Start ein Ziel erhalten: „Keller“ (Standard, bisheriges Verhalten), „Verkostung“ oder „Merkliste“. Foto, Recherche, Status, Quellen, Wiederholung, Verwerfen und Tageslimit MUST für alle Ziele gleich funktionieren und dasselbe Kontingent teilen. Bei den Zielen „Verkostung“ und „Merkliste“ entfällt die Flaschenanzahl.

#### Scenario: Entwurf für Verkostung
- **WHEN** ich ein Etikett mit dem Ziel „Verkostung“ aufnehme
- **THEN** entsteht ein Entwurf, der in der Entwurfsliste als „Verkostung“ gekennzeichnet ist und kein Kontingent mehr verbraucht als ein Keller-Entwurf

#### Scenario: Entwurf für Merkliste
- **WHEN** ich ein Etikett mit dem Ziel „Merkliste“ aufnehme
- **THEN** entsteht ein Entwurf, der in der Entwurfsliste als „Merkliste“ gekennzeichnet ist und kein Kontingent mehr verbraucht als ein Keller-Entwurf

## ADDED Requirements

### Requirement: Entwurf für Merkliste übernehmen
Das Öffnen eines fertigen Entwurfs mit Ziel „Merkliste“ SHALL die recherchierten Stammdaten zur Prüfung zeigen, ohne Flaschenanzahl. Erst das Bestätigen MUST den Katalogwein anlegen (oder einen passenden vorhandenen verwenden), ihn auf die Merkliste setzen und den Entwurf als übernommen gelten lassen; es entsteht kein Kellereintrag.

#### Scenario: Entwurf übernehmen als Merkliste
- **GIVEN** ein fertiger Entwurf mit Ziel „Merkliste“
- **WHEN** ich ihn öffne und bestätige
- **THEN** steht der Wein auf meiner Merkliste und der Entwurf verschwindet aus der Liste
- **AND** mein Keller enthält keinen neuen Wein

#### Scenario: Abbrechen
- **WHEN** ich die Prüfung eines Merkliste-Entwurfs abbreche
- **THEN** bleibt der Entwurf unverändert erhalten
