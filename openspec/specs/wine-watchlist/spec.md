# wine-watchlist Specification

## Purpose

Eine persönliche Merkliste für Weine, die man sich ansehen, später kaufen oder probieren möchte, ohne sie einzulagern oder zu verkosten.

## Requirements

### Requirement: Merkliste ansehen
Das System SHALL jedem angemeldeten Benutzer eine Seite „Merkliste“ mit seinen gemerkten Weinen bieten, neueste zuerst, je mit Etikett (falls vorhanden), Name, Weingut, Jahrgang, Typ, Datum des Merkens und optionaler Notiz. Die Seite MUST auf dem Handy über „Mehr“ und auf dem Desktop über einen Eintrag „Merkliste“ in der Seitenleiste erreichbar sein. Ohne Einträge MUST ein Hinweis erklären, wie man Weine merkt.

#### Scenario: Gemerkte Weine anzeigen
- **GIVEN** ein Benutzer hat zwei Weine gemerkt
- **WHEN** er die Merkliste öffnet
- **THEN** sieht er beide Weine, den zuletzt gemerkten zuerst

#### Scenario: Leere Merkliste
- **WHEN** ein Benutzer ohne gemerkte Weine die Merkliste öffnet
- **THEN** zeigt die Seite einen Hinweis und einen Link zum Hinzufügen-Ablauf

### Requirement: Merkliste ist privat
Ein Benutzer SHALL nur seine eigene Merkliste sehen und ändern können. Einträge MUST weder im Feed noch im Profil für Freunde erscheinen.

#### Scenario: Fremde Merkliste
- **GIVEN** Benutzerin „anna“ hat einen Wein gemerkt
- **WHEN** Benutzer „ben“ seine Merkliste abruft oder versucht, Annas Eintrag zu entfernen
- **THEN** sieht er Annas Eintrag nicht und erhält „nicht gefunden“

### Requirement: Eintrag pflegen
Das System SHALL erlauben, zu einem Eintrag eine Notiz zu speichern und den Eintrag zu entfernen. Ein Katalogwein MUST höchstens einmal auf der Merkliste eines Benutzers stehen.

#### Scenario: Eintrag entfernen
- **WHEN** der Benutzer einen Eintrag entfernt
- **THEN** verschwindet er von der Merkliste
- **AND** der Katalogwein selbst bleibt erhalten

### Requirement: Aus der Merkliste einlagern oder verkosten
Das System SHALL zu jedem Eintrag „Einlagern“ und „Verkosten“ anbieten, die denselben Weg nehmen wie die entsprechenden Zwecke im Hinzufügen-Ablauf. Der Eintrag MUST danach erhalten bleiben, bis der Benutzer ihn entfernt.

#### Scenario: Gemerkten Wein einlagern
- **WHEN** der Benutzer bei einem Eintrag „Einlagern“ wählt und 2 Flaschen bestätigt
- **THEN** liegen 2 Flaschen dieses Weins im Keller
- **AND** der Eintrag steht weiter auf der Merkliste
