# wine-master-data-seed Specification

## Purpose

Das System liefert einen kuratierten Grundbestand an Weinländern, Regionen, Rebsorten und bekannten Weinen mit Etikett mit, damit Benutzer bekannte Weine finden statt neu zu erfassen.

## ADDED Requirements

### Requirement: Grundbestand wird einmalig eingespielt
Das System SHALL beim Update auf diese Version einmalig einen Grundbestand aus Ländern, Regionen, Rebsorten und rund 150 bekannten Weinen als Katalogweine anlegen und die eingespielte Version des Grundbestands vermerken. Eine bereits eingespielte Version MUST NOT erneut eingespielt werden. Der Grundbestand MUST auch auf einer leeren Datenbank vollständig entstehen.

#### Scenario: Erster Start nach dem Update
- **GIVEN** die Datenbank enthält den Grundbestand noch nicht
- **WHEN** die Anwendung startet
- **THEN** sind die Länder, Regionen, Rebsorten und Katalogweine des Grundbestands vorhanden
- **AND** die Version des Grundbestands ist vermerkt

#### Scenario: Weiterer Start
- **GIVEN** der Grundbestand ist bereits eingespielt
- **WHEN** die Anwendung erneut startet
- **THEN** ändert sich kein Datensatz

#### Scenario: Neuer Benutzer
- **GIVEN** „carla“ hat sich eben erst registriert und hat keinen Wein
- **WHEN** „carla“ im Katalog „sassicaia“ sucht
- **THEN** wird der Katalogwein aus dem Grundbestand vorgeschlagen

### Requirement: Vollständige Stammdaten je Wein
Jeder Katalogwein des Grundbestands SHALL Weingut, Bezeichnung, Referenzjahrgang, Art, Flaschengröße 0,75 l, Land, Region und mindestens eine Rebsorte tragen. Wo bekannt, MUST er zusätzlich ein Trinkfenster tragen. Die Herkunft MUST auf Länder und Regionen des Grundbestands verweisen, die Rebsorten auf Rebsorten des Grundbestands.

#### Scenario: Wein aus dem Grundbestand
- **WHEN** ich „Tenuta San Guido – Sassicaia“ im Katalog öffne
- **THEN** sehe ich Art „Rot“, die Herkunft „Bolgheri, Toskana, Italien“, die Rebsorten „Cabernet Sauvignon, Cabernet Franc“ und ein Trinkfenster

### Requirement: Etikett aus rechtlich verwendbarer Quelle
Jedes Etikett des Grundbestands SHALL ein Foto des Vorderetiketts im Standardformat der Etikettenbilder sein. Etiketten MUST aus Quellen stammen, deren Lizenz die Weitergabe erlaubt; Quelle, Urheber und Lizenz jedes Bildes MUST im Bestand nachvollziehbar festgehalten sein. Ein Wein ohne rechtlich verwendbares Bild SHALL ohne Etikett angelegt werden und sich wie jeder andere Katalogwein ohne Etikett verhalten. Bilder MUST NOT erst bei der Migration aus dem Netz geladen werden.

#### Scenario: Wein mit Etikett
- **WHEN** ich einen Wein des Grundbestands mit Bild öffne
- **THEN** sehe ich ein Etikettenbild von 900 × 1200 Pixeln

#### Scenario: Wein ohne verwendbares Bild
- **GIVEN** für einen Wein liegt kein Bild mit passender Lizenz vor
- **WHEN** der Grundbestand eingespielt wird
- **THEN** ist der Wein ohne Etikett angelegt
- **AND** die Migration läuft trotzdem durch

#### Scenario: Keine Netzverbindung bei der Migration
- **GIVEN** der Server hat keine Internetverbindung
- **WHEN** der Grundbestand eingespielt wird
- **THEN** wird er vollständig mit allen Etiketten eingespielt

### Requirement: Grundbestand-Etiketten weichen besseren Etiketten
Etiketten des Grundbestands SHALL mit einer niedrigen Qualitätswertung angelegt werden, sodass jedes von einem Benutzer eingereichte Etikett mit höherer Wertung sie ersetzt.

#### Scenario: Benutzer lädt besseres Etikett
- **GIVEN** ein Katalogwein hat das Etikett aus dem Grundbestand
- **WHEN** „anna“ ein Etikettenfoto mit höherer Wertung einreicht
- **THEN** ersetzt das neue Etikett das alte

### Requirement: Vorhandene Daten bleiben unangetastet
Der Import SHALL vorhandene Länder, Regionen, Rebsorten und Katalogweine nach den jeweiligen Eindeutigkeitsregeln wiederverwenden statt neu anzulegen. Er MUST bestehende Datensätze, Kellereinträge, Etiketten und Stammdaten von Benutzern weder ändern noch löschen; bei einem vorhandenen Katalogwein ergänzt er nur leere Felder und ein fehlendes Etikett.

#### Scenario: Wein existiert schon
- **GIVEN** „anna“ hat „Sassicaia 2019“ mit eigenem Etikett und Trinkfenster erfasst, und der Grundbestand enthält denselben Wein
- **WHEN** der Grundbestand eingespielt wird
- **THEN** entsteht kein zweiter Katalogwein
- **AND** Etikett und Trinkfenster von „anna“ sind unverändert

#### Scenario: Vorhandenes Etikett fehlt
- **GIVEN** ein vorhandener Katalogwein, der auch im Grundbestand steht, hat kein Etikett
- **WHEN** der Grundbestand eingespielt wird
- **THEN** erhält er das Etikett aus dem Grundbestand

#### Scenario: Land mit anderer Schreibung
- **GIVEN** ein Benutzer hat das Land „Italy“ angelegt
- **WHEN** der Grundbestand das Land „Italien“ mit Alias „Italy“ einspielt
- **THEN** wird das vorhandene Land „Italy“ weiterverwendet und keine zweite Italien-Eintragung angelegt

#### Scenario: Umbenannte Region
- **GIVEN** ein Benutzer hat die Region „Toskana“ in „Toscana“ umbenannt
- **WHEN** der Grundbestand eingespielt wird
- **THEN** gibt es weiterhin nur eine Region dieser Art und alle Weine behalten ihre Herkunft

### Requirement: Fehlschlag verändert nichts
Der Import SHALL ganz oder gar nicht erfolgen. Schlägt er fehl, MUST die Datenbank unverändert bleiben und die Version des Grundbestands nicht vermerkt werden, damit der Import beim nächsten Start erneut läuft.

#### Scenario: Abbruch mitten im Import
- **GIVEN** der Import bricht nach der Hälfte der Weine ab
- **WHEN** die Anwendung erneut startet
- **THEN** läuft der Import vollständig neu und es gibt keine halb angelegten Daten
