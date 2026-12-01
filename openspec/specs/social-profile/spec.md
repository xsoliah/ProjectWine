# social-profile Specification

## Purpose

TBD - created by archiving change add-friends-social-feed. Update Purpose after archive.

## Requirements

### Requirement: Anzeigename
Das System SHALL jedem Nutzer einen eindeutigen Anzeigenamen zuordnen, unter dem er für andere Nutzer sichtbar ist. Der Anzeigename MUST 3 bis 30 Zeichen lang sein, darf Buchstaben, Ziffern, Leerzeichen, Punkt, Unterstrich und Bindestrich enthalten und MUST ohne Beachtung von Groß-/Kleinschreibung und von Leerzeichen am Rand eindeutig sein. Die E-Mail-Adresse eines Nutzers MUST anderen Nutzern gegenüber niemals sichtbar sein.

#### Scenario: Erster Aufruf ohne Anzeigenamen
- **GIVEN** ein bestehender Nutzer hat noch keinen Anzeigenamen
- **WHEN** er erstmals eine soziale Funktion (Freunde, Feed, Profil) öffnet
- **THEN** erhält er einen automatisch vergebenen, eindeutigen Anzeigenamen
- **AND** er kann diesen jederzeit in den Einstellungen ändern

#### Scenario: Anzeigename ändern
- **WHEN** der Nutzer seinen Anzeigenamen auf „Weinfreund Max“ ändert und der Name frei ist
- **THEN** erscheint er ab sofort bei seinen Freunden und in der Suche unter diesem Namen

#### Scenario: Anzeigename bereits vergeben
- **GIVEN** ein anderer Nutzer heißt „weinfreund max“
- **WHEN** der Nutzer „Weinfreund Max“ wählt
- **THEN** lehnt das System die Änderung mit einer verständlichen Meldung ab

#### Scenario: Ungültiger Anzeigename
- **WHEN** der Nutzer einen Namen mit weniger als 3 Zeichen, mehr als 30 Zeichen oder unzulässigen Zeichen wählt
- **THEN** lehnt das System die Änderung ab und der bisherige Name bleibt erhalten

### Requirement: Nutzersuche
Das System SHALL angemeldeten Nutzern erlauben, andere Nutzer nach dem Anzeigenamen zu suchen (Teilübereinstimmung, ohne Beachtung von Groß-/Kleinschreibung). Die Suche MUST mindestens 2 Zeichen verlangen, den suchenden Nutzer selbst ausschließen und höchstens 20 Treffer liefern. Jeder Treffer MUST den Anzeigenamen und den Beziehungsstatus zum Suchenden (keine Beziehung, Anfrage gesendet, Anfrage erhalten, befreundet) enthalten, aber keine weiteren Daten.

#### Scenario: Treffer mit Beziehungsstatus
- **GIVEN** „Anna Weiß“ ist mit dem Suchenden befreundet und „Annika“ nicht
- **WHEN** der Nutzer nach „ann“ sucht
- **THEN** enthält das Ergebnis „Anna Weiß“ mit Status „befreundet“ und „Annika“ mit Status „keine Beziehung“
- **AND** der Suchende selbst erscheint nicht

#### Scenario: Suchbegriff zu kurz
- **WHEN** der Nutzer nach „a“ sucht
- **THEN** liefert das System keine Treffer und weist auf die Mindestlänge hin

#### Scenario: Keine E-Mail-Suche
- **WHEN** der Nutzer die E-Mail-Adresse eines anderen Nutzers als Suchbegriff eingibt
- **THEN** wird dieser Nutzer dadurch nicht gefunden

### Requirement: Datenschutz-Einstellungen
Das System SHALL jedem Nutzer zwei Einstellungen anbieten: „Aktivitäten teilen“ (Standard: an) und „Keller für Freunde sichtbar“ (Standard: an). Die Einstellungen wirken nur gegenüber bestätigten Freunden; Nicht-Freunde sehen unabhängig davon weder Aktivitäten noch Keller.

#### Scenario: Aktivitäten deaktivieren
- **GIVEN** der Nutzer hat „Aktivitäten teilen“ ausgeschaltet
- **WHEN** er Wein einlagert oder trinkt
- **THEN** erscheint dazu nichts im Feed seiner Freunde
- **AND** vor dem Ausschalten entstandene Aktivitäten werden den Freunden ebenfalls nicht mehr gezeigt

#### Scenario: Keller verbergen
- **GIVEN** der Nutzer hat „Keller für Freunde sichtbar“ ausgeschaltet
- **WHEN** ein Freund sein Profil öffnet
- **THEN** sieht der Freund nur den Anzeigenamen und den Hinweis, dass der Keller nicht freigegeben ist
