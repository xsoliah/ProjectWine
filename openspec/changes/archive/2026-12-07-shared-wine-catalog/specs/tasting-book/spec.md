## ADDED Requirements

### Requirement: Verkostung mit Katalogwein
Ein Verkostungseintrag SHALL optional auf einen Katalogwein verweisen. Mit Verweis zeigt der Eintrag dessen Etikett, ohne dass ein eigenes Foto nötig ist.

#### Scenario: Katalogwein wählen
- **WHEN** ich bei der Erfassung einen Katalogwein aus der Liste wähle und speichere
- **THEN** verweist der Eintrag auf diesen Katalogwein und zeigt dessen Etikett, ohne dass ich ein Foto mache

## MODIFIED Requirements

### Requirement: Verkostung erfassen
Das System SHALL einem angemeldeten Benutzer erlauben, einen Verkostungseintrag mit Weingut, Weinbezeichnung, Rebsorte(n) mit optionalen Prozentanteilen (wie beim Wein), Jahrgang, Alkoholgehalt in Prozent und Bewertung anzulegen. Weinbezeichnung oder Weingut ist Pflicht, alles Übrige optional; Weinart und eine Notiz (höchstens 500 Zeichen) sind möglich. Alkohol MUST zwischen 0 und 25 liegen, der Jahrgang zwischen 1800 und dem laufenden Jahr.

#### Scenario: Eintrag anlegen
- **WHEN** ich Weingut „Tenuta San Guido“, Bezeichnung „Sassicaia“, Rebsorten „Cabernet Sauvignon“ und „Cabernet Franc“, Jahrgang 2021, Alkohol 13,5 % und Bewertung „Hammer“ speichere
- **THEN** erscheint der Eintrag in meinem Verkostungsbuch
- **AND** der Keller und das Archiv bleiben unverändert

#### Scenario: Rebsorten mit Anteilen
- **WHEN** ich „Blaufränkisch 60 %“, „Zweigelt 25 %“ und „St. Laurent“ ohne Anteil speichere
- **THEN** zeigt der Eintrag „Blaufränkisch 60 %, Zweigelt 25 %, St. Laurent“

#### Scenario: Anteile über 100 Prozent
- **WHEN** die Anteile zusammen mehr als 100 % ergeben
- **THEN** lehnt das System das Speichern mit einer verständlichen Meldung ab

#### Scenario: Weder Weingut noch Bezeichnung
- **WHEN** ich einen Eintrag ohne Weingut und ohne Bezeichnung speichern will
- **THEN** lehnt das System das Speichern mit einer verständlichen Meldung ab

#### Scenario: Ungültiger Alkoholgehalt
- **WHEN** ich als Alkoholgehalt 40 % angebe
- **THEN** lehnt das System das Speichern mit einer verständlichen Meldung ab

### Requirement: Gemeinsames Suchfeld und smarte Suche
Die Erfassung SHALL den Wein in einem einzigen Suchfeld abfragen; Weingut und Bezeichnung ergeben sich aus dem gewählten Vorschlag. Vorgeschlagen werden Katalogweine sowie Weine aus eigenen früheren Verkostungen. Die Suche ist tolerant gegenüber Tippfehlern, Groß-/Kleinschreibung, Akzenten, Teilwörtern und Wortreihenfolge, ordnet nach Ähnlichkeit und zeigt keine Doppelten. Persönliche Angaben anderer Benutzer (Verkostungen, Notizen, Preise) MUST nie vorgeschlagen werden.

#### Scenario: Tippfehler
- **GIVEN** im Katalog steht „Sassicaia“ von „Tenuta San Guido“
- **WHEN** ich „sasicaia“ oder „tenuta san guid“ eintippe
- **THEN** wird dieser Wein als Vorschlag angezeigt

#### Scenario: Wortreihenfolge und Umlaute
- **GIVEN** im Katalog steht „Grüner Veltliner Smaragd“ von „Weingut Prager“
- **WHEN** ich „smaragd gruner“ eintippe
- **THEN** wird dieser Wein vorgeschlagen

#### Scenario: Vorschlag übernehmen
- **WHEN** ich einen Vorschlag wähle
- **THEN** erscheinen Weingut und Bezeichnung als zwei änderbare Felder, und es werden, soweit bekannt, Jahrgang, Rebsorten, Alkoholgehalt und Weinart vorbefüllt
- **AND** ich kann alles noch ändern

#### Scenario: Kein Treffer
- **WHEN** zur Eingabe nichts Ähnliches bekannt ist
- **THEN** kann ich meine Eingabe mit „So übernehmen“ als Weinbezeichnung verwenden und Weingut und Bezeichnung danach in zwei Feldern trennen
- **AND** speichere ich direkt, wird der eingetippte Text als Weinbezeichnung gespeichert

#### Scenario: Nur eigene Daten
- **GIVEN** Benutzerin „anna“ hat eine Verkostung „Mein Hauswein“ ohne Katalogwein
- **WHEN** Benutzer „ben“ „Hauswein“ sucht
- **THEN** erhält er diesen Eintrag nicht als Vorschlag
