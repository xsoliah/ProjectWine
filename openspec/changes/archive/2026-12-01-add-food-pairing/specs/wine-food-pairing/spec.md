# wine-food-pairing Specification

## Purpose

In der Einzelansicht einer Weinflasche kann der Benutzer sich passende Gerichte zu diesem Wein vorschlagen lassen.

## ADDED Requirements

### Requirement: Passende Gerichte vorschlagen
Das System SHALL in der Einzelansicht eines Weins die Aktion „Passendes Essen vorschlagen“ anbieten. Auf Auslösung MUST das System für diesen Wein einige Gerichte oder Gerichtsarten (höchstens fünf) liefern, zu denen er passt. Jeder Vorschlag MUST eine kurze Begründung in Worten enthalten, die sich auf Eigenschaften des Weins bezieht (zum Beispiel Sorte, Region, Tanninstruktur, Säure, Jahrgangsalter oder Trinkreife). Die Vorschläge MUST nicht gespeichert werden.

Die Vorschläge MUST sich auf Daten des Weins stützen: Name, Erzeuger, Jahrgang, Weintyp, Rebsorten, Land und Region, Trinkfenster. Fehlen Angaben, MUST das System diese nicht erfinden.

#### Scenario: Vorschläge für einen Rotwein
- **GIVEN** ich öffne die Einzelansicht eines Rotweins „Chianti Classico“ 2019 aus der Toskana, Sangiovese
- **WHEN** ich „Passendes Essen vorschlagen“ auswähle
- **THEN** sehe ich bis zu fünf Gerichte oder Gerichtsarten
- **AND** jeder Vorschlag nennt eine Begründung, die auf den Wein Bezug nimmt

#### Scenario: Wenig Angaben am Wein
- **GIVEN** von einem Wein sind nur Name und Weintyp bekannt
- **WHEN** ich „Passendes Essen vorschlagen“ auswähle
- **THEN** erhalte ich allgemeine Vorschläge für diesen Weintyp
- **AND** die Begründung nennt keine Rebsorte, Region oder Jahrgang, die nicht eingetragen ist

### Requirement: Ladezustand und Fehler
Während die Vorschläge erzeugt werden, MUST das System einen Ladezustand anzeigen und die Aktion sperren, damit keine Doppelanfrage entsteht. Schlägt die Anfrage fehl, MUST das System eine verständliche Fehlermeldung anzeigen und die übrige Einzelansicht unverändert lassen. Eine erneute Auslösung MUST möglich sein.

#### Scenario: Anfrage schlägt fehl
- **WHEN** ich „Passendes Essen vorschlagen“ auswähle und der Dienst nicht antwortet
- **THEN** sehe ich eine Fehlermeldung mit der Möglichkeit, es erneut zu versuchen
- **AND** die Angaben des Weins bleiben unverändert

### Requirement: Verfügbarkeit ohne API-Schlüssel
Ist auf dem Server kein Anthropic-API-Schlüssel konfiguriert, MUST das System die Aktion ausblenden oder deaktivieren und einen Hinweis zeigen, dass die Funktion nicht eingerichtet ist. Es MUST keine Anfrage an einen externen Dienst gesendet werden.

#### Scenario: Ohne Schlüssel
- **GIVEN** auf dem Server ist kein API-Schlüssel gesetzt
- **WHEN** ich die Einzelansicht eines Weins öffne
- **THEN** ist „Passendes Essen vorschlagen“ nicht ausführbar
- **AND** ein Hinweis erklärt, dass die Funktion nicht eingerichtet ist

### Requirement: Datenschutz der Anfrage
Das System MUST für diesen Vorschlag nur Textdaten des einen Weins an den externen Dienst senden. Es MUST keine Fotos, Barcodes, Notizen oder Angaben zum Kaufpreis senden.

#### Scenario: Übertragene Daten
- **WHEN** das System Gerichte für einen Wein anfragt
- **THEN** enthält die Anfrage nur die in der Anforderung „Passende Gerichte vorschlagen“ genannten Weindaten
