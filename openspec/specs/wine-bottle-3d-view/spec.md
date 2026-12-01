# wine-bottle-3d-view Specification

## Purpose

TBD - created by archiving change show-back-label-in-3d. Update Purpose after archive.

## Requirements

### Requirement: Rückenetikett in 3D
Hat ein Wein ein Rückseitenbild, SHALL die 3D-Ansicht es als Etikett auf die Rückseite der Flasche legen, gegenüber dem Vorderetikett und auf dessen Höhe. Es MUST um den Flaschenkörper gewölbt sein, sein Seitenverhältnis behalten, den Flaschenumfang nicht überschreiten und das Vorderetikett nicht überlappen. Ohne Rückseitenbild MUST die Rückseite der Flasche unverändert Glas zeigen.

#### Scenario: Flasche umdrehen
- **GIVEN** „Sassicaia“ hat ein Etikettenbild und ein Rückseitenbild
- **WHEN** ich die Flasche in der 3D-Ansicht auf die Rückseite drehe
- **THEN** sehe ich dort das Rückenetikett, unverzerrt und vollständig
- **AND** auf der Vorderseite sitzt weiterhin das Vorderetikett

#### Scenario: Breites Rückseitenfoto
- **GIVEN** das Rückseitenbild ist viel breiter als hoch
- **WHEN** ich die Rückseite betrachte
- **THEN** ist das Etikett nicht breiter als der Flaschenumfang erlaubt und behält seine Proportionen

#### Scenario: Ohne Rückseitenbild
- **GIVEN** „Zweigelt“ hat kein Rückseitenbild
- **WHEN** ich die 3D-Ansicht öffne
- **THEN** zeigt die Flasche kein Rückenetikett und verhält sich wie bisher

#### Scenario: Rückseite wird entfernt
- **GIVEN** die 3D-Ansicht zeigt das Rückenetikett
- **WHEN** ich die Rückseite des Weins entferne
- **THEN** verschwindet das Rückenetikett ohne Neuladen der Seite

### Requirement: Volle Drehung mit Rückseite
Hat ein Wein ein Rückseitenbild, SHALL sich die Flasche in der 3D-Ansicht waagerecht beliebig weit drehen lassen (Maus, Finger, Pfeiltasten links/rechts), damit die Rückseite erreichbar ist; die Neigung MUST begrenzt bleiben. Ohne Rückseitenbild MUST die Drehung wie bisher begrenzt sein.

#### Scenario: Ganz herumdrehen
- **GIVEN** „Sassicaia“ hat ein Rückseitenbild
- **WHEN** ich die Flasche mit der Maus um mehr als eine halbe Umdrehung ziehe
- **THEN** dreht sie sich bis zur Rückseite und weiter

#### Scenario: Tastatur
- **GIVEN** „Sassicaia“ hat ein Rückseitenbild und die 3D-Ansicht ist fokussiert
- **WHEN** ich mehrfach die Pfeiltaste nach rechts drücke
- **THEN** dreht sich die Flasche über die Seite bis zur Rückseite

#### Scenario: Ohne Rückseitenbild begrenzt
- **GIVEN** „Zweigelt“ hat kein Rückseitenbild
- **WHEN** ich die Flasche weit zur Seite ziehe
- **THEN** stoppt die Drehung an der bisherigen Grenze

### Requirement: Rückseite per Schaltfläche zeigen
Hat ein Wein ein Rückseitenbild, SHALL die 3D-Ansicht eine Schaltfläche „Rückseite zeigen“ anbieten, die die Flasche weich auf die Rückseite dreht und danach „Vorderseite zeigen“ heißt. „Ansicht zurücksetzen“ MUST wieder die Vorderseite zeigen. Bei der Einstellung „Bewegung reduzieren“ MUST die Drehung ohne Animation springen. Die Schaltfläche MUST per Tastatur bedienbar sein.

#### Scenario: Zur Rückseite
- **GIVEN** die 3D-Ansicht zeigt die Vorderseite von „Sassicaia“, das ein Rückseitenbild hat
- **WHEN** ich „Rückseite zeigen“ wähle
- **THEN** dreht sich die Flasche auf die Rückseite
- **AND** die Schaltfläche heißt „Vorderseite zeigen“

#### Scenario: Keine Schaltfläche ohne Rückseite
- **GIVEN** „Zweigelt“ hat kein Rückseitenbild
- **WHEN** ich die 3D-Ansicht öffne
- **THEN** gibt es keine Schaltfläche „Rückseite zeigen“

#### Scenario: Bewegung reduzieren
- **GIVEN** der Browser meldet „Bewegung reduzieren“
- **WHEN** ich „Rückseite zeigen“ wähle
- **THEN** springt die Ansicht ohne Animation auf die Rückseite

### Requirement: 3D-Ansicht in der Einzelansicht
Die Detailansicht SHALL eine 3D-Ansicht der Flasche anbieten, die sich mit dem flachen Etikettenbild umschalten lässt. Die Flasche MUST mit Maus oder Finger drehbar sein, im Rahmen einer begrenzten Drehung wie im Regal, und MUST in der Farbe des Weintyps dargestellt werden. Die Form MUST dem erkannten Flaschenmaß entsprechen, sonst einer Standardflasche nach Weintyp und Flaschengröße. Das Etikettenbild SHALL als Textur auf die Flasche gelegt werden.

#### Scenario: Flasche drehen
- **GIVEN** „Sassicaia“ hat ein Flaschenmaß und ein Etikettenbild
- **WHEN** ich die 3D-Ansicht öffne und die Flasche ziehe
- **THEN** dreht sich die Flasche mit erkannter Form und aufgebrachtem Etikett

