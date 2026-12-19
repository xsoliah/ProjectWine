## ADDED Requirements

### Requirement: Mobile Navigation zeigt höchstens fünf Einträge
Das System SHALL auf dem Handy (Breite unter 960 px) in der unteren Navigationsleiste genau fünf Einträge anzeigen, in dieser Reihenfolge: „Übersicht“, „Keller“, „Regale“, „Proben“, „Mehr“. Die Einträge MUST ohne horizontales Scrollen nebeneinander stehen und jeweils mindestens 2,75 rem hoch antippbar sein. Die Leiste MUST nie mehr als fünf Einträge enthalten, auch wenn Entwürfe vorhanden sind.

#### Scenario: Fünf Einträge auf einem schmalen Handy
- **WHEN** ein angemeldeter Benutzer die Anwendung auf einem Handy mit 375 px Breite öffnet
- **THEN** zeigt die untere Leiste genau die Einträge „Übersicht“, „Keller“, „Regale“, „Proben“ und „Mehr“
- **AND** es gibt kein horizontales Scrollen
- **AND** jeder Eintrag ist mindestens 2,75 rem hoch antippbar

#### Scenario: Entwürfe vorhanden
- **WHEN** ein angemeldeter Benutzer auf dem Handy Entwürfe hat
- **THEN** bleibt die Leiste bei fünf Einträgen

### Requirement: Regale und Kellerraum teilen sich einen mobilen Tab
Das System SHALL auf dem Handy die Seiten „Regale“, „Regal-Detail“ und „Kellerraum“ dem Tab „Regale“ zuordnen. Auf den Seiten „Regale“ und „Kellerraum“ MUST oben ein Umschalter „Regale | Kellerraum“ stehen, der die jeweils andere Seite öffnet und die aktuelle markiert. Auf dem Desktop MUST dieser Umschalter nicht erscheinen.

#### Scenario: Wechsel von Regalen zum Kellerraum
- **WHEN** ein angemeldeter Benutzer auf dem Handy die Seite „Regale“ geöffnet hat und im Umschalter „Kellerraum“ antippt
- **THEN** wird die Seite „Kellerraum“ geöffnet
- **AND** der Tab „Regale“ bleibt als aktueller Eintrag markiert

#### Scenario: Kein Umschalter auf dem Desktop
- **WHEN** ein angemeldeter Benutzer die Seite „Regale“ bei 1440 px Breite öffnet
- **THEN** wird kein Umschalter „Regale | Kellerraum“ angezeigt

### Requirement: Verkostungen und Wein zum Essen teilen sich einen mobilen Tab
Das System SHALL auf dem Handy die Seiten „Verkostungen“ (inklusive Erfassen, Erfassen per Foto und Bearbeiten) und „Wein zum Essen“ dem Tab „Proben“ zuordnen. Auf den Seiten „Verkostungen“ und „Wein zum Essen“ MUST oben ein Umschalter „Verkostungen | Essen“ stehen, der die jeweils andere Seite öffnet und die aktuelle markiert. Auf dem Desktop MUST dieser Umschalter nicht erscheinen.

#### Scenario: Wechsel von Verkostungen zu Wein zum Essen
- **WHEN** ein angemeldeter Benutzer auf dem Handy die Seite „Verkostungen“ geöffnet hat und im Umschalter „Essen“ antippt
- **THEN** wird die Seite „Wein zum Essen“ geöffnet
- **AND** der Tab „Proben“ bleibt als aktueller Eintrag markiert

### Requirement: Mehr-Seite sammelt die übrigen Bereiche
Das System SHALL eine Seite „Mehr“ bereitstellen, die als Liste die Bereiche „Feed“, „Freunde“, „Entwürfe“, „Archiv“ und „Einstellungen“ anbietet. Jeder Listeneintrag MUST die zugehörige Seite öffnen. Der Eintrag „Entwürfe“ MUST die Anzahl fertiger Entwürfe anzeigen, wenn es welche gibt.

#### Scenario: Mehr öffnen
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Tab „Mehr“ antippt
- **THEN** zeigt die Seite die Einträge „Feed“, „Freunde“, „Entwürfe“, „Archiv“ und „Einstellungen“

### Requirement: Tab „Mehr“ markiert zugeordnete Seiten und zeigt fertige Entwürfe
Das System SHALL auf dem Handy den Tab „Mehr“ auf der Mehr-Seite und auf den Seiten Feed, Freunde, Profil, Entwürfe, Entwurf prüfen, Archiv, Einstellungen, Länder & Regionen und Rebsorten als aktuell markieren. Solange es fertige Entwürfe gibt, MUST der Tab ein Abzeichen mit deren Anzahl tragen.

#### Scenario: Fertige Entwürfe sichtbar machen
- **WHEN** ein angemeldeter Benutzer auf dem Handy zwei fertige Entwürfe hat
- **THEN** trägt der Tab „Mehr“ ein Abzeichen „2“
- **AND** der Listeneintrag „Entwürfe“ auf der Mehr-Seite zeigt ebenfalls „2“

#### Scenario: Bereich über Mehr erreichen
- **WHEN** ein angemeldeter Benutzer in „Mehr“ den Eintrag „Archiv“ antippt
- **THEN** wird das Archiv geöffnet
- **AND** der Tab „Mehr“ ist als aktueller Eintrag markiert

### Requirement: Desktop-Navigation bleibt unverändert
Das System SHALL auf Bildschirmen ab 960 px die Seitenleiste mit allen bisherigen Einträgen („Übersicht“, „Keller“, „Regale“, „Kellerraum“, „Wein zum Essen“, „Entwürfe“, „Archiv“, „Verkostungen“, „Feed“, „Freunde“, „Einstellungen“) und in der bisherigen Reihenfolge anzeigen. Der Tab „Mehr“ MUST dort nicht erscheinen.

#### Scenario: Seitenleiste auf dem Laptop
- **WHEN** ein angemeldeter Benutzer die Anwendung bei 1440 px Breite öffnet
- **THEN** zeigt die Seitenleiste alle bisherigen Einträge
- **AND** es gibt keinen Eintrag „Mehr“ und keine Umschalter auf den Seiten

## REMOVED Requirements

### Requirement: Kellerraum ist in der mobilen Navigation immer sichtbar
**Reason**: Die mobile Leiste hat nur noch fünf Einträge; der Kellerraum ist über den Tab „Regale“ und dessen Umschalter erreichbar.
**Migration**: Siehe „Regale und Kellerraum teilen sich einen mobilen Tab“.

### Requirement: Entwürfe-Eintrag bleibt nur bei vorhandenen Entwürfen sichtbar
**Reason**: Entwürfe stehen nicht mehr in der Leiste, sondern immer unter „Mehr“ (mit Abzeichen für fertige Entwürfe).
**Migration**: Siehe „Mehr-Seite sammelt die übrigen Bereiche“.

### Requirement: Navigation bleibt auf dem Handy in einer Leiste bedienbar
**Reason**: Ersetzt durch die Vorgabe von höchstens fünf Einträgen.
**Migration**: Siehe „Mobile Navigation zeigt höchstens fünf Einträge“.
