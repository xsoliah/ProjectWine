# tasting-book Specification

## Purpose

Das Verkostungsbuch hält Weine fest, die der Benutzer probiert hat: direkt erfasste Verkostungen (etwa auf Messen), die weder Keller noch Archiv berühren, und – nur lesend aus dem Archiv abgeleitet – getrunkene Flaschen aus dem eigenen Keller. Einträge tragen einen Zeitstempel und lassen sich wie das Archiv auswerten.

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
Das System SHALL für die (gefilterten) Einträge Kennzahlen – Anzahl, durchschnittliche Bewertung und durchschnittlichen Alkoholgehalt – sowie Aufteilungen nach Jahr (des Zeitstempels), Herkunft, Weinart, Rebsorte und Bewertung anzeigen, jeweils mit Anzahl und Anteil in Prozent. Die Aufteilung „Nach Herkunft“ MUST getrunkene Kellerflaschen als „Aus dem Keller“ und direkt erfasste Einträge als „Verkostung“ ausweisen. Einträge ohne Angabe MUST als „Ohne Bewertung“ bzw. „Ohne Angabe“ gezählt werden und in Durchschnitten fehlen. Ein Tipp auf eine Zeile MUST die Liste passend filtern.

#### Scenario: Kennzahlen
- **GIVEN** drei Einträge mit Bewertung 4, 5 und ohne Bewertung sowie Alkohol 12,0 %, 13,0 % und ohne Angabe
- **WHEN** ich die Statistik öffne
- **THEN** sehe ich 3 Verkostungen, Ø Bewertung 4,5 und Ø Alkohol 12,5 %

#### Scenario: Aufteilung nach Jahr
- **GIVEN** zwei Verkostungen in 2026 und eine in 2025
- **WHEN** ich die Statistik öffne
- **THEN** zeigt „Nach Jahr“ 2026 mit 2 (67 %) und 2025 mit 1 (33 %)

#### Scenario: Aufteilung nach Herkunft
- **GIVEN** drei Einträge im Verkostungsbuch, davon einer eine getrunkene Kellerflasche
- **WHEN** ich die Statistik öffne
- **THEN** zeigt „Nach Herkunft“ „Verkostung“ mit 2 (67 %) und „Aus dem Keller“ mit 1 (33 %)

#### Scenario: In die Liste verzweigen
- **WHEN** ich in der Statistik auf die Zeile „2025“ tippe
- **THEN** zeigt die Liste nur Verkostungen aus 2025

#### Scenario: Nach Herkunft verzweigen
- **WHEN** ich in der Statistik auf die Zeile „Aus dem Keller“ tippe
- **THEN** zeigt die Liste nur getrunkene Kellerflaschen

#### Scenario: Leeres Buch
- **GIVEN** ich habe noch keine Verkostung erfasst und keine Kellerflasche getrunken
- **WHEN** ich „Verkostungen“ öffne
- **THEN** sehe ich einen Hinweis und die Aktionen zum Erfassen, keine Fehlermeldung

### Requirement: Verkostung mit Katalogwein
Ein Verkostungseintrag SHALL optional auf einen Katalogwein verweisen. Mit Verweis zeigt der Eintrag dessen Etikett, ohne dass ein eigenes Foto nötig ist.

#### Scenario: Katalogwein wählen
- **WHEN** ich bei der Erfassung einen Katalogwein aus der Liste wähle und speichere
- **THEN** verweist der Eintrag auf diesen Katalogwein und zeigt dessen Etikett, ohne dass ich ein Foto mache

### Requirement: Getrunkene Kellerflaschen im Verkostungsbuch
Das System SHALL jeden eigenen Archiveintrag der Art „Getrunken“ zusätzlich als Eintrag im Verkostungsbuch zeigen – in Liste, Filtern und Statistik. Der Eintrag MUST aus dem Archiv abgeleitet werden (keine Kopie): Weingut, Bezeichnung, Jahrgang, Rebsorten, Alkohol und Weinart kommen vom Wein, Bewertung und Notiz vom Archiveintrag, der Zeitpunkt ist das Trinkdatum. Ein Archiveintrag ergibt genau einen Verkostungseintrag, auch wenn er mehrere Flaschen umfasst. Verkaufte oder verschenkte Flaschen MUST NOT erscheinen. Solche Einträge MUST als „Aus dem Keller“ gekennzeichnet sein.

