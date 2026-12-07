## MODIFIED Requirements

### Requirement: Gehen und Umsehen mit Tastatur und Maus
Im Modus „Begehen“ SHALL der Benutzer mit W/S oder den Pfeiltasten hoch/runter vorwärts und rückwärts gehen, mit A/D seitwärts gehen und mit den Pfeiltasten links/rechts den Blick nach links bzw. rechts drehen. Durch Ziehen mit der Maus SHALL er nach links, rechts, oben und unten blicken können. Der Blick nach oben und unten MUST begrenzt sein, sodass man nicht über Kopf blickt. Die Gehgeschwindigkeit MUST gleichmäßig sein (etwa 1,2 m/s) und die Drehgeschwindigkeit der Pfeiltasten MUST gleichmäßig sein (etwa 90° pro Sekunde), beides unabhängig von der Bildrate. Drehen mit den Pfeiltasten MUST den Standort nicht verändern und MUST mit gleichzeitigem Gehen kombinierbar sein.

#### Scenario: Vorwärts gehen
- **GIVEN** ich stehe im Raum und blicke auf das Regal „Keller links“
- **WHEN** ich W gedrückt halte
- **THEN** gehe ich gleichmäßig auf „Keller links“ zu

#### Scenario: Mit Pfeiltaste drehen
- **GIVEN** ich stehe im Raum und blicke auf „Keller links“
- **WHEN** ich die Pfeiltaste rechts etwa eine Sekunde gedrückt halte
- **THEN** dreht sich mein Blick um etwa 90° nach rechts
- **AND** mein Standort bleibt unverändert

#### Scenario: Drehen beim Gehen
- **WHEN** ich gleichzeitig die Pfeiltaste hoch und die Pfeiltaste links gedrückt halte
- **THEN** gehe ich eine Linkskurve

#### Scenario: Seitwärts mit A/D
- **WHEN** ich D gedrückt halte
- **THEN** gehe ich seitwärts nach rechts, ohne den Blick zu drehen

#### Scenario: Umsehen
- **WHEN** ich mit gedrückter Maustaste nach rechts ziehe
- **THEN** dreht sich mein Blick nach rechts, ohne dass ich meinen Standort verändere

#### Scenario: Blick begrenzt
- **WHEN** ich die Maus weit nach unten ziehe
- **THEN** blicke ich höchstens steil auf den Boden, aber nie über Kopf

#### Scenario: Tasten in Eingabefeldern
- **GIVEN** der Fokus liegt in einem Eingabefeld der Seite
- **WHEN** ich W oder eine Pfeiltaste drücke
- **THEN** bewegt sich die Kamera nicht

## ADDED Requirements

### Requirement: Aus der Übersicht auf den Boden springen
In der „Übersicht“ SHALL ein Klick oder Tipp auf eine Bodenstelle, die nicht von einem Regal getroffen wird, in den Modus „Begehen“ wechseln und die Kamera an diese Stelle auf Augenhöhe fahren. Der Blick MUST waagerecht in die Richtung zeigen, in die die Übersichtskamera auf den Boden blickte. Liegt die Stelle in einem Regal oder näher als der Mindestabstand an einer Wand, MUST die Kamera an der nächsten freien Stelle stehen. Ein Ziehen (Drehen der Übersicht) MUST nicht springen. Ein Klick auf ein Regal MUST weiterhin das Regal wählen. Ist „Anordnen“ aktiv, MUST ein Bodenklick nicht springen. Bei „Bewegung reduzieren“ MUST die Kamera ohne Animation an der Stelle stehen.

#### Scenario: Auf den Boden vor „Keller rechts“ klicken
- **GIVEN** ich sehe den Kellerraum in der Übersicht
- **WHEN** ich auf den freien Boden vor „Keller rechts“ klicke
- **THEN** ist der Modus „Begehen“ aktiv und ich stehe auf Augenhöhe an dieser Stelle
- **AND** ich blicke in die Richtung, in die ich zuvor von oben geschaut habe

#### Scenario: Klick in ein Regal hinein
- **WHEN** ich in der Übersicht auf die Bodenfläche direkt neben einem Regal klicke, die innerhalb des Mindestabstands liegt
- **THEN** stehe ich an der nächsten freien Stelle davor

#### Scenario: Regal angeklickt
- **WHEN** ich in der Übersicht auf das Regal „Keller links“ klicke
- **THEN** wird „Keller links“ gewählt und die Ansicht bleibt in der Übersicht

#### Scenario: Übersicht drehen
- **WHEN** ich in der Übersicht mit gedrückter Maustaste über den Boden ziehe
- **THEN** dreht sich die Übersicht und ich springe nicht in den Raum

#### Scenario: Beim Anordnen
- **GIVEN** „Anordnen“ ist aktiv
- **WHEN** ich auf den Boden klicke
- **THEN** bleibt die Ansicht in der Übersicht
