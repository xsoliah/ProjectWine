# wine-add-flow Specification

## Purpose

Ein gemeinsamer Einstieg, um einen Wein erst zu finden (Suche, Barcode, Etikettfoto) und danach zu entscheiden, ob er eingelagert, verkostet oder gemerkt werden soll.

## Requirements

### Requirement: Erst Wein finden, dann Zweck wählen
Das System SHALL einen Hinzufügen-Ablauf bereitstellen, der in einem ersten Schritt einen Wein per Freitextsuche im Katalog, per Barcode (Scan oder Eingabe) oder per Etikettfoto sucht und erst danach den Zweck abfragt. Der Ablauf MUST über den mobilen Tab „Hinzufügen“ geöffnet werden. Zur Wahl MUST „Einlagern“, „Verkosten“ und „Merken“ stehen.

#### Scenario: Wein per Barcode finden
- **GIVEN** ein Katalogwein hat den Barcode 4001234567896
- **WHEN** ein angemeldeter Benutzer im Tab „Hinzufügen“ diesen Barcode scannt
- **THEN** zeigt der Ablauf diesen Wein mit Etikett, Name, Weingut und Jahrgang
- **AND** bietet die Wahl „Einlagern“, „Verkosten“ und „Merken“ an

#### Scenario: Anderen Wein wählen
- **WHEN** der Benutzer nach dem Treffer „Anderer Wein“ wählt
- **THEN** kehrt der Ablauf zur Suche zurück, ohne etwas gespeichert zu haben

### Requirement: Zweck Einlagern
Wählt der Benutzer „Einlagern“ für einen gefundenen Katalogwein, SHALL das System nach der Flaschenanzahl fragen, den Wein in den Keller übernehmen (oder bei einem vorhandenen Kellereintrag Flaschen hinzufügen) und danach den bestehenden Schritt „Einlagern“ für einen Regalplatz anbieten.

#### Scenario: Neuen Wein einlagern
- **GIVEN** der gefundene Katalogwein ist noch nicht im Keller
- **WHEN** der Benutzer „Einlagern“ wählt, 3 Flaschen angibt und bestätigt
- **THEN** enthält der Keller diesen Wein mit 3 Flaschen
- **AND** der Schritt zum Einlagern in ein Regal wird angeboten

#### Scenario: Wein schon im Keller
- **GIVEN** der gefundene Wein liegt mit 2 Flaschen im Keller
- **WHEN** der Benutzer „Einlagern“ mit 1 Flasche bestätigt
- **THEN** liegen 3 Flaschen dieses Weins im Keller

### Requirement: Zweck Verkosten
Wählt der Benutzer „Verkosten“ für einen gefundenen Katalogwein, SHALL das System die Verkostungsmaske mit diesem Katalogwein vorbelegt öffnen. Erst das Speichern MUST die Verkostung anlegen; Abbrechen MUST nichts speichern. Der Keller MUST unverändert bleiben.

#### Scenario: Gescannten Wein verkosten
- **WHEN** der Benutzer nach dem Scan „Verkosten“ wählt, eine Bewertung vergibt und speichert
- **THEN** steht im Verkostungsbuch eine Verkostung, die auf diesen Katalogwein verweist
- **AND** der Keller enthält keinen neuen Wein und keine neue Flasche

### Requirement: Zweck Merken
Wählt der Benutzer „Merken“ für einen gefundenen Katalogwein, SHALL das System ihn auf die Merkliste setzen und dies bestätigen. Steht er schon darauf, MUST das System „schon gemerkt“ melden und keinen zweiten Eintrag anlegen.

#### Scenario: Wein merken
- **WHEN** der Benutzer nach der Suche „Merken“ wählt
- **THEN** steht der Wein auf seiner Merkliste
- **AND** der Keller und das Verkostungsbuch bleiben unverändert

### Requirement: Zweck ohne Katalogtreffer
Findet die Suche keinen Katalogwein, SHALL der Ablauf trotzdem nach dem Zweck fragen und in die passende Erfassung eines neuen Weins führen: „Einlagern“ in das Wein-Formular oder einen Foto-Entwurf mit Ziel „Keller“, „Verkosten“ in die Verkostungsmaske oder einen Foto-Entwurf mit Ziel „Verkostung“, „Merken“ in ein kurzes Formular (Name, Weingut, Jahrgang, Typ) oder einen Foto-Entwurf mit Ziel „Merkliste“. Bei einem Etikettfoto ohne Treffer MUST die Recherche erst nach der Zweckwahl starten.

#### Scenario: Foto ohne Treffer merken
- **GIVEN** ein Etikettfoto ergibt keinen Katalogtreffer
- **WHEN** der Benutzer „Merken“ wählt
- **THEN** entsteht ein Foto-Entwurf mit Ziel „Merkliste“
- **AND** es wird nur dieser eine Entwurf vom Recherche-Kontingent abgezogen

#### Scenario: Unbekannten Wein von Hand merken
- **GIVEN** die Textsuche findet keinen Katalogwein
- **WHEN** der Benutzer „Merken“ wählt und Name und Weingut einträgt
- **THEN** wird ein Katalogwein angelegt und auf die Merkliste gesetzt

#### Scenario: Unbekannter Barcode einlagern
- **GIVEN** ein Barcode gehört zu keinem Katalogwein
- **WHEN** der Benutzer „Einlagern“ wählt
- **THEN** öffnet sich das Formular für einen neuen Wein mit dem Barcode vorbelegt
