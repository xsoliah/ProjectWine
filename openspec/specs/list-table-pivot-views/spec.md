# list-table-pivot-views Specification

## Purpose

TBD - created by archiving change add-table-pivot-views. Update Purpose after archive.

## Requirements

### Requirement: Ansichten umschalten
Das System SHALL im Archiv einen Umschalter mit den Ansichten „Kacheln“, „Tabelle“ und „Statistik“ anbieten, im Keller und bei den Regalen mit „Kacheln“ und „Tabelle“. Die Kachelansicht MUST unverändert bleiben und Standard sein. Die zuletzt gewählte Ansicht SHALL je Liste auf dem Gerät gemerkt und beim nächsten Öffnen wiederhergestellt werden. Eine gemerkte frühere Ansicht „Pivot“ MUST im Archiv als „Statistik“, im Keller und bei den Regalen als „Kacheln“ geöffnet werden.

#### Scenario: Auf Tabelle umstellen
- **GIVEN** ich sehe den Keller als Kacheln
- **WHEN** ich „Tabelle“ wähle
- **THEN** sehe ich dieselben Weine als Tabelle
- **AND** beim nächsten Öffnen des Kellers ist wieder die Tabelle aktiv

#### Scenario: Ansichten sind je Liste getrennt
- **GIVEN** ich habe im Archiv „Statistik“ gewählt
- **WHEN** ich die Regale zum ersten Mal öffne
- **THEN** sehe ich die Regale als Kacheln

#### Scenario: Keller und Regale ohne Statistik
- **WHEN** ich den Keller oder die Regale öffne
- **THEN** bietet der Umschalter nur „Kacheln“ und „Tabelle“ an

#### Scenario: Gemerkte Pivot-Ansicht der Regale
- **GIVEN** auf meinem Gerät war für die Regale „Pivot“ gemerkt
- **WHEN** ich die Regale öffne
- **THEN** sehe ich die Regale als Kacheln

### Requirement: Tabellenansicht mit Sortierung
Die Tabellenansicht SHALL die Einträge der Liste zeilenweise mit Spalten zeigen. Der Keller MUST die Spalten Name, Winzer, Jahrgang, Art, Land, Region, Rebsorten, Flaschen, Trinkfenster und Preis anbieten, das Archiv Datum, Wein, Winzer, Jahrgang, Art, Abgangsart, Anzahl, Bewertung, Preis und Gegenpartei, die Regale Name, Reihen, Spalten, Kapazität, belegt und frei. Ein Antippen des Spaltenkopfs SHALL aufsteigend, ein weiteres Antippen absteigend sortieren; Zahlen und Daten werden numerisch bzw. chronologisch, Texte ohne Beachtung von Groß-/Kleinschreibung sortiert, leere Werte stehen immer am Ende. Ein Antippen einer Zeile SHALL zur selben Einzelansicht führen wie die Kachel.

#### Scenario: Nach Jahrgang sortieren
- **GIVEN** der Keller enthält Weine der Jahrgänge 2018, 2021 und ohne Jahrgang
- **WHEN** ich in der Tabelle auf „Jahrgang“ tippe
- **THEN** stehen die Zeilen in der Reihenfolge 2018, 2021, ohne Jahrgang
- **AND** nach erneutem Tippen in der Reihenfolge 2021, 2018, ohne Jahrgang

#### Scenario: Zeile öffnet Einzelansicht
- **WHEN** ich in der Kellertabelle auf die Zeile „Sassicaia“ tippe
- **THEN** öffnet sich die Einzelansicht dieses Weins

#### Scenario: Sortierung für Screenreader
- **WHEN** eine Spalte sortiert ist
- **THEN** trägt ihr Kopf die Sortierrichtung als zugängliche Eigenschaft

### Requirement: Spalten wählen
Der Benutzer SHALL in der Tabellenansicht Spalten ein- und ausblenden können. Die Auswahl MUST je Liste auf dem Gerät gemerkt werden. Mindestens die Spalte mit dem Namen des Eintrags MUST sichtbar bleiben.

#### Scenario: Spalte ausblenden
- **WHEN** ich in der Kellertabelle die Spalte „Region“ ausblende
- **THEN** wird sie nicht mehr angezeigt, auch nicht nach erneutem Öffnen der Seite

