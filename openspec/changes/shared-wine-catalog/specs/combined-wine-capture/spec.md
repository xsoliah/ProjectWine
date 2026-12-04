## MODIFIED Requirements

### Requirement: Wein bereits im Keller vor der Recherche
Ist der Barcode bekannt (erkannt, gescannt oder eingegeben) oder wird das Etikett auf dem Foto einem Katalogwein zugeordnet, SHALL die Maske vor dem Start der Recherche diesen Katalogwein anbieten. Liegt er bereits im eigenen Keller, werden Flaschen hinzugefügt, sonst wird ein Kellereintrag angelegt. Beides MUST ohne Recherche-Kontingent geschehen. Der Benutzer MUST die Recherche trotzdem starten können.

#### Scenario: Bekannter Wein per Foto
- **GIVEN** ich besitze einen Wein mit dem Barcode 4001234567896
- **WHEN** die App diesen Code auf dem Rückenetikett erkennt
- **THEN** bietet die Maske „Wein bereits im Keller – Flaschen hinzufügen“ an
- **AND** nach „Flaschen hinzufügen“ ist die Anzahl um die gewählte Menge erhöht, ohne Entwurf und ohne verbrauchte Recherche

#### Scenario: Wein aus dem Katalog
- **GIVEN** nur „anna“ besitzt den Wein mit dem Barcode 4001234567896
- **WHEN** „ben“ diesen Code erfasst
- **THEN** bietet die Maske „Wein im Katalog gefunden – in den Keller übernehmen“ an
- **AND** nach der Übernahme hat ben einen Kellereintrag mit Annas Stammdaten und Etikett, ohne verbrauchte Recherche

#### Scenario: Trotzdem erfassen
- **GIVEN** die Maske bietet einen vorhandenen Wein an
- **WHEN** ich „Trotzdem neu erfassen“ wähle
- **THEN** startet die Erfassung mit Fotos und Barcode wie bei einem unbekannten Wein
- **AND** ergibt die Recherche denselben Wein, wird kein zweiter Katalogwein angelegt
