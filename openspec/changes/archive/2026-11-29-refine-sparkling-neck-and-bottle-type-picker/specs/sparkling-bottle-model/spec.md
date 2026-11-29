# Spec Delta

## Purpose

Aussehen der Schaumweinflasche in den 3D-Ansichten; hier ergänzt um den runden Hals.

## ADDED Requirements

### Requirement: Runder Hals der Schaumweinflasche
Die Schaumweinflasche SHALL in allen 3D-Ansichten einen weich gerundeten Hals haben: Die Schulter MUST in einer sanften Kurve in den Hals übergehen, ohne sichtbare Knicke oder einen geraden Kegel, und der Hals MUST sich zum Mündungswulst hin gerundet verdicken. Folie, Drahtkorb und Korken MUST am gerundeten Hals anliegen.

#### Scenario: Hals ohne Kegelform
- **GIVEN** „Crémant“ ist ein Schaumwein mit der Form Champagner
- **WHEN** ich die Einzelansicht seitlich betrachte
- **THEN** läuft die Silhouette von der Schulter in einem runden Bogen in den Hals
- **AND** der Hals wirkt nicht wie ein gerader Kegel

#### Scenario: Gerundet im Regal
- **GIVEN** im 3D-Regal liegt eine Schaumweinflasche
- **WHEN** ich die Reihe herausziehe und die Flasche ansehe
- **THEN** hat sie denselben runden Hals wie in der Einzelansicht

#### Scenario: Gemessene Flasche bleibt maßgeblich
- **GIVEN** ein Schaumwein hat ein erkanntes Flaschenmaß
- **WHEN** ich ihn in 3D betrachte
- **THEN** folgt die Flasche dem gemessenen Profil, nur ohne sichtbare Knicke zwischen den Messpunkten
