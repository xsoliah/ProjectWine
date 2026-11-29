# tasting-book Specification

## Purpose

Das Verkostungsbuch hält Weine fest, die der Benutzer auf Verkostungen probiert hat, ohne dass eine Flasche im Keller oder Archiv beteiligt ist. Einträge tragen einen Zeitstempel und lassen sich wie das Archiv auswerten.

## Requirements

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

### Requirement: Bewertung mit der App-Skala
Die Bewertung eines Eintrags SHALL dieselbe Skala wie Bewertungen im Archiv verwenden: ½ bis 5 Sterne in halben Schritten, „Top“ und „Hammer“, bedienbar mit derselben Sternauswahl. Die Bewertung ist optional.

#### Scenario: Bewertung Hammer
- **WHEN** ich bei einer Verkostung „Hammer“ wähle und speichere
- **THEN** zeigt der Eintrag „Hammer“ und zählt in der Statistik als höchste Stufe

### Requirement: Zeitstempel
Jeder Eintrag SHALL mit Datum und Uhrzeit der Verkostung gespeichert werden. Vorbelegt ist der Zeitpunkt des Anlegens; der Benutzer MUST ihn ändern können (zum Beispiel für nachgetragene Verkostungen), jedoch nicht in die Zukunft. Die Liste MUST nach diesem Zeitstempel absteigend sortiert sein.

#### Scenario: Standardzeitpunkt
- **WHEN** ich einen Eintrag ohne Änderung des Zeitpunkts speichere
- **THEN** trägt er Datum und Uhrzeit des Speicherns

#### Scenario: Nachtragen
- **WHEN** ich als Zeitpunkt gestern 19:30 Uhr wähle
- **THEN** wird der Eintrag mit diesem Zeitpunkt gespeichert und entsprechend einsortiert

#### Scenario: Zukunft
- **WHEN** ich einen Zeitpunkt in der Zukunft wähle
- **THEN** lehnt das System das Speichern ab

### Requirement: Gemeinsames Suchfeld und smarte Suche
Die Erfassung SHALL den Wein in einem einzigen Suchfeld abfragen; Weingut und Bezeichnung ergeben sich aus dem gewählten Vorschlag. Vorgeschlagen werden eigene Weine aus Keller, Archiv und früheren Verkostungen, tolerant gegenüber Tippfehlern, Groß-/Kleinschreibung, Akzenten, Teilwörtern und Wortreihenfolge, nach Ähnlichkeit geordnet, ohne Doppelte und nie aus fremden Daten.

#### Scenario: Tippfehler
- **GIVEN** ich habe im Keller „Sassicaia“ von „Tenuta San Guido“
- **WHEN** ich „sasicaia“ oder „tenuta san guid“ eintippe
- **THEN** wird dieser Wein als Vorschlag angezeigt

#### Scenario: Wortreihenfolge und Umlaute
- **GIVEN** ich habe „Grüner Veltliner Smaragd“ von „Weingut Prager“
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
- **GIVEN** Benutzerin „anna“ hat einen Wein „Sassicaia“
- **WHEN** Benutzer „ben“ „Sassicaia“ sucht
- **THEN** erhält er diesen Wein nicht als Vorschlag

### Requirement: Wein mit KI suchen
Das Verkostungsbuch SHALL anbieten, den gemeinten Wein mit KI zu suchen (nur bei eingerichteter KI-Recherche). Die KI MUST aus dem getippten Text per Web die richtige Schreibweise sowie, soweit auffindbar, Jahrgang, Weinart, Rebsorten und Alkohol liefern. Die Antwort erscheint als Vorschlag und wird erst auf Wahl übernommen. Die Suche zählt zum Tageslimit der Foto-Recherche; es wird nichts gespeichert.

#### Scenario: Wein mit KI finden
- **GIVEN** mein Keller und mein Verkostungsbuch kennen „Bela Rex“ nicht
- **WHEN** ich „bela rex gesellman“ eintippe und „Mit KI suchen“ wähle
- **THEN** erscheint ein Vorschlag „Bela Rex“ von „Gesellmann“ mit den gefundenen Angaben, gekennzeichnet als „Aus dem Web (KI)“
- **AND** eine Recherche ist verbraucht, und es wurde noch nichts gespeichert

#### Scenario: Nichts gefunden
- **WHEN** die KI keinen passenden Wein findet
- **THEN** sehe ich die Meldung, dass kein passender Wein gefunden wurde, und kann meine Eingabe unverändert verwenden
- **AND** die Recherche zählt trotzdem

