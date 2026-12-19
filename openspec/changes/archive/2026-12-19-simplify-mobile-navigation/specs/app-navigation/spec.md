## ADDED Requirements

### Requirement: Mobile Navigation zeigt höchstens fünf Einträge
Das System SHALL auf dem Handy (Breite unter 960 px) in der unteren Navigationsleiste genau fünf Einträge anzeigen, in dieser Reihenfolge: „Keller“, „Proben“, „Hinzufügen“, „Feed“, „Mehr“. „Hinzufügen“ MUST als hervorgehobener runder Knopf in der Mitte erscheinen. Die Einträge MUST ohne horizontales Scrollen nebeneinander stehen und jeweils mindestens 2,75 rem hoch antippbar sein. Die Leiste MUST nie mehr als fünf Einträge enthalten, auch wenn Entwürfe vorhanden sind.

#### Scenario: Fünf Einträge auf einem schmalen Handy
- **WHEN** ein angemeldeter Benutzer die Anwendung auf einem Handy mit 375 px Breite öffnet
- **THEN** zeigt die untere Leiste genau die Einträge „Keller“, „Proben“, „Hinzufügen“, „Feed“ und „Mehr“
- **AND** es gibt kein horizontales Scrollen
- **AND** jeder Eintrag ist mindestens 2,75 rem hoch antippbar

#### Scenario: Entwürfe vorhanden
- **WHEN** ein angemeldeter Benutzer auf dem Handy Entwürfe hat
- **THEN** bleibt die Leiste bei fünf Einträgen

### Requirement: Mobile Umschalter zwischen Seiten eines Tabs
Das System SHALL auf dem Handy auf jeder Seite, die sich einen Tab mit anderen Seiten teilt, oben einen Umschalter (Segmented Control in voller Breite) anzeigen, der alle Seiten dieses Tabs anbietet, die aktuelle markiert und die anderen öffnet. Auf dem Desktop MUST kein Umschalter erscheinen.

#### Scenario: Kein Umschalter auf dem Desktop
- **WHEN** ein angemeldeter Benutzer die Seite „Regale“ bei 1440 px Breite öffnet
- **THEN** wird kein Umschalter angezeigt

### Requirement: Übersicht, Weine, Regale, Kellerraum und Entwürfe teilen sich den mobilen Tab „Keller“
Das System SHALL auf dem Handy die Seiten „Übersicht“, „Keller“ (Weinliste), Wein-Detail, Wein bearbeiten, „Regale“, „Regal-Detail“, „Kellerraum“, „Entwürfe“ und „Entwurf prüfen“ dem Tab „Keller“ zuordnen. Der Tab „Keller“ MUST die Übersicht öffnen. Auf den Seiten „Übersicht“, „Keller“, „Regale“ und „Kellerraum“ MUST oben der Umschalter „Übersicht | Weine | Regale | Raum“ stehen. Der Knopf „Kellerraum“ im Kopf der Seite „Regale“ MUST auf dem Handy entfallen, da der Umschalter ihn ersetzt.

#### Scenario: Keller-Tab öffnet die Übersicht
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Tab „Keller“ antippt
- **THEN** wird die Übersicht geöffnet
- **AND** der Umschalter markiert „Übersicht“

#### Scenario: Wechsel von der Übersicht zu den Regalen
- **WHEN** ein angemeldeter Benutzer auf dem Handy die Übersicht geöffnet hat und im Umschalter „Regale“ antippt
- **THEN** wird die Seite „Regale“ geöffnet
- **AND** der Tab „Keller“ bleibt als aktueller Eintrag markiert

### Requirement: Entwürfe sind auf dem Handy über die Übersicht erreichbar
Das System SHALL auf dem Handy auf der Übersicht eine Karte „Entwürfe“ anzeigen, solange es Entwürfe gibt. Die Karte MUST die Anzahl der Entwürfe und, wenn vorhanden, die Anzahl fertiger Entwürfe nennen und die Seite „Entwürfe“ öffnen. Der Tab „Keller“ MUST ein Abzeichen mit der Anzahl fertiger Entwürfe tragen, solange es welche gibt. Auf dem Desktop MUST die Karte nicht erscheinen.

