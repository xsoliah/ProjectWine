## MODIFIED Requirements

### Requirement: Weinregal anlegen
Das System SHALL einem angemeldeten Benutzer erlauben, ein Weinregal mit Name, Höhe (Anzahl Reihen), Breite (Anzahl Spalten) und Regaltyp (siehe `rack-types`) anzulegen. Bei den Gestell-Typen MUST die Kapazität Höhe × Breite Fächer betragen; beim Weinfass ergibt sie sich aus der Fassgröße (siehe `rack-types`). Jedes Fach bzw. jeder Platz fasst genau eine Flasche.

#### Scenario: Regal mit 5 Reihen und 6 Spalten
- **WHEN** der Benutzer ein Regal „Keller links“ mit Höhe 5 und Breite 6 anlegt
- **THEN** existiert das Regal „Keller links“ mit einer Kapazität von 30 Fächern
- **AND** alle 30 Fächer sind frei

#### Scenario: Ungültige Maße
- **WHEN** der Benutzer ein Regal mit Höhe 0, Breite 0, einer negativen Zahl oder einem Wert größer als 50 anlegt
- **THEN** lehnt das System die Aktion mit einer verständlichen Fehlermeldung ab
- **AND** es wird kein Regal angelegt

#### Scenario: Name fehlt
- **WHEN** der Benutzer ein Regal ohne Namen oder nur mit Leerzeichen als Namen anlegt
- **THEN** lehnt das System die Aktion ab

### Requirement: Regalübersicht
Das System SHALL für jedes Regal des Benutzers Name, Regaltyp, Höhe, Breite, Kapazität, Anzahl belegter und Anzahl freier Fächer liefern, sortiert nach Name.

#### Scenario: Belegung in der Übersicht
- **GIVEN** ein geschlossenes Regal mit Höhe 5 und Breite 6, in dem 4 Flaschen liegen
- **WHEN** der Benutzer seine Regale auflistet
- **THEN** zeigt das Regal Typ „Geschlossen“, Kapazität 30, 4 belegte und 26 freie Fächer
