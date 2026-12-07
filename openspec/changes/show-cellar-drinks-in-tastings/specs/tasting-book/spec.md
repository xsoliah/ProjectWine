## ADDED Requirements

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

## MODIFIED Requirements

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
