# list-statistics Specification

## Purpose

Die Statistikansicht des Archivs gibt einen ruhigen Überblick über getrunkene, verkaufte und verschenkte Flaschen: Kennzahlen und einfache Aufteilungen, ohne Diagramme und ohne Konfiguration. Die Statistik des Kellers steht auf der Übersicht (siehe `cellar-statistics`).

## Requirements

### Requirement: Statistik als Ansicht
Das System SHALL im Archiv die Ansicht „Statistik“ anbieten, erreichbar über den Umschalter „Kacheln“, „Tabelle“, „Statistik“. Die Statistik MUST die Filter der Liste auswerten und darf keine Diagramme enthalten. Eine auf dem Gerät gemerkte frühere Ansicht „Pivot“ SHALL im Archiv als „Statistik“ geöffnet werden.

#### Scenario: Statistik öffnen
- **GIVEN** ich sehe das Archiv als Kacheln
- **WHEN** ich „Statistik“ wähle
- **THEN** sehe ich Kennzahlen und Aufteilungen meines Archivs
- **AND** beim nächsten Öffnen des Archivs ist die Statistik wieder aktiv

#### Scenario: Statistik folgt den Filtern
- **GIVEN** das Archiv enthält Rot- und Weißweine
- **WHEN** ich die Weinart „Rot“ filtere und die Statistik öffne
- **THEN** zählen nur Rotweine in Kennzahlen und Aufteilungen

#### Scenario: Frühere Pivot-Ansicht
- **GIVEN** auf meinem Gerät war für das Archiv „Pivot“ gemerkt
- **WHEN** ich das Archiv öffne
- **THEN** ist die Ansicht „Statistik“ aktiv

#### Scenario: Keine Treffer
- **WHEN** die Filter keinen Eintrag übrig lassen
- **THEN** sehe ich in der Statistik den Hinweis „Keine passenden Einträge“ mit der Aktion „Filter zurücksetzen“

### Requirement: Statistik des Archivs
Die Archiv-Statistik SHALL Kennzahlkacheln (Anzahl Flaschen, Anzahl Einträge, Durchschnittsbewertung, Summe Preis) und Aufteilungen nach Jahr, Abgangsart, Weinart und Bewertung zeigen. Jede Zeile MUST Bezeichnung, Flaschenzahl und Anteil in Prozent zeigen; Jahre sind absteigend, die übrigen Aufteilungen nach Flaschenzahl absteigend sortiert. Einträge ohne Bewertung dürfen die Durchschnittsbewertung nicht beeinflussen.

#### Scenario: Durchschnittsbewertung
- **GIVEN** zwei getrunkene Einträge mit Bewertung 4 und 5 und einer ohne Bewertung
- **WHEN** ich die Archiv-Statistik öffne
- **THEN** zeigt die Kachel „Ø Bewertung“ 4,5

#### Scenario: Aufteilung nach Jahr
- **GIVEN** das Archiv enthält 5 Flaschen aus 2025 und 3 Flaschen aus 2026
- **WHEN** ich die Archiv-Statistik öffne
- **THEN** steht „2026“ mit 3 Flaschen (38 %) vor „2025“ mit 5 Flaschen (63 %)

### Requirement: Archivzeile aufschlüsseln
Das Antippen einer Zeile der Archiv-Statistik SHALL die Archivtabelle mit entsprechenden Filtern öffnen; „Zurück zur Statistik“ MUST zur Statistik mit unverändertem Filter führen.

#### Scenario: Jahr öffnen
- **WHEN** ich in der Archiv-Statistik auf „2026“ tippe
- **THEN** sehe ich die Archivtabelle gefiltert auf den Zeitraum 01.01.2026 bis 31.12.2026

### Requirement: Lesbarkeit und Bedienung
Die Statistik MUST auf schmalen Bildschirmen ohne seitliches Scrollen lesbar sein (Karten und Listen umbrechen), Hell- und Dunkelmodus unterstützen und per Tastatur bedienbar sein. Antippbare Kacheln und Zeilen MUST eine zugängliche Bezeichnung tragen.

#### Scenario: Schmaler Bildschirm
- **GIVEN** ein Bildschirm mit 375 px Breite
- **WHEN** ich die Archiv-Statistik öffne
- **THEN** stehen Kacheln und Listen untereinander und nichts erfordert seitliches Scrollen

#### Scenario: Tastaturbedienung
- **WHEN** ich mit der Tabulatortaste zu einer Zeile der Archiv-Statistik gehe und die Eingabetaste drücke
- **THEN** öffnet sich die Archivtabelle mit dem passenden Filter
