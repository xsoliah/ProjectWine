# rack-types Specification

## Purpose

Kellerbesitzer wählen, wie ihr Regal gebaut ist – geschlossen, offen, Metallgitter oder Weinfass –, damit der Keller in der App so aussieht wie in Wirklichkeit; beim Weinfass liegen die Flaschen in Lagen über und unter einem Fachboden.

## Requirements

### Requirement: Regaltyp wählen
Das System SHALL für jedes Regal einen Regaltyp aus „Geschlossen“, „Offen“, „Metallgitter“ und „Weinfass“ speichern. Beim Anlegen MUST „Geschlossen“ vorausgewählt sein; wird kein Typ angegeben, MUST das System „Geschlossen“ verwenden. Ein unbekannter Typ MUST mit einer verständlichen Fehlermeldung abgelehnt werden.

#### Scenario: Offenes Regal anlegen
- **WHEN** der Benutzer ein Regal „Gewölbe“ mit Höhe 4, Breite 8 und Typ „Offen“ anlegt
- **THEN** existiert das Regal „Gewölbe“ mit Typ „Offen“ und 32 freien Fächern

#### Scenario: Ohne Typangabe
- **WHEN** ein Regal ohne Typ angelegt wird
- **THEN** hat es den Typ „Geschlossen“

#### Scenario: Unbekannter Typ
- **WHEN** ein Regal mit einem nicht vorhandenen Typ angelegt oder geändert wird
- **THEN** lehnt das System die Aktion ab und das Regal bleibt unverändert

### Requirement: Regaltyp ändern
Der Benutzer SHALL den Typ eines bestehenden Regals ändern können (Einschränkung beim Weinfass siehe „Weinfass im Kellerraum“). Die Belegung der Fächer MUST dabei unverändert bleiben.

#### Scenario: Typ wechseln mit Flaschen
- **GIVEN** ein geschlossenes Regal mit 4 eingelagerten Flaschen
- **WHEN** der Benutzer den Typ auf „Metallgitter“ ändert
- **THEN** hat das Regal den Typ „Metallgitter“
- **AND** die 4 Flaschen liegen in denselben Fächern wie vorher

### Requirement: Bestehende Regale bleiben geschlossen
Regale, die vor Einführung der Regaltypen angelegt wurden, MUST den Typ „Geschlossen“ haben und unverändert aussehen.

#### Scenario: Altes Regal
- **GIVEN** ein Regal aus der Zeit vor den Regaltypen
- **WHEN** der Benutzer es in 3D öffnet
- **THEN** hat es den Typ „Geschlossen“ und sieht aus wie bisher

### Requirement: Darstellung je Regaltyp
Die 3D-Regalansicht und der 3D-Kellerraum SHALL jedes Gestell-Regal (geschlossen, offen, Metallgitter) nach seinem Typ zeichnen:
- „Geschlossen“: Holzgestell mit Rückwand, Böden zwischen den Reihen und Trennwänden zwischen den Spalten (bisheriges Aussehen).
- „Offen“: Holzgestell aus Seitenpfosten und Querleisten unter jeder Reihe, ohne Rückwand und ohne Trennwände zwischen den Spalten; die Flaschen sind auch von hinten und von der Seite sichtbar.
- „Metallgitter“: schmaler dunkler Metallrahmen mit dünnen Streben als Flaschenauflagen, ohne Rückwand und ohne geschlossene Böden.

Fächer, Flaschenpositionen, Außenmaße und Platzbedarf im Raum MUST für diese drei Typen gleich sein. Antippen, Reihenauswahl, Flaschenzoom und Navigation MUST bei allen Typen gleich funktionieren.

#### Scenario: Offenes Regal in 3D
- **GIVEN** ein offenes Regal mit Höhe 3 und Breite 4, in dem 2 Flaschen liegen
- **WHEN** der Benutzer es in 3D ansieht
- **THEN** sind keine Rückwand und keine Trennwände zu sehen
- **AND** die 2 Flaschen liegen in ihren Fächern auf Querleisten

