## ADDED Requirements

### Requirement: Inhalt der Regale auf der Übersicht
Die Übersicht SHALL je Regal eine Karte zeigen mit Regalname, Flaschenzahl, Weinarten und Regionen mit Flaschenzahl sowie geschätztem Wert (Flaschen × Einkaufspreis; ohne Preis: „Wert unbekannt“). Flaschen ohne Regalfach MUST in einer Karte „Ohne Fach“ als letzte Karte stehen. Die Karten sind nach Flaschenzahl absteigend sortiert.

#### Scenario: Regal mit Inhalt
- **GIVEN** Regal „Keller links“ enthält 3 Flaschen Rotwein aus „Toskana“ (je 20,00 €) und 1 Flasche Weißwein aus „Wachau“ (30,00 €)
- **WHEN** ich die Übersicht öffne
- **THEN** zeigt die Karte „Keller links“ 4 Flaschen, Rotwein 3 und Weißwein 1, Toskana 3 und Wachau 1 sowie 90,00 €

#### Scenario: Flaschen ohne Fach
- **GIVEN** 2 Flaschen liegen in keinem Regalfach
- **WHEN** ich die Übersicht öffne
- **THEN** zeigt die letzte Karte „Ohne Fach“ 2 Flaschen

#### Scenario: Regal öffnen
- **WHEN** ich auf die Karte „Keller links“ tippe
- **THEN** sehe ich die Keller-Tabelle gefiltert auf dieses Regal

### Requirement: Verteilung nach Trinkfenster auf der Übersicht
Die Übersicht SHALL die Flaschen im Keller als Liste nach Trinkfenster aufteilen, mit Flaschenzahl, Anteil in Prozent und geschätztem Wert je Zeile. Ein Tipp auf eine Zeile MUST die Keller-Tabelle auf dieses Trinkfenster filtern.

#### Scenario: Trinkfenster-Liste
- **GIVEN** 4 Flaschen sind trinkreif und 6 noch zu früh
- **WHEN** ich die Übersicht öffne
- **THEN** zeigt die Liste „Trinkfenster“ eine Zeile mit 4 Flaschen (40 %) und eine mit 6 Flaschen (60 %)

#### Scenario: Zeile aufschlüsseln
- **WHEN** ich auf die Zeile der trinkreifen Flaschen tippe
- **THEN** sehe ich die Keller-Tabelle mit dem Filter auf dieses Trinkfenster

### Requirement: Keller bietet keine eigene Statistik-Ansicht
Der Umschalter „Ansicht“ der Kellerliste SHALL nur „Kacheln“ und „Tabelle“ anbieten; die Keller-Statistik gibt es ausschließlich auf der Übersicht. Eine auf dem Gerät gemerkte oder in der Adresse angegebene Ansicht „Statistik“ MUST als „Kacheln“ geöffnet werden.

#### Scenario: Umschalter
- **WHEN** ich den Keller öffne
- **THEN** bietet der Umschalter „Ansicht“ „Kacheln“ und „Tabelle“

#### Scenario: Früher gemerkte Statistik
- **GIVEN** auf meinem Gerät war für den Keller „Statistik“ gemerkt
- **WHEN** ich den Keller öffne
- **THEN** sehe ich die Kacheln
