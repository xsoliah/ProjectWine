# food-wine-search Specification

## Purpose

Auf einer eigenen Seite gibt der Benutzer ein Essen ein und erhält passende Weine aus dem eigenen Keller.

## ADDED Requirements

### Requirement: Seite „Wein zum Essen“
Das System SHALL dem angemeldeten Benutzer eine Seite „Wein zum Essen“ anbieten, die über die Hauptnavigation erreichbar ist. Auf der Seite MUST ein Textfeld für ein Essen stehen. Das Essen MUST frei eingegeben werden können; es gibt keine feste Auswahlliste. Leere oder nur aus Leerzeichen bestehende Eingaben MUST das System ablehnen, ohne eine Anfrage zu senden.

#### Scenario: Leere Eingabe
- **WHEN** ich ohne Text auf „Wein vorschlagen“ klicke
- **THEN** wird keine Anfrage gesendet
- **AND** ich sehe einen Hinweis, dass ein Essen eingegeben werden muss

### Requirement: Passende Weine aus dem Keller
Das System MUST für ein eingegebenes Essen bis zu drei Weine aus dem Keller des Benutzers vorschlagen. Berücksichtigt werden ausschließlich Weine mit mindestens einer Flasche im Keller. Jeder Vorschlag MUST den Wein eindeutig benennen (Name, Jahrgang, Erzeuger) und eine kurze Begründung enthalten. Das System MUST nur Weine vorschlagen, die tatsächlich im Keller des angemeldeten Benutzers liegen; Weine anderer Benutzer MUST NOT erscheinen.

#### Scenario: Passender Wein aus dem Keller
- **GIVEN** in meinem Keller liegen ein Barolo 2016 (eine Flasche) und ein Riesling 2021 (drei Flaschen)
- **WHEN** ich „Rinderbraten mit Rotweinsauce“ eingebe
- **THEN** wird mir der Barolo 2016 als passend vorgeschlagen
- **AND** die Begründung nennt, warum der Wein zu Rotweinsauce passt

#### Scenario: Keine passenden Weine
- **GIVEN** in meinem Keller liegt nur Weißwein
- **WHEN** ich „Rinderbraten mit Rotweinsauce“ eingebe
- **THEN** erhalte ich einen Hinweis, dass im Keller kein gut passender Wein gefunden wurde
- **AND** es wird kein Wein vorgeschlagen, der nicht im Keller liegt

#### Scenario: Leerer Keller
- **GIVEN** mein Keller enthält keine Flaschen
- **WHEN** ich ein Essen eingebe
- **THEN** erhalte ich den Hinweis, dass der Keller leer ist
- **AND** es wird keine Anfrage an den externen Dienst gesendet

### Requirement: Ladezustand und Fehler
Während die Vorschläge erzeugt werden, MUST das System einen Ladezustand anzeigen und die Eingabe sperren. Schlägt die Anfrage fehl, MUST das System eine verständliche Fehlermeldung zeigen; das eingegebene Essen MUST erhalten bleiben, damit es ohne erneute Eingabe nochmals gesendet werden kann.

#### Scenario: Fehler bleibt ohne Datenverlust
- **WHEN** die Anfrage fehlschlägt
- **THEN** sehe ich eine Fehlermeldung
- **AND** das eingegebene Essen steht weiterhin im Textfeld

### Requirement: Verfügbarkeit ohne API-Schlüssel
Ist auf dem Server kein Anthropic-API-Schlüssel konfiguriert, MUST die Seite einen Hinweis zeigen, dass die Funktion nicht eingerichtet ist, und MUST keine Anfrage an einen externen Dienst senden.

#### Scenario: Ohne Schlüssel
- **GIVEN** auf dem Server ist kein API-Schlüssel gesetzt
- **WHEN** ich die Seite „Wein zum Essen“ öffne
- **THEN** sehe ich den Hinweis, dass die Funktion nicht eingerichtet ist
- **AND** das Eingabefeld ist deaktiviert

### Requirement: Datenschutz der Anfrage
Das System MUST für diesen Vorschlag nur das eingegebene Essen und die Textdaten der Keller-Weine an den externen Dienst senden, die für die Auswahl nötig sind (Name, Jahrgang, Erzeuger, Weintyp, Rebsorten, Land und Region, Trinkfenster, Anzahl Flaschen). Es MUST keine Fotos, Barcodes, Notizen, Kaufpreise oder Lagerorte senden.

#### Scenario: Übertragene Daten
- **WHEN** das System für ein Essen Weine vorschlägt
- **THEN** enthält die Anfrage ausschließlich die in dieser Anforderung genannten Angaben

### Requirement: Keine Speicherung der Vorschläge
Das System MUST die Vorschläge nicht speichern. Beim erneuten Öffnen der Seite ist kein früherer Vorschlag mehr sichtbar.

#### Scenario: Seite neu geöffnet
- **GIVEN** ich habe für „Lammkeule“ Vorschläge erhalten
- **WHEN** ich die Seite verlasse und wieder öffne
- **THEN** ist das Ergebnis nicht mehr sichtbar