### Requirement: Filter in allen Ansichten
Das System SHALL für jede Liste Filter anbieten, die in allen Ansichten der Liste (Kacheln, Tabelle und im Archiv Statistik) gleichermaßen wirken. Keller: Suche (Name, Weingut, Region, Rebsorte), Weinart, Land, Region, Rebsorte, Jahrgang von/bis, Trinkfenster-Status (trinkreif, noch warten, überschritten, ohne Angabe) und Regal-Platzierung (in Regal, ohne Fach). Archiv: Abgangsart, Weinart, Zeitraum von/bis, Bewertung ab. Regale: Name und Belegung (leer, teilbelegt, voll). Mehrere Filter MUST mit „und“ verknüpft werden; Mehrfachauswahl innerhalb eines Filters mit „oder“. Aktive Filter SHALL sichtbar sein und einzeln sowie gesammelt zurückgesetzt werden können. Die Filter MUST in der Adresse stehen, sodass sie nach dem Öffnen einer Einzelansicht und Zurückkehren erhalten bleiben.

#### Scenario: Filter kombinieren
- **GIVEN** der Keller enthält Rotweine aus Italien, Weißweine aus Italien und Rotweine aus Spanien
- **WHEN** ich die Weinart „Rot“ und das Land „Italien“ wähle
- **THEN** zeigen Kacheln und Tabelle nur die Rotweine aus Italien

#### Scenario: Filter bleiben nach Rückkehr
- **GIVEN** ich habe in der Tabelle nach „Toskana“ gefiltert und öffne einen Wein
- **WHEN** ich zurück zur Liste gehe
- **THEN** sind Ansicht und Filter unverändert

#### Scenario: Keine Treffer
- **WHEN** die Filter keinen Eintrag übrig lassen
- **THEN** sehe ich den Hinweis „Keine passenden Einträge“ mit der Aktion „Filter zurücksetzen“

#### Scenario: Archiv nach Zeitraum
- **GIVEN** das Archiv enthält Einträge aus 2025 und 2026
- **WHEN** ich den Zeitraum 01.01.2026 bis 31.12.2026 wähle
- **THEN** sehe ich nur Einträge aus 2026

### Requirement: Regaltabelle
Die Regaltabelle SHALL je Regal Name, Reihen, Spalten, Kapazität, belegte und freie Fächer zeigen; die Spalten Weinarten und Weine sind optional und werden bei Bedarf nachgeladen, wobei ein Ladehinweis erscheint und Fehler mit „Erneut laden“ angeboten werden.

#### Scenario: Belegung in der Regaltabelle
- **GIVEN** Regal „Keller links“ hat 12 Fächer, davon 4 belegt
- **WHEN** ich bei den Regalen die Tabelle öffne
- **THEN** zeigt die Zeile „Keller links“ Kapazität 12, belegt 4 und frei 8

### Requirement: CSV-Export
Das System SHALL die aktuell gefilterte und sortierte Tabelle als CSV-Datei exportieren können. Die Datei MUST UTF-8 mit Kennzeichen (BOM) und Semikolon als Trenner verwenden, die sichtbaren Spalten in angezeigter Reihenfolge enthalten und Zellen, die mit `=`, `+`, `-` oder `@` beginnen, so entschärfen, dass sie in Tabellenkalkulationen nicht als Formel ausgeführt werden. Die Statistik wird nicht exportiert.

#### Scenario: Gefilterte Tabelle exportieren
- **GIVEN** die Kellertabelle ist auf „Rot“ gefiltert und zeigt 12 Zeilen
- **WHEN** ich „Als CSV exportieren“ wähle
- **THEN** enthält die Datei eine Kopfzeile und genau diese 12 Zeilen

#### Scenario: Formelzeichen
- **GIVEN** ein Weinname beginnt mit „=SUMME(A1)“
- **WHEN** ich exportiere
- **THEN** steht der Name in der Datei als Text und nicht als Formel

### Requirement: Kleine Bildschirme und Bedienung
Die Tabelle MUST auf schmalen Bildschirmen horizontal scrollbar sein, wobei die erste Spalte sichtbar bleibt. Alle Bedienelemente (Umschalter, Spaltenköpfe, Filter, Statistikkarten und -zeilen) MUST per Tastatur erreichbar sein und eine zugängliche Bezeichnung haben.

#### Scenario: Schmaler Bildschirm
- **GIVEN** ein Bildschirm mit 375 px Breite
- **WHEN** ich die Kellertabelle öffne
- **THEN** kann ich seitlich scrollen und der Weinname bleibt dabei sichtbar