#### Scenario: Flasche getrunken
- **GIVEN** ich habe „Sassicaia 2019“ im Keller
- **WHEN** ich eine Flasche als getrunken mit Bewertung „Top“ austrage
- **THEN** erscheint im Verkostungsbuch ein Eintrag „Sassicaia 2019“ mit „Top“, dem Trinkdatum und der Kennzeichnung „Aus dem Keller“
- **AND** die Verkostungsstatistik zählt ihn mit

#### Scenario: Bewertung im Archiv geändert
- **GIVEN** eine getrunkene Kellerflasche erscheint im Verkostungsbuch mit 4 Sternen
- **WHEN** ich die Bewertung im Archiv auf „Hammer“ ändere
- **THEN** zeigt auch das Verkostungsbuch „Hammer“

#### Scenario: Archiveintrag gelöscht
- **WHEN** ich den Archiveintrag lösche
- **THEN** verschwindet der Eintrag auch aus Verkostungsbuch und Verkostungsstatistik

#### Scenario: Verschenkt
- **WHEN** ich eine Flasche als verschenkt austrage
- **THEN** erscheint sie nicht im Verkostungsbuch

#### Scenario: Mehrere Flaschen auf einmal
- **WHEN** ich zwei Flaschen desselben Weins in einem Vorgang als getrunken austrage
- **THEN** erscheint ein einziger Eintrag im Verkostungsbuch

#### Scenario: Bearbeiten über das Archiv
- **WHEN** ich im Verkostungsbuch einen Eintrag „Aus dem Keller“ bearbeiten oder löschen will
- **THEN** führt mich die App zum zugehörigen Archiveintrag, statt eine eigene Verkostung zu ändern

#### Scenario: Nach Herkunft filtern
- **WHEN** ich im Verkostungsbuch nach Herkunft „Aus dem Keller“ oder „Verkostung“ filtere
- **THEN** zeigen Liste und Statistik nur die passenden Einträge

### Requirement: Verkostungen bleiben außerhalb von Archiv und Kellerstatistik
Einträge, die direkt im Verkostungsbuch angelegt wurden, MUST NOT im Archiv, in der Archivstatistik oder in der Kellerstatistik erscheinen.

#### Scenario: Messeverkostung
- **WHEN** ich auf einer Messe einen Wein im Verkostungsbuch erfasse
- **THEN** bleiben Archiv, Archivstatistik und Kellerstatistik unverändert

### Requirement: Kachelansicht auf Mobilgeräten
Die Kachelansicht des Verkostungsbuchs SHALL auf schmalen Bildschirmen (unter 600 px Breite) einspaltig und ohne horizontales Scrollen dargestellt werden. Der Weinname MUST dabei die volle Kartenbreite nutzen können; Bewertung, Zeitpunkt und Quelle stehen in einer eigenen Zeile darunter. Aktionsknöpfe MUST ein Tippziel von mindestens 44 × 44 px haben und einen zugänglichen Namen mit dem Weinnamen tragen. Auf breiten Bildschirmen bleibt die bisherige zweispaltige Darstellung erhalten.

#### Scenario: Schmaler Bildschirm
- **GIVEN** das Verkostungsbuch enthält einen Eintrag mit langem Weinnamen, Etikett, Bewertung und Notiz
- **WHEN** ich die Kachelansicht bei 360 px Breite öffne
- **THEN** steht der Titel über die volle Kartenbreite neben dem Etikett
- **AND** Bewertung, Zeitpunkt und Quelle stehen in einer Zeile darunter
- **AND** es entsteht kein horizontales Scrollen

#### Scenario: Bearbeiten per Fingertipp
- **WHEN** ich auf einem Handy den Bearbeiten-Knopf einer Kachel antippe
- **THEN** ist das Tippziel mindestens 44 px hoch und breit
- **AND** ich lande wie bisher im Bearbeiten-Formular (bzw. im Archiv bei Kellerflaschen)

#### Scenario: Lange Notiz
- **WHEN** ein Eintrag eine Notiz mit mehr als drei Zeilen Text hat und der Bildschirm schmal ist
- **THEN** zeigt die Kachel höchstens drei Zeilen der Notiz mit Auslassungszeichen

#### Scenario: Breiter Bildschirm
- **WHEN** ich die Kachelansicht ab 960 px Breite öffne
- **THEN** sieht sie aus wie bisher
