# wine-catalog Specification

## Purpose

Der Weinkatalog hält jeden Wein pro Jahrgang genau einmal für alle Benutzer. Er ist die einzige Quelle seiner Stammdaten; die Keller der Benutzer verweisen nur darauf.

## Requirements

### Requirement: Ein Katalogwein pro Wein und Jahrgang
Das System SHALL je Kombination aus Weingut, Bezeichnung, Jahrgang und Flaschengröße höchstens einen Katalogwein führen. Für den Vergleich MUST das System Groß-/Kleinschreibung, Akzente, Satzzeichen und überzählige Leerzeichen ignorieren.

#### Scenario: Zweiter Benutzer erfasst denselben Wein
- **GIVEN** „anna“ hat „Tenuta San Guido – Sassicaia 2021, 0,75 l“ im Keller
- **WHEN** „ben“ „tenuta san guido – SASSICAIA 2021, 0,75 l“ hinzufügt
- **THEN** verweist bens Kellereintrag auf denselben Katalogwein und es entsteht kein neuer

#### Scenario: Anderer Jahrgang
- **WHEN** „ben“ „Sassicaia 2020“ hinzufügt
- **THEN** entsteht ein eigener Katalogwein für 2020

### Requirement: Stammdaten nur am Katalogwein
Name, Weingut, Jahrgang, Art, Herkunft, Rebsorten, Barcode, Flaschengröße, Flaschenform, Trinkfenster, Trinkkurve, Etiketten und Flaschenmaß SHALL ausschließlich am Katalogwein gespeichert werden. Ein Kellereintrag MUST diese Angaben nicht überschreiben können.

#### Scenario: Keine persönliche Abweichung
- **WHEN** ich im Formular meines Kellereintrags das Trinkfenster ändere
- **THEN** ändert sich das Trinkfenster des Katalogweins und damit auch für alle anderen Besitzer

### Requirement: Kellereintrag
Ein Kellereintrag SHALL auf genau einen Katalogwein verweisen und nur persönliche Angaben tragen: Anzahl, Kaufpreis, Notizen, Regalplätze und Archiv. Je Benutzer und Katalogwein MUST es höchstens einen Kellereintrag geben.

#### Scenario: Wein erneut hinzufügen
- **GIVEN** ich habe bereits einen Kellereintrag zu einem Katalogwein
- **WHEN** ich denselben Wein erneut hinzufüge
- **THEN** erhöht sich die Anzahl meines Kellereintrags und es entsteht kein zweiter

#### Scenario: Persönliches bleibt privat
- **WHEN** „ben“ einen Katalogwein ansieht, den „anna“ besitzt
- **THEN** sieht er weder Annas Kaufpreis noch ihre Notizen noch ihr Archiv

### Requirement: Katalog für alle sichtbar
Alle angemeldeten Benutzer SHALL alle Katalogweine mit ihren Stammdaten und Etiketten sehen und durchsuchen können, auch wenn sie den Wein nicht besitzen.

#### Scenario: Fremden Wein finden
- **GIVEN** nur „anna“ hat „Sassicaia 2021“ erfasst
- **WHEN** „ben“ im Katalog „sassicaia“ sucht
- **THEN** wird ihm der Katalogwein vorgeschlagen

### Requirement: Stammdaten durch alle bearbeitbar
Jeder angemeldete Benutzer SHALL die Stammdaten eines Katalogweins ändern dürfen. Würde eine Änderung von Weingut, Bezeichnung, Jahrgang oder Flaschengröße zu einem bereits vorhandenen Katalogwein führen, MUST das System die Änderung mit einer verständlichen Meldung ablehnen.

#### Scenario: Rebsorte korrigieren
- **WHEN** „ben“ die Rebsorten eines Katalogweins korrigiert, den „anna“ angelegt hat
- **THEN** sehen beide die korrigierten Rebsorten

#### Scenario: Änderung ergibt Dublette
- **GIVEN** es gibt die Katalogweine „Sassicaia 2020“ und „Sassicaia 2021“
- **WHEN** jemand den Jahrgang von 2020 auf 2021 ändert
- **THEN** lehnt das System die Änderung ab

### Requirement: Katalogsuche
Die Katalogsuche SHALL Katalogweine per Freitext (tolerant gegenüber Tippfehlern, Akzenten, Teilwörtern und Wortreihenfolge), per Barcode und per Etikettenfoto finden und nach Ähnlichkeit ordnen. Weine im eigenen Keller MUST bei gleicher Ähnlichkeit zuerst erscheinen.

#### Scenario: Suche per Barcode
- **GIVEN** ein Katalogwein hat den Barcode 4001234567896
- **WHEN** ich diesen Barcode scanne
- **THEN** wird dieser Katalogwein als Treffer angezeigt

#### Scenario: Suche per Foto
- **WHEN** ich ein Etikett fotografiere, dessen Wein im Katalog steht
- **THEN** wird dieser Katalogwein vorgeschlagen, bevor eine neue Recherche startet

### Requirement: Bestehende Daten zusammenführen
Bei der Umstellung SHALL das System alle vorhandenen Weine aller Benutzer, die nach den Regeln der Eindeutigkeit gleich sind, zu einem Katalogwein zusammenführen. Bestände, Regalplätze, Archiv, Notizen und Preise der Benutzer MUST dabei vollständig erhalten bleiben.

#### Scenario: Zwei Benutzer, ein Wein
- **GIVEN** „anna“ und „ben“ haben vor der Umstellung je einen Datensatz „Sassicaia 2021“
- **WHEN** die Umstellung läuft
- **THEN** gibt es einen Katalogwein und zwei Kellereinträge mit unveränderten Anzahlen, Regalplätzen und Archiven

#### Scenario: Abweichende Stammdaten
- **GIVEN** die beiden Datensätze haben unterschiedliche Trinkfenster
- **WHEN** sie zusammengeführt werden
- **THEN** übernimmt der Katalogwein je Feld den Wert aus dem zuletzt geänderten Datensatz, der dieses Feld gesetzt hat

#### Scenario: Verkostungen verknüpfen
- **GIVEN** eine Verkostung nennt Weingut, Bezeichnung und Jahrgang genau eines Katalogweins
- **WHEN** die Umstellung läuft
- **THEN** verweist die Verkostung auf diesen Katalogwein; bei keinem oder mehreren Treffern bleibt sie unverknüpft

### Requirement: Katalogweine aus dem Grundbestand
Das System SHALL Katalogweine, die aus dem mitgelieferten Grundbestand stammen, wie jeden anderen Katalogwein behandeln: sichtbar und durchsuchbar für alle angemeldeten Benutzer, durch alle bearbeitbar und über einen Kellereintrag hinzufügbar. Der Grundbestand MUST dabei keinen Kellereintrag eines Benutzers anlegen.

#### Scenario: Grundbestandswein ins eigene Kellerbuch übernehmen
- **GIVEN** der Katalogwein „Sassicaia 2019“ stammt aus dem Grundbestand
- **WHEN** ich ihn über die Katalogsuche hinzufüge
- **THEN** entsteht mein Kellereintrag zu diesem Katalogwein ohne neuen Katalogwein

#### Scenario: Kein Bestand für niemanden
- **WHEN** der Grundbestand eingespielt wird
- **THEN** hat kein Benutzer dadurch Flaschen im Keller
