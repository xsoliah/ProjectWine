# cellar-room-walk Specification

## Purpose

Man kann in der 3D-Ansicht des Kellerraums in Ego-Perspektive zwischen den Regalen hindurchgehen und direkt im Raum Reihen ausfahren, Flaschen heranzoomen und durchblättern, ohne den Raum zu verlassen.

## Requirements

### Requirement: Modus „Begehen“
Der Kellerraum SHALL neben der „Übersicht“ einen Modus „Begehen“ anbieten, erreichbar über einen Umschalter auf der 3D-Fläche. Im Modus „Begehen“ MUST die Kamera auf Augenhöhe (etwa 1,60 m über dem Boden) im Raum stehen und waagerecht blicken. Beim ersten Wechsel MUST sie an einer freien Stelle nahe der Raummitte stehen und auf das nächstgelegene Regal blicken. Der Modus „Anordnen“ MUST zur „Übersicht“ wechseln.

#### Scenario: In den Raum gehen
- **GIVEN** ich sehe den Kellerraum mit zwei Regalen in der Übersicht
- **WHEN** ich „Begehen“ wähle
- **THEN** stehe ich auf Augenhöhe im Raum und blicke auf das nächstgelegene Regal

#### Scenario: Zurück zur Übersicht
- **GIVEN** ich bin im Modus „Begehen“
- **WHEN** ich „Übersicht“ oder „Ansicht zurücksetzen“ wähle
- **THEN** sehe ich wieder den ganzen Raum von oben

#### Scenario: Anordnen beendet das Begehen
- **GIVEN** ich bin im Modus „Begehen“
- **WHEN** ich „Anordnen“ wähle
- **THEN** wechselt die Ansicht zur Übersicht und ich kann Regale verschieben

#### Scenario: Raum ohne Regale
- **GIVEN** mein Kellerraum hat keine platzierten Regale
- **WHEN** ich „Begehen“ wähle
- **THEN** stehe ich in der Raummitte und blicke zur hinteren Wand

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

### Requirement: Gehen und Umsehen auf Touch-Geräten
Auf Touch-Geräten SHALL der Modus „Begehen“ links unten auf der 3D-Fläche einen Joystick zum Gehen zeigen; Wischen auf der übrigen Fläche MUST den Blick drehen. Die Gehgeschwindigkeit MUST mit der Auslenkung des Joysticks zunehmen. Joystick und Wischen MUST gleichzeitig mit zwei Fingern nutzbar sein, und der Joystick MUST die Weinbeschreibung nicht verdecken.

#### Scenario: Mit dem Joystick gehen
- **GIVEN** ich bin auf dem Handy im Modus „Begehen“
- **WHEN** ich den Joystick nach vorne schiebe
- **THEN** gehe ich in Blickrichtung, je weiter ausgelenkt, desto schneller

#### Scenario: Gehen und gleichzeitig umsehen
- **WHEN** ich mit einem Finger den Joystick halte und mit einem zweiten Finger wische
- **THEN** gehe ich weiter und drehe dabei den Blick

### Requirement: Durch Tippen auf den Boden gehen
Im Modus „Begehen“ SHALL ein Tipp auf eine freie Bodenstelle die Kamera weich dorthin gehen lassen, mit unveränderter Blickhöhe und zur Gehrichtung gedrehtem Blick. Liegt die Stelle in oder hinter einem Hindernis, MUST die Kamera an der nächsten freien Stelle davor stehen bleiben. Jede andere Bewegungseingabe MUST das Gehen sofort abbrechen.

#### Scenario: Zum Regal gehen
- **GIVEN** zwischen mir und dem Regal „Keller rechts“ ist der Boden frei
- **WHEN** ich auf den Boden vor „Keller rechts“ tippe
- **THEN** gehe ich in einer weichen Bewegung dorthin und blicke in Gehrichtung

#### Scenario: Gehen abbrechen
- **GIVEN** ich gehe nach einem Tipp gerade zu einer Bodenstelle
- **WHEN** ich eine Bewegungstaste drücke oder den Joystick bewege
- **THEN** endet das automatische Gehen und ich steuere selbst

### Requirement: Wände und Regale halten auf
Im Modus „Begehen“ MUST die Kamera innerhalb des Raums bleiben und einen Mindestabstand von etwa 25 cm zu Wänden und zur Grundfläche jedes Regals halten. Trifft eine Bewegung auf ein Hindernis, MUST die Kamera daran entlanggleiten statt stehen zu bleiben oder hindurchzugehen. Die Tür ist kein Durchgang.

#### Scenario: Gegen ein Regal laufen
- **GIVEN** ich stehe direkt vor „Keller links“
- **WHEN** ich weiter vorwärts gehe
- **THEN** bleibe ich etwa 25 cm vor dem Regal stehen und gehe nicht hindurch

