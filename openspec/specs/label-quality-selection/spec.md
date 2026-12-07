# label-quality-selection Specification

## Purpose

Jeder Benutzer kann sein Etikett fotografieren, aber am Katalogwein wird nur das am besten geeignete Etikettenbild gespeichert. So zeigt jeder Wein für alle das schönste vorhandene Etikett.

## Requirements

### Requirement: Etikettenfoto bewerten
Das System SHALL jedes zu einem Katalogwein eingereichte, zugeschnittene Etikettenbild mit einer Eignungsnote von 0 bis 100 bewerten. Die Note berücksichtigt Schärfe, Auflösung, vollständigen und geraden Zuschnitt, Blendung und Verdeckung. Die Bewertung MUST durch ein Modell erfolgen und das Ergebnis am Bild gespeichert werden.

#### Scenario: Unscharfes Foto
- **WHEN** ich ein verwackeltes Etikettenfoto einreiche
- **THEN** erhält es eine niedrigere Note als ein scharfes Foto desselben Etiketts

### Requirement: Nur das beste Etikett behalten
Ein Katalogwein SHALL genau ein Vorderetikett führen. Ein neu eingereichtes Etikett MUST das bisherige nur ersetzen, wenn seine Note höher ist; andernfalls wird es verworfen und nicht dauerhaft gespeichert. Für das Rückenetikett gilt dasselbe.

#### Scenario: Besseres Etikett
- **GIVEN** das Etikett des Katalogweins hat die Note 55
- **WHEN** ich ein Etikett mit der Note 80 einreiche
- **THEN** sehen alle Besitzer ab sofort mein Etikett

#### Scenario: Schlechteres Etikett
- **GIVEN** das Etikett des Katalogweins hat die Note 80
- **WHEN** ich ein Etikett mit der Note 60 einreiche
- **THEN** bleibt das bisherige Etikett und ich erhalte den Hinweis, dass bereits ein besseres Etikett vorhanden ist

### Requirement: Kein eigenes Etikett nötig
Hat ein Katalogwein bereits ein Etikett, SHALL das Hinzufügen zum Keller ohne Foto und ohne Zuschnitt möglich sein.

#### Scenario: Wein aus dem Katalog übernehmen
- **WHEN** ich einen Katalogwein mit Etikett in meinen Keller übernehme
- **THEN** zeigt mein Keller sofort dessen Etikett, ohne dass ich fotografiere

### Requirement: Bewertung nicht verfügbar
Ist die Bewertung nicht möglich (Modell nicht erreichbar), SHALL das System ein eingereichtes Etikett nur übernehmen, wenn der Katalogwein noch keines hat; die Bewertung MUST später nachgeholt werden.

#### Scenario: Modell ausgefallen
- **GIVEN** ein Katalogwein hat bereits ein Etikett
- **WHEN** ich ein neues einreiche und die Bewertung fehlschlägt
- **THEN** bleibt das bisherige Etikett erhalten