#### Scenario: Fach im offenen Regal antippen
- **GIVEN** ein offenes Regal
- **WHEN** der Benutzer in der 3D-Ansicht auf ein freies Fach tippt
- **THEN** wird die Reihe hervorgehoben und aufgelistet wie bei einem geschlossenen Regal

#### Scenario: Gleicher Platzbedarf
- **GIVEN** ein geschlossenes Regal mit Breite 6 steht im Kellerraum
- **WHEN** der Benutzer den Typ auf „Offen“ ändert
- **THEN** behält das Regal Position, Drehung und Grundfläche im Raum

### Requirement: Typ in der Übersicht
Die Regalübersicht und die Regaldetails SHALL den Typ jedes Regals anzeigen.

#### Scenario: Typ in der Liste
- **GIVEN** der Benutzer hat ein geschlossenes und ein offenes Regal
- **WHEN** er seine Regale auflistet
- **THEN** ist bei jedem Regal sein Typ zu sehen

### Requirement: Weinfass-Regal
Der Regaltyp „Weinfass“ SHALL ein liegendes Fass mit offener Vorderseite und einem waagrechten Fachboden etwa in halber Höhe darstellen. Statt Höhe und Breite MUST der Benutzer eine Fassgröße wählen: „Klein“ (Barrique, ca. 225 l) oder „Groß“ (ca. 500 l). Oberhalb und unterhalb des Fachbodens MUST je ein Fach liegen, in dem Flaschen in Lagen aufeinander liegen.

#### Scenario: Weinfass anlegen
- **WHEN** der Benutzer ein Regal „Fass“ vom Typ „Weinfass“ mit Größe „Klein“ anlegt
- **THEN** existiert das Regal mit einem oberen und einem unteren Fach und einer festen Kapazität, die sich aus der Fassgröße ergibt
- **AND** Höhe und Breite müssen nicht angegeben werden

#### Scenario: Kapazität des kleinen Fasses
- **WHEN** der Benutzer ein kleines Weinfass anlegt
- **THEN** fasst es 24 Flaschen: 12 über und 12 unter dem Fachboden, je Fach in Lagen zu 5, 4 und 3 Flaschen (die breiteste Lage direkt am Fachboden)

#### Scenario: Größeres Fass fasst mehr
- **WHEN** der Benutzer je ein kleines und ein großes Weinfass anlegt
- **THEN** hat das große Fass mehr Plätze als das kleine

### Requirement: Flaschenplätze im Fass
Im Weinfass SHALL jeder Platz durch Fach (oben/unten), Lage (von unten gezählt) und Position in der Lage (von links gezählt) bezeichnet werden. Die Flaschen einer Lage MUST versetzt in den Mulden der Lage darunter liegen; die unterste Lage eines Fachs liegt auf dem Fachboden bzw. dem Fassboden. Die Anzahl der Plätze je Lage MUST dem runden Querschnitt folgen, sodass keine Flasche über die Fasswand hinausragt. Jeder Platz fasst genau eine Flasche; Einlagern, Umlagern, Entnehmen und Platzvorschläge MUST wie bei Fächern anderer Regale funktionieren.

#### Scenario: Lagen werden zur Mitte breiter
- **GIVEN** ein kleines Weinfass
- **WHEN** der Benutzer die Plätze des unteren Fachs ansieht
- **THEN** hat die unterste Lage weniger Plätze als die Lage direkt unter dem Fachboden

#### Scenario: Flasche ins Fass legen
- **GIVEN** ein leeres Weinfass
- **WHEN** der Benutzer eine Flasche „Sassicaia“ 2021 auf den Platz „unten, Lage 1, Position 2“ legt
- **THEN** liegt die Flasche dort und das Fass zeigt einen belegten Platz

