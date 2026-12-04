# Spec Delta

## MODIFIED Requirements

### Requirement: Kellerraum in 3D ansehen
Das System SHALL den Kellerraum als dreidimensionale Szene zeigen (Seite „Kellerraum“): Boden und Wände in den gespeicherten Maßen und jedes platzierte Regal maßstäblich an seiner Position und Drehung mit Höhe × Breite Fächern. Belegte Fächer MUST in der Übersicht durch den Boden einer Flasche in der Farbe des Weintyps erkennbar sein, aus der Nähe im Modus „Begehen“ mit Flaschenform und Etikett (siehe `cellar-room-walk`); freie Fächer MUST leer sein. Die Szene MUST mit der Ansicht „Übersicht“ öffnen, in der der Benutzer sie begrenzt drehen und zoomen kann; ein Umschalter SHALL zwischen „Übersicht“ und „Begehen“ wechseln. „Ansicht zurücksetzen“ MUST zur Übersicht führen, die den ganzen Raum erfasst. Wände, die dem Betrachter in der Übersicht den Blick versperren, MUST durchscheinend oder ausgeblendet sein, sodass die Regale sichtbar bleiben. Nicht platzierte Regale MUST in einer Liste „Nicht platziert“ mit Name und Maßen stehen.

#### Scenario: Raum mit zwei Regalen
- **GIVEN** ein Raum von 4 m × 3 m mit zwei platzierten Regalen und einem nicht platzierten Regal
- **WHEN** ich den Kellerraum öffne
- **THEN** sehe ich den Raum in 3D in der Übersicht mit den zwei Regalen an ihren Positionen
- **AND** die Liste „Nicht platziert“ zeigt das dritte Regal

#### Scenario: Belegung erkennbar
- **GIVEN** ein platziertes Regal mit 4 Flaschen, darunter ein Rotwein und ein Weißwein
- **WHEN** ich den Kellerraum in der Übersicht ansehe
- **THEN** zeigt das Regal 4 belegte Fächer mit Flaschenböden in unterschiedlichen, natürlichen Glasfarben, alle anderen Fächer sind leer

#### Scenario: Blick von der Rückseite
- **WHEN** ich die Übersicht so drehe, dass eine Wand zwischen mir und den Regalen liegt
- **THEN** ist diese Wand durchscheinend oder ausgeblendet und die Regale bleiben sichtbar

#### Scenario: Ansicht zurücksetzen
- **GIVEN** ich bin im Modus „Begehen“ oder habe in der Übersicht gedreht und gezoomt
- **WHEN** ich „Ansicht zurücksetzen“ wähle
- **THEN** sehe ich wieder den ganzen Raum in der Übersicht

#### Scenario: Leerer Keller
- **GIVEN** ein Benutzer hat noch kein Regal angelegt
- **WHEN** er den Kellerraum öffnet
- **THEN** sieht er den leeren Raum und einen Hinweis mit Verweis auf „Regale“ zum Anlegen des ersten Regals

### Requirement: Regal im Raum antippen
In der Übersicht des Kellerraums SHALL das Antippen eines Regals dieses hervorheben und eine Infoleiste mit Regalname, Maßen (Reihen × Spalten), belegten und freien Fächern und der Aktion „Regal öffnen“ zeigen. Die Kamera MUST weich vor das Regal auf Augenhöhe fahren, in den Modus „Begehen“ wechseln und dabei den Raum nicht verlassen. „Regal öffnen“ MUST die Regaldetailansicht öffnen; von dort MUST man zum Kellerraum zurückkehren können. Antippen einer leeren Fläche oder Escape MUST die Hervorhebung aufheben. Im Modus „Anordnen“ wählt das Antippen das Regal zum Anordnen aus, statt die Kamera zu fahren.

#### Scenario: Regal öffnen
- **GIVEN** ich sehe den Kellerraum mit dem Regal „Keller links“
- **WHEN** ich das Regal antippe und „Regal öffnen“ wähle
- **THEN** sehe ich die Regaldetailansicht von „Keller links“

#### Scenario: Vor das Regal treten
- **GIVEN** ich sehe den Kellerraum in der Übersicht
- **WHEN** ich das Regal „Keller links“ antippe
- **THEN** steht die Kamera auf Augenhöhe vor „Keller links“ im Modus „Begehen“
- **AND** die Infoleiste von „Keller links“ ist zu sehen

#### Scenario: Auswahl aufheben
- **GIVEN** ein Regal ist hervorgehoben
- **WHEN** ich auf eine leere Stelle des Bodens tippe oder Escape drücke
- **THEN** verschwindet die Hervorhebung und die Infoleiste

#### Scenario: Bewegung reduzieren
- **GIVEN** mein Gerät ist auf „Bewegung reduzieren“ eingestellt
- **WHEN** ich ein Regal antippe oder die Ansicht zurücksetze
- **THEN** springt die Kamera ohne Animation an das Ziel
