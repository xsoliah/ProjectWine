# Proposal

## Why

Der Hals der Schaumweinflasche wirkt in 3D konisch: Die Schulter läuft in wenigen geraden Stücken auf den Hals zu und endet in einem Kegel zum Korken. Echte Schaumweinflaschen haben eine weich geschwungene Schulter, die in einem runden Bogen in den Hals übergeht und sich zur Mündung leicht verdickt. Außerdem lässt sich der Flaschentyp bisher nur im Bearbeiten-Formular ändern; wer eine Flasche in 3D betrachtet und merkt, dass der Typ nicht passt, muss erst das Formular öffnen.

## What Changes

- **Runder Hals bei Schaumwein**: Das Wandprofil der Champagnerflasche wird weich gerundet (sanfte Kurve von der Schulter in den Hals, gerundeter Übergang zum Mündungswulst) statt aus geraden Kegelstücken. Folie, Drahtkorb und Korken sitzen weiter passend am Hals.
- **Flaschentyp manuell ersetzen**: In der 3D-Einzelansicht lässt sich der Flaschentyp direkt umschalten (Auswahl „Automatisch“, Bordeaux, Burgunder, Champagner, Schlegel und die neuen Typen). Die Wahl wird am Wein gespeichert, die Flasche wird sofort neu gezeichnet. Das Formularfeld bleibt bestehen.
- **Weitere Flaschentypen** (prozedural, im selben Stil): Port (kurz, mit Bauch am Hals) und Bocksbeutel (flach-bauchig). So gibt es zum Ersetzen eine sinnvolle Auswahl.
- **3D-Modelle aus dem Netz**: Die Recherche hat kein eindeutig frei nutzbares (CC0) glTF-Flaschenmodell gefunden; die gefundenen Angebote sind kostenpflichtig, lizenzunklar oder ohne glTF. Daher werden alle Typen weiter prozedural gebaut; fremde Modelle sind nicht Teil dieser Änderung.

## Capabilities

### New Capabilities
- `bottle-type-picker`: Umschalten des Flaschentyps direkt in der 3D-Ansicht sowie die zusätzlichen Typen Port und Bocksbeutel.

### Modified Capabilities
<!-- `sparkling-bottle-model` liegt im noch nicht archivierten Change `add-sparkling-bottle-model`; daher hier als eigenes Delta mit ADDED-Anforderung, beim Archivieren nach dessen Archivierung prüfen. -->
- `sparkling-bottle-model`: Der Hals der Schaumweinflasche ist weich gerundet statt konisch.

## Impact

- **Web**: `core/bottle.ts` (Wandprofile, neue Typen, Glättung), `shared/sparkling-bottle.ts` (Halsmaße), `shared/bottle-3d.ts` und `shared/rack-3d.ts` (Rundung, neue Typen), `core/labels.ts`, `core/models.ts`, `pages/wine-detail` (Auswahl und Speichern).
- **Backend**: Enum `BottleForm` um `Port` und `Bocksbeutel` erweitern, Standardprofile in `BottleShape`; Migration beim Umsetzen prüfen (nur nötig, wenn das Enum nicht als Text gespeichert wird).
- **Tests**: Unit-Tests für Rundung (keine Knicke, keine Überschwinger), neue Formen und Wahl am Wein; Sichtprüfung im Browser.
- **Abhängigkeit**: baut auf `add-bottle-forms` und `add-sparkling-bottle-model` auf (beide noch nicht archiviert).
- **Nicht Teil**: Import fremder 3D-Modelle (glTF), automatische Typerkennung aus dem Foto, Änderungen an Regalmaßen.