#### Scenario: Fertige Entwürfe sichtbar machen
- **WHEN** ein angemeldeter Benutzer auf dem Handy zwei fertige Entwürfe hat
- **THEN** trägt der Tab „Keller“ ein Abzeichen „2“
- **AND** die Übersicht zeigt die Karte „Entwürfe“ mit „2 fertig“

#### Scenario: Keine Entwürfe
- **WHEN** ein angemeldeter Benutzer auf dem Handy keine Entwürfe hat
- **THEN** zeigt die Übersicht keine Karte „Entwürfe“ und der Tab „Keller“ kein Abzeichen

### Requirement: Tab „Hinzufügen“ öffnet das Erfassen eines Weins
Das System SHALL auf dem Handy mit dem Tab „Hinzufügen“ die Seite „Wein hinzufügen“ öffnen und den Tab auf dieser Seite als aktuell markieren.

#### Scenario: Wein hinzufügen
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Tab „Hinzufügen“ antippt
- **THEN** wird die Seite „Wein hinzufügen“ geöffnet
- **AND** der Tab „Hinzufügen“ ist als aktueller Eintrag markiert

### Requirement: Verkostungen und Wein zum Essen teilen sich einen mobilen Tab
Das System SHALL auf dem Handy die Seiten „Verkostungen“ (inklusive Erfassen, Erfassen per Foto und Bearbeiten) und „Wein zum Essen“ dem Tab „Proben“ zuordnen. Auf den Seiten „Verkostungen“ und „Wein zum Essen“ MUST oben der Umschalter „Verkostungen | Essen“ stehen.

#### Scenario: Wechsel von Verkostungen zu Wein zum Essen
- **WHEN** ein angemeldeter Benutzer auf dem Handy die Seite „Verkostungen“ geöffnet hat und im Umschalter „Essen“ antippt
- **THEN** wird die Seite „Wein zum Essen“ geöffnet
- **AND** der Tab „Proben“ bleibt als aktueller Eintrag markiert

### Requirement: Feed und Freunde teilen sich einen mobilen Tab
Das System SHALL auf dem Handy die Seiten „Feed“, „Freunde“ und Profil eines Benutzers dem Tab „Feed“ zuordnen. Auf den Seiten „Feed“ und „Freunde“ MUST oben der Umschalter „Feed | Freunde“ stehen.

#### Scenario: Wechsel vom Feed zu den Freunden
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Tab „Feed“ geöffnet hat und im Umschalter „Freunde“ antippt
- **THEN** wird die Seite „Freunde“ geöffnet
- **AND** der Tab „Feed“ bleibt als aktueller Eintrag markiert

### Requirement: Mehr-Seite sammelt die übrigen Bereiche
Das System SHALL eine Seite „Mehr“ bereitstellen, die die Bereiche in Gruppen mit kurzer Beschreibung anbietet: „Keller“ mit „Archiv“, „App“ mit „Einstellungen“. Jeder Eintrag MUST die zugehörige Seite öffnen. Der Tab „Mehr“ SHALL auf der Mehr-Seite und auf den Seiten Archiv, Einstellungen, Länder & Regionen und Rebsorten als aktuell markiert sein.

#### Scenario: Mehr öffnen
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Tab „Mehr“ antippt
- **THEN** zeigt die Seite die Einträge „Archiv“ und „Einstellungen“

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
**Reason**: Die mobile Leiste hat nur noch fünf Einträge; der Kellerraum ist über den Tab „Keller“ und dessen Umschalter erreichbar.
**Migration**: Siehe „Übersicht, Weine, Regale, Kellerraum und Entwürfe teilen sich den mobilen Tab „Keller““.

### Requirement: Entwürfe-Eintrag bleibt nur bei vorhandenen Entwürfen sichtbar
**Reason**: Entwürfe stehen nicht mehr in der Leiste, sondern als Karte auf der Übersicht im Tab „Keller“ (mit Abzeichen für fertige Entwürfe).
**Migration**: Siehe „Entwürfe sind auf dem Handy über die Übersicht erreichbar“.

### Requirement: Navigation bleibt auf dem Handy in einer Leiste bedienbar
**Reason**: Ersetzt durch die Vorgabe von höchstens fünf Einträgen.
**Migration**: Siehe „Mobile Navigation zeigt höchstens fünf Einträge“.
