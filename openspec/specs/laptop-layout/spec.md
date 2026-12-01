# laptop-layout Specification

## Purpose

Legt fest, wie die App auf breiten Bildschirmen (Laptop) den verfügbaren Platz nutzt, damit Tabellen und 3D-Ansichten gut sichtbar und leicht bedienbar sind. Handy und Tablet sind davon nicht betroffen.

## Requirements

### Requirement: Breite Inhaltsfläche für Übersichtsseiten
Auf Bildschirmen ab 960 px Breite SHALL das System die Seiten Keller, Archiv, Regale, Regal-Detail und Kellerraum über die verfügbare Breite neben der Navigation darstellen, begrenzt auf eine sinnvolle Obergrenze, damit sie auf sehr großen Monitoren nicht auseinanderlaufen. Seiten mit Lesetext oder Formularen (z. B. Einstellungen, Wein bearbeiten, Wein hinzufügen, Anmeldung) MUST weiterhin in einer schmalen Spalte bleiben.

#### Scenario: Keller auf dem Laptop
- **GIVEN** das Browserfenster ist 1440 px breit
- **WHEN** ich den Keller öffne
- **THEN** nutzt der Inhalt deutlich mehr als die bisherigen 56 rem Breite neben der Navigation
- **AND** der Inhalt wird nicht breiter als die festgelegte Obergrenze

#### Scenario: Formularseite bleibt schmal
- **GIVEN** das Browserfenster ist 1440 px breit
- **WHEN** ich „Wein hinzufügen“ oder die Einstellungen öffne
- **THEN** steht der Inhalt weiterhin in einer schmalen, gut lesbaren Spalte

#### Scenario: Handy bleibt unverändert
- **GIVEN** das Browserfenster ist schmaler als 960 px
- **WHEN** ich irgendeine Seite öffne
- **THEN** entspricht das Layout dem bisherigen Verhalten

### Requirement: Tabellen nutzen die volle Breite
Die Tabellenansicht in Keller, Archiv und Regalen SHALL auf breiten Bildschirmen die gesamte Breite der Inhaltsfläche einnehmen und die Spaltenbreiten darauf verteilen, sodass möglichst viele Spalten ohne horizontales Scrollen sichtbar sind. Auf schmalen Bildschirmen MUST horizontales Scrollen weiterhin möglich sein.

#### Scenario: Mehr Spalten sichtbar
- **GIVEN** das Browserfenster ist 1440 px breit und der Keller zeigt die Tabelle
- **WHEN** die Tabelle geladen ist
- **THEN** füllt sie die Breite der Inhaltsfläche
- **AND** alle Standardspalten sind ohne horizontales Scrollen sichtbar

### Requirement: 3D-Ansichten füllen den sichtbaren Bereich
Auf Bildschirmen ab 960 px Breite SHALL das System die 3D-Ansichten für Regal, Kellerraum und Flasche in einer Höhe darstellen, die sich nach der Fensterhöhe richtet und deutlich größer ist als auf dem Handy, sodass die 3D-Fläche den sichtbaren Bereich unterhalb der Kopfzeile weitgehend ausfüllt, ohne dass die Bedienelemente der Ansicht aus dem Fenster fallen. Die Mindesthöhe MUST so gewählt sein, dass die Ansicht auch in niedrigen Fenstern benutzbar bleibt.

#### Scenario: Regal in 3D auf dem Laptop
- **GIVEN** das Browserfenster ist 1440 × 800 px groß
- **WHEN** ich ein Regal öffne und die Ansicht „3D“ wähle
- **THEN** ist die 3D-Fläche höher und breiter als bisher und füllt den Bereich unter der Kopfzeile weitgehend aus
- **AND** die Schaltfläche „Ansicht zurücksetzen“ und die Hilfezeile sind sichtbar

#### Scenario: Kellerraum mit Seitenpanel
- **GIVEN** das Browserfenster ist 1440 px breit
- **WHEN** ich den Kellerraum öffne
- **THEN** nimmt die 3D-Fläche den größeren Teil der Breite ein
- **AND** das Seitenpanel mit den Einstellungen steht daneben

#### Scenario: Flasche in 3D
- **GIVEN** das Browserfenster ist 1440 × 800 px groß
- **WHEN** ich die 3D-Ansicht einer Flasche öffne
- **THEN** ist die 3D-Fläche größer als auf dem Handy und passt in die Fensterhöhe

#### Scenario: Niedriges Fenster
- **GIVEN** das Browserfenster ist 1280 × 600 px groß
- **WHEN** ich eine 3D-Ansicht öffne
- **THEN** bleibt die Fläche mindestens so hoch, dass Drehen, Zoomen und Auswählen bedienbar sind

### Requirement: 3D-Ansicht passt sich der Fenstergröße an
Ändert sich die Größe des Fensters oder der Fläche, SHALL die 3D-Ansicht ihre Zeichenfläche und Kamera anpassen, sodass das Bild nicht verzerrt oder abgeschnitten wird.

#### Scenario: Fenster vergrößern
- **GIVEN** ich sehe ein Regal in 3D
- **WHEN** ich das Fenster vergrößere oder verkleinere
- **THEN** füllt die 3D-Ansicht weiterhin ihre Fläche
- **AND** das Regal bleibt vollständig und unverzerrt sichtbar