#### Scenario: An der Wand entlang
- **WHEN** ich schräg auf eine Wand zugehe
- **THEN** gleite ich an der Wand entlang, ohne den Raum zu verlassen

#### Scenario: Durch die Tür
- **WHEN** ich auf die Tür zugehe
- **THEN** bleibe ich vor der Tür im Raum stehen

### Requirement: Reihe im Raum ausfahren
Im Modus „Begehen“ SHALL das Antippen einer Flasche oder eines Fachs eines Regals in der Nähe (bis etwa 3 m Abstand) dessen Reihe auswählen: Die Flaschen MUST wie in der Regal-Einzelansicht weich herausfahren und sich mit dem Etikett zum Betrachter aufrichten. Höchstens eine Reihe im ganzen Raum ist ausgewählt. Wegdrehen oder Weggehen lässt die Reihe ausgefahren; Schließen, Tipp ins Leere, Escape und „Reihe einfahren“ fahren sie ein.

#### Scenario: Reihe 2 von „Keller links“ ausfahren
- **GIVEN** ich stehe vor „Keller links“, in Reihe 2 liegen „Sassicaia“ 2021 und „Zweigelt“
- **WHEN** ich auf eine Flasche in Reihe 2 tippe
- **THEN** fahren beide Flaschen heraus und stehen aufrecht mit dem Etikett zu mir
- **AND** die Flaschen aller anderen Reihen und Regale bleiben liegen

#### Scenario: Reihe in einem anderen Regal wählen
- **GIVEN** in „Keller links“ ist Reihe 2 ausgefahren
- **WHEN** ich zu „Keller rechts“ gehe und dort auf Reihe 1 tippe
- **THEN** fährt Reihe 2 von „Keller links“ ein und Reihe 1 von „Keller rechts“ fährt heraus

#### Scenario: Regal zu weit weg
- **GIVEN** „Keller rechts“ ist 5 m entfernt
- **WHEN** ich auf eine seiner Flaschen tippe
- **THEN** gehe ich vor das Regal, ohne eine Reihe auszufahren

#### Scenario: Reihe einfahren
- **GIVEN** eine Reihe ist ausgefahren
- **WHEN** ich „Reihe einfahren“ wähle, Escape drücke oder auf eine Stelle ohne Flasche tippe
- **THEN** legen sich die Flaschen wieder und fahren ins Regal

### Requirement: Flasche im Raum zoomen
Ist im Raum eine Reihe ausgefahren, SHALL das Antippen einer ihrer Flaschen die Kamera weich auf diese Flasche fahren und unten die Weinbeschreibung mit „Fach-Aktionen“ und „Zum Wein“ zeigen, wie in der Regal-Einzelansicht. „Vorherige“ und „Nächste“ (auch Pfeiltasten und Wischen) MUST zur Nachbarflasche derselben Reihe wechseln. „Zurück zur Reihe“ und Escape MUST zum Standort vor dem Zoom zurückkehren.

#### Scenario: Auf „Sassicaia“ zoomen
- **GIVEN** Reihe 2 von „Keller links“ ist ausgefahren
- **WHEN** ich auf „Sassicaia“ 2021 tippe
- **THEN** fährt die Kamera auf die Flasche, das Etikett ist gut lesbar
- **AND** unten erscheint die Weinbeschreibung von „Sassicaia“ 2021

#### Scenario: Zur nächsten Flasche
- **GIVEN** die Kamera ist auf „Sassicaia“ in Spalte 3 gezoomt und in Spalte 5 liegt „Zweigelt“
- **WHEN** ich „Nächste“ wähle
- **THEN** fährt die Kamera zu „Zweigelt“ und die Beschreibung wechselt

#### Scenario: Zurück an den Standort
- **GIVEN** ich habe von meinem Standort vor „Keller links“ auf eine Flasche gezoomt
- **WHEN** ich „Zurück zur Reihe“ wähle
- **THEN** stehe ich wieder an meinem vorherigen Standort und die Reihe bleibt ausgefahren

#### Scenario: Aus dem Raum trinken
- **GIVEN** die Kamera ist auf „Sassicaia“ in Reihe 2, Spalte 3 gezoomt
- **WHEN** ich „Fach-Aktionen“ und dann „Trinken“ wähle
- **THEN** ist das Fach frei und im Raum liegt dort keine Flasche mehr

### Requirement: Flaschen aus der Nähe im Detail
Im Kellerraum SHALL jede Flasche eines Regals, das im Modus „Begehen“ höchstens etwa 3 m entfernt ist, sowie jede Flasche einer ausgefahrenen Reihe mit der Form, Glasfarbe und dem Etikett ihres Weins dargestellt werden, wie in der Regal-Einzelansicht. Weiter entfernte Flaschen und alle Flaschen in der Übersicht MUST in der vereinfachten Darstellung (Flaschenboden in Glasfarbe) bleiben. Lässt sich ein Etikett nicht laden, MUST das neutrale Etikett erscheinen. Die Etiketten der Detailflaschen MUST schon ab etwa 3 m Abstand scharf und ohne Farbsäume benachbarter Etiketten erscheinen, nicht erst aus nächster Nähe.