#### Scenario: Platz außerhalb des Fasses
- **WHEN** der Benutzer eine Flasche auf eine Position legen will, die es in dieser Lage nicht gibt
- **THEN** lehnt das System die Aktion mit einer verständlichen Fehlermeldung ab

### Requirement: Weinfass in Ansichten
Die Raster-Ansicht SHALL ein Weinfass als zwei Fächer zeigen, deren Lagen von oben nach unten unterschiedlich lang sind. Die 3D-Ansicht MUST ein Holzfass mit Dauben und Metallreifen von vorne zeigen, mit dem Fachboden in der Mitte und den Flaschen mit dem Hals zum Betrachter in versetzten Lagen. Antippen einer Flasche oder eines Platzes MUST die Lage hervorheben und auflisten wie eine Reihe in anderen Regalen; Flaschenzoom und Navigation MUST funktionieren.

#### Scenario: Fass in 3D
- **GIVEN** ein Weinfass mit 5 Flaschen im unteren Fach
- **WHEN** der Benutzer es in 3D öffnet
- **THEN** sieht er ein liegendes Fass mit Fachboden, die 5 Flaschen liegen gestapelt im unteren Fach

#### Scenario: Lage antippen
- **WHEN** der Benutzer im Fass auf eine Flasche tippt
- **THEN** wird ihre Lage hervorgehoben und alle Plätze dieser Lage werden von links nach rechts aufgelistet

### Requirement: Weinfass im Kellerraum
Im Kellerraum SHALL ein Weinfass mit seinem Durchmesser als Breite und einer Tiefe von rund 40 cm (so tief, dass eine Flasche hineinpasst) Platz belegen und wie andere Regale platziert, gedreht und erhöht werden können. Der Typ eines Regals MUST nur zwischen „Weinfass“ und einem anderen Typ gewechselt werden können, wenn das Regal leer ist.

#### Scenario: Fass im Raum
- **GIVEN** ein kleines Weinfass
- **WHEN** der Benutzer es im Kellerraum aufstellt
- **THEN** belegt es eine Grundfläche von Fassdurchmesser × ca. 40 cm und überschneidet sich nicht mit anderen Regalen

#### Scenario: Volles Regal zum Fass machen
- **GIVEN** ein geschlossenes Regal mit eingelagerten Flaschen
- **WHEN** der Benutzer den Typ auf „Weinfass“ ändert
- **THEN** lehnt das System dies ab mit dem Hinweis, das Regal zuerst zu leeren

### Requirement: Ausgefahrene Reihe auf Augenhöhe
Wird im Kellerraum eine Reihe (bzw. Fasslage) ausgefahren, SHALL die Kamera auf die Höhe der Mitte der herausgefahrenen Flaschen gehen und waagrecht von vorne darauf schauen – unabhängig davon, wie hoch das Regal oder sein Podest steht –, in einem Abstand, in dem die ganze Reihe zu sehen ist. Die Kamerahöhe MUST zwischen 25 cm über dem Boden und 10 cm unter der Decke bleiben. Beim Einfahren MUST die Kamera wieder auf Augenhöhe und, wenn man sich nicht bewegt hat, an die vorherige Stelle zurückkehren.

#### Scenario: Regal auf einem Podest
- **GIVEN** ein Regal steht auf einem 120 cm hohen Podest
- **WHEN** der Benutzer im Kellerraum eine Reihe ausfährt
- **THEN** schaut die Kamera auf Höhe der herausgefahrenen Flaschen waagrecht auf die Reihe

#### Scenario: Unterste Reihe
- **WHEN** der Benutzer die unterste Reihe eines Regals auf dem Boden ausfährt
- **THEN** geht die Kamera nach unten, aber nicht tiefer als 25 cm über den Boden

#### Scenario: Reihe einfahren
- **GIVEN** eine Reihe ist ausgefahren und die Kamera steht auf Flaschenhöhe
- **WHEN** der Benutzer die Reihe einfährt
- **THEN** ist die Kamera wieder auf Augenhöhe