#### Scenario: Ohne Flaschenmaß
- **GIVEN** „Zweigelt“ hat ein Etikettenbild, aber kein Flaschenmaß
- **WHEN** ich die 3D-Ansicht öffne
- **THEN** sehe ich eine Standardflasche des Weintyps mit dem Etikett an einer geschätzten Stelle

#### Scenario: Ohne Etikettenbild
- **GIVEN** ein Wein hat kein Etikettenbild
- **WHEN** ich die Detailansicht öffne
- **THEN** gibt es die 3D-Ansicht als Flasche ohne Etikett oder sie wird nicht angeboten, aber die Ansicht bleibt bedienbar

### Requirement: Etikett in echter Größe und Lage
Das Etikett SHALL in der 3D-Ansicht größengetreu auf die Flasche übertragen werden: Breite und Höhe des Etiketts im Verhältnis zur Flasche sowie seine Höhe über dem Flaschenboden MUST dem Flaschenmaß entsprechen. Das Etikett MUST seine Proportionen behalten, um den Flaschenkörper gewölbt sein und MUST den Flaschenumfang nicht überschreiten. Das Etikett MUST an der Stelle sitzen, an der es auf dem Foto saß, auch wenn es nicht mittig sitzt.

#### Scenario: Schmales Etikett
- **GIVEN** das Etikett von „Sassicaia“ ist deutlich schmaler als die Flasche und sitzt im unteren Drittel
- **WHEN** ich die 3D-Ansicht betrachte
- **THEN** ist das Etikett entsprechend schmal und sitzt im unteren Drittel
- **AND** daneben ist Glas sichtbar

#### Scenario: Breites Etikett
- **GIVEN** das Etikett reicht um den größten Teil des Umfangs
- **WHEN** ich die Flasche drehe
- **THEN** umschließt das Etikett die Flasche, ohne sich selbst zu überlappen

### Requirement: Anpassung wirkt auf die 3D-Ansicht
Nach dem Anpassen von Flaschenumriss oder Etikettenlage im Editor SHALL die 3D-Ansicht das neue Flaschenmaß ohne Neuladen der Seite zeigen.

#### Scenario: Nach dem Anpassen
- **GIVEN** ich habe die Etikettenlage von „Sassicaia“ nach oben geschoben
- **WHEN** ich zur 3D-Ansicht wechsle
- **THEN** sitzt das Etikett an der neuen Stelle

### Requirement: Barrierefreiheit und Rückfall
Die 3D-Ansicht MUST per Tastatur bedienbar sein (Pfeiltasten drehen) und einen Textersatz „3D-Ansicht der Flasche <Weinname>“ haben. Ist WebGL nicht verfügbar, MUST die Ansicht auf das flache Etikettenbild zurückfallen und einen Hinweis zeigen. Bei der Einstellung „Bewegung reduzieren“ MUST keine automatische Drehung stattfinden.

#### Scenario: Ohne WebGL
- **GIVEN** der Browser unterstützt kein WebGL
- **WHEN** ich die Detailansicht öffne
- **THEN** sehe ich das flache Etikettenbild mit einem Hinweis, dass die 3D-Ansicht nicht verfügbar ist

#### Scenario: Tastatur
- **WHEN** ich die 3D-Ansicht fokussiere und die Pfeiltaste nach rechts drücke
- **THEN** dreht sich die Flasche

### Requirement: 3D-Ansicht als Standardansicht
Die Detailansicht SHALL beim Öffnen eines Weins die 3D-Ansicht der Flasche zeigen, sofern WebGL verfügbar ist. Das flache Etikettenbild und, falls vorhanden, das Flaschenbild MUST weiterhin über den Umschalter erreichbar sein. Die zuletzt gewählte Ansicht MUST nicht über das Verlassen der Detailansicht hinaus gemerkt werden; jedes Öffnen eines Weins beginnt wieder mit der 3D-Ansicht.

#### Scenario: Wein öffnen
- **GIVEN** „Sassicaia“ hat ein Etikettenbild und WebGL ist verfügbar
- **WHEN** ich die Einzelansicht öffne
- **THEN** sehe ich die drehbare 3D-Flasche
- **AND** im Umschalter ist „3D-Ansicht“ als aktiv markiert

#### Scenario: Zum flachen Etikett wechseln
- **GIVEN** die Einzelansicht zeigt die 3D-Ansicht
- **WHEN** ich „Etikett“ wähle
- **THEN** sehe ich das flache Etikettenbild

#### Scenario: Ansicht wird nicht gemerkt
- **GIVEN** ich habe in „Sassicaia“ auf „Etikett“ gewechselt
- **WHEN** ich zurück in den Keller gehe und „Sassicaia“ erneut öffne
- **THEN** zeigt die Einzelansicht wieder die 3D-Ansicht

#### Scenario: Ohne WebGL
- **GIVEN** der Browser unterstützt kein WebGL
- **WHEN** ich die Einzelansicht öffne
- **THEN** sehe ich das flache Etikettenbild mit dem Hinweis, dass die 3D-Ansicht nicht verfügbar ist
- **AND** es gibt keinen leeren oder fehlerhaften 3D-Bereich

#### Scenario: Ohne Etikettenbild
- **GIVEN** ein Wein hat kein Etikettenbild
- **WHEN** ich die Einzelansicht öffne
- **THEN** zeigt die 3D-Ansicht eine Flasche ohne Etikett und bleibt bedienbar
