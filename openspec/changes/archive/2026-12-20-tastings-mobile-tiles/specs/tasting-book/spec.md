## ADDED Requirements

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