#### Scenario: Näher herangehen
- **GIVEN** ich stehe 5 m vor „Keller links“
- **WHEN** ich bis auf 2 m herangehe
- **THEN** zeigen die Flaschen von „Keller links“ ihre Flaschenform und ihr Etikett

#### Scenario: Etikett aus 2–3 m lesbar
- **GIVEN** in „Keller links“ liegt eine Flasche mit Etikettenfoto
- **WHEN** ich 2,5 m vor dem Regal stehe
- **THEN** ist das Etikett scharf erkennbar und nicht mit Farben anderer Etiketten vermischt

#### Scenario: Übersicht bleibt einfach
- **WHEN** ich den Raum in der Übersicht ansehe
- **THEN** sind die belegten Fächer als Flaschenböden in Glasfarbe erkennbar

### Requirement: Begehen im Keller eines Freundes
Im Kellerraum eines Freundes SHALL der Modus „Begehen“ mit Gehen, Reihe ausfahren, Flasche zoomen und Durchblättern ebenso verfügbar sein. Die Weinbeschreibung MUST dort ohne „Fach-Aktionen“ erscheinen, und „Anordnen“ MUST fehlen.

#### Scenario: Durch Annas Keller gehen
- **GIVEN** ich bin mit Anna befreundet und sie hat einen Kellerraum mit Regalen
- **WHEN** ich ihren Kellerraum begehe und auf eine Flasche zoome
- **THEN** sehe ich die Weinbeschreibung ohne „Fach-Aktionen“

### Requirement: Bewegung reduzieren und Barrierefreiheit
Ist auf dem Gerät „Bewegung reduzieren“ eingestellt, MUST jede automatische Kamerafahrt (Tipp auf den Boden, Zoom, Wechsel der Ansicht) ohne Animation direkt ans Ziel springen; selbst gesteuertes Gehen bleibt möglich. Umschalter, „Reihe einfahren“ und die Leiste MUST per Tastatur erreichbar und mit zugänglicher Bezeichnung versehen sein.

#### Scenario: Ohne Animation zum Boden
- **GIVEN** mein Gerät ist auf „Bewegung reduzieren“ eingestellt
- **WHEN** ich auf eine Bodenstelle tippe
- **THEN** stehe ich sofort an dieser Stelle

#### Scenario: Umschalter per Tastatur
- **WHEN** ich mit der Tabulatortaste zum Umschalter gehe und „Begehen“ wähle
- **THEN** stehe ich im Raum und kann mit den Pfeiltasten gehen

### Requirement: Wände beim Wechsel der Ansicht
Im Modus „Begehen“ und während jeder Kamerafahrt MUST eine Wand nur so lange durchsichtig sein, wie die Kamera außerhalb dieser Wand steht; innerhalb des Raums MUST jede Wand undurchsichtig sein. In der ruhenden „Übersicht“ SHALL die Wand auf der Seite der Kamera durchsichtig sein.

#### Scenario: In den Raum fliegen
- **WHEN** ich von der „Übersicht“ zu „Begehen“ wechsle
- **THEN** bleibt die Vorderwand durchsichtig, bis die Kamera sie durchquert hat, und wird danach undurchsichtig

#### Scenario: Zurück zur Übersicht
- **GIVEN** ich stehe im Modus „Begehen“ nahe der linken Wand
- **WHEN** ich zur „Übersicht“ wechsle
- **THEN** bleibt die linke Wand während der ganzen Kamerafahrt undurchsichtig
- **AND** die Vorderwand wird erst durchsichtig, wenn die Kamera den Raum verlassen hat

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

### Requirement: Flaschen bleiben im Regal
Im Kellerraum MUST keine Flasche – weder in der vereinfachten noch in der Detaildarstellung – hinten oder seitlich aus dem Regalkörper herausragen, unabhängig von der Regaltiefe und dem Regaltyp. Eine ausgefahrene Reihe ist davon ausgenommen, solange sie nach vorne ausgefahren ist.

#### Scenario: Flaches Regal von hinten
- **GIVEN** ein Regal ist weniger tief als eine Flasche lang
- **WHEN** ich das Regal in der Übersicht oder beim Begehen von hinten ansehe
- **THEN** sind keine Flaschenböden oder -hälse hinter der Regalrückseite sichtbar

#### Scenario: Flaschenböden vorne sichtbar
- **WHEN** ich ein belegtes Regal von vorne ansehe
- **THEN** sind die Flaschenböden in Glasfarbe vorne im Fach sichtbar
