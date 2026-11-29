# Spec Delta

## ADDED Requirements

### Requirement: Tippfehlertolerante Rebsortenauswahl
Beim Eingeben einer Rebsorte (Wein-Formular und Verkostung) SHALL die Auswahl passende Rebsorten vorschlagen und dabei Tippfehler, Groß-/Kleinschreibung, fehlende Akzente, Teilwörter und abweichende Wortreihenfolge tolerieren. Eigene Rebsorten MUST vor häufigen Rebsorten stehen, die der Benutzer noch nicht hat; eine solche wird als „neu anlegen“ gekennzeichnet und erst durch die Wahl angelegt. Bereits hinzugefügte Rebsorten werden nicht vorgeschlagen.

#### Scenario: Tippfehler bei einer eigenen Rebsorte
- **GIVEN** ich habe die Rebsorte „Grüner Veltliner“
- **WHEN** ich „gruner vetliner“ eintippe
- **THEN** wird „Grüner Veltliner“ vorgeschlagen, und ein Klick fügt sie hinzu

#### Scenario: Häufige Rebsorte, die ich noch nicht habe
- **GIVEN** ich habe keine Rebsorte „Merlot“
- **WHEN** ich „merlt“ eintippe
- **THEN** wird „Merlot“ als „neu anlegen“ vorgeschlagen
- **AND** sie wird erst durch Auswahl angelegt

#### Scenario: Kein Vorschlag
- **WHEN** zur Eingabe nichts Ähnliches bekannt ist
- **THEN** kann ich meine Eingabe über „als Rebsorte anlegen“ unverändert anlegen