#### Scenario: Nicht verfügbar
- **GIVEN** die KI-Recherche ist nicht eingerichtet oder das Tageslimit ist erreicht
- **WHEN** ich nach Weingut oder Bezeichnung suche
- **THEN** wird „Mit KI suchen“ nicht angeboten bzw. mit einem Hinweis auf das Tageslimit abgelehnt, ohne die KI zu befragen

#### Scenario: Zu kurzer Text
- **WHEN** weniger als drei Zeichen gesucht werden
- **THEN** wird die KI nicht befragt

### Requirement: Eintrag per Foto erfassen
Das System SHALL das Erfassen einer Verkostung per Foto des Etiketts anbieten (siehe `photo-capture`). Nach der Erkennung MUST die Verkostungsmaske mit den erkannten Angaben (Weingut, Bezeichnung, Jahrgang, Rebsorten, Alkoholgehalt, Weinart) vorbefüllt werden. Erst das Speichern legt den Eintrag an; es entsteht kein Wein im Keller. Ohne verfügbare Foto-Erfassung bleibt die manuelle Erfassung vollständig nutzbar.

#### Scenario: Foto zu Verkostung
- **WHEN** ich ein Etikett fotografiere und die Erkennung fertig ist
- **THEN** öffnet sich die Verkostungsmaske mit den erkannten Angaben
- **AND** ich ergänze die Bewertung und speichere

#### Scenario: Foto nicht verfügbar
- **GIVEN** die Foto-Erfassung ist nicht eingerichtet
- **WHEN** ich eine Verkostung erfassen will
- **THEN** wird die Foto-Aktion nicht angeboten und ich kann den Eintrag von Hand anlegen

### Requirement: Verkostungsbuch ansehen und pflegen
Das System SHALL alle eigenen Einträge in einer Liste (neueste zuerst) mit Weingut, Bezeichnung, Jahrgang, Rebsorten, Alkohol, Bewertung und Zeitpunkt zeigen, filterbar nach den Feldern. Der Benutzer MUST Einträge bearbeiten und nach Bestätigung löschen können. Fremde Einträge sind weder sichtbar noch änderbar.

#### Scenario: Eintrag bearbeiten
- **WHEN** ich bei einem Eintrag die Bewertung von 4 Sternen auf „Top“ ändere und speichere
- **THEN** zeigt die Liste „Top“

#### Scenario: Eintrag löschen
- **WHEN** ich einen Eintrag lösche und das bestätige
- **THEN** verschwindet er aus Liste und Statistik

#### Scenario: Fremder Eintrag
- **WHEN** ich einen Eintrag eines anderen Benutzers abrufen oder ändern will
- **THEN** antwortet das System, dass er nicht gefunden wurde

### Requirement: Statistik der Verkostungen
Das System SHALL für die (gefilterten) Einträge Kennzahlen – Anzahl, durchschnittliche Bewertung und durchschnittlichen Alkoholgehalt – sowie Aufteilungen nach Jahr (des Zeitstempels), Weinart, Rebsorte und Bewertung anzeigen, jeweils mit Anzahl und Anteil in Prozent. Einträge ohne Angabe MUST als „Ohne Bewertung“ bzw. „Ohne Angabe“ gezählt werden und in Durchschnitten fehlen. Ein Tipp auf eine Zeile MUST die Liste passend filtern.

#### Scenario: Kennzahlen
- **GIVEN** drei Einträge mit Bewertung 4, 5 und ohne Bewertung sowie Alkohol 12,0 %, 13,0 % und ohne Angabe
- **WHEN** ich die Statistik öffne
- **THEN** sehe ich 3 Verkostungen, Ø Bewertung 4,5 und Ø Alkohol 12,5 %

#### Scenario: Aufteilung nach Jahr
- **GIVEN** zwei Verkostungen in 2026 und eine in 2025
- **WHEN** ich die Statistik öffne
- **THEN** zeigt „Nach Jahr“ 2026 mit 2 (67 %) und 2025 mit 1 (33 %)

#### Scenario: In die Liste verzweigen
- **WHEN** ich in der Statistik auf die Zeile „2025“ tippe
- **THEN** zeigt die Liste nur Verkostungen aus 2025

#### Scenario: Leeres Buch
- **GIVEN** ich habe noch keine Verkostung erfasst
- **WHEN** ich „Verkostungen“ öffne
- **THEN** sehe ich einen Hinweis und die Aktionen zum Erfassen, keine Fehlermeldung
