# app-navigation Specification

## Purpose

Regelt die Hauptnavigation der Anwendung: welche Bereiche angeboten werden und welche Einträge auf dem Desktop und auf dem Handy sichtbar sind, damit alle Bereiche unabhängig vom Gerät erreichbar bleiben.

## Requirements

### Requirement: Kellerraum ist in der mobilen Navigation immer sichtbar
Das System SHALL den Eintrag „Kellerraum“ in der mobilen Navigationsleiste immer anzeigen, unabhängig davon, ob die Kellerraum-Seite gerade aktiv ist. Der Eintrag MUST direkt nach „Regale“ stehen, wie in der Desktop-Navigation.

#### Scenario: Eintrag auf dem Handy ohne aktive Kellerraum-Seite
- **WHEN** ein angemeldeter Benutzer die Anwendung auf einem Handy (Breite unter 960 px) öffnet und eine andere Seite als „Kellerraum“ aktiv ist
- **THEN** zeigt die mobile Navigationsleiste den Eintrag „Kellerraum“ zwischen „Regale“ und „Entwürfe“ bzw. „Archiv“ an

#### Scenario: Eintrag auf dem Handy auf der Kellerraum-Seite
- **WHEN** ein angemeldeter Benutzer auf dem Handy die Seite „Kellerraum“ aufruft
- **THEN** ist der Eintrag „Kellerraum“ sichtbar und als aktuelle Seite markiert

#### Scenario: Navigation zur Kellerraum-Seite auf dem Handy
- **WHEN** ein angemeldeter Benutzer auf dem Handy den Eintrag „Kellerraum“ antippt
- **THEN** wird die Seite „Kellerraum“ geöffnet

### Requirement: Entwürfe-Eintrag bleibt nur bei vorhandenen Entwürfen sichtbar
Das System SHALL den Eintrag „Entwürfe“ auf dem Handy nur anzeigen, wenn Entwürfe vorhanden sind oder die Seite „Entwürfe“ aktiv ist. Die Einblendung des Eintrags „Kellerraum“ MUST diese Regel nicht ändern.

#### Scenario: Keine Entwürfe auf dem Handy
- **WHEN** ein angemeldeter Benutzer auf dem Handy keine Entwürfe hat und die Seite „Entwürfe“ nicht aktiv ist
- **THEN** ist der Eintrag „Entwürfe“ ausgeblendet
- **AND** der Eintrag „Kellerraum“ ist trotzdem sichtbar

### Requirement: Navigation bleibt auf dem Handy in einer Leiste bedienbar
Das System MUST alle sichtbaren Einträge der mobilen Navigationsleiste ohne horizontales Scrollen nebeneinander darstellen. Jeder Eintrag MUST eine Tipp-Fläche von mindestens 2,75 rem Höhe haben.

#### Scenario: Sieben Einträge auf einem schmalen Handy
- **WHEN** ein angemeldeter Benutzer auf einem Handy mit 375 px Breite alle Einträge sichtbar hat
- **THEN** sind alle Einträge ohne horizontales Scrollen in der unteren Leiste dargestellt
- **AND** jeder Eintrag ist mindestens 2,75 rem hoch antippbar
