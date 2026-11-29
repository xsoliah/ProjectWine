# Proposal

## Why

Wer vor dem Essen entscheidet, welcher Wein aufgemacht wird, muss das heute im Kopf selbst abwägen. Die App kennt aber bereits Sorte, Region, Jahrgang und Trinkfenster jedes Weins im Keller. Ein Vorschlag, welches Essen zu einem Wein passt, und umgekehrt ein passender Wein aus dem eigenen Bestand zu einem Gericht, nutzt diese Daten direkt und spart die Suche.

## What Changes

- In der Einzelansicht einer Weinflasche gibt es eine Aktion „Passendes Essen vorschlagen“. Sie liefert einige Gerichte oder Gerichtsarten, zu denen der Wein gut passt, jeweils mit einer kurzen Begründung.
- Es gibt eine neue Seite „Wein zum Essen“. Der Benutzer gibt ein Essen als Freitext ein (zum Beispiel „Rinderbraten mit Rotwein-Jus“) und erhält einen oder mehrere passende Weine aus seinem Keller, jeweils mit Begründung.
- Eine neue Navigationsstelle führt zu dieser Seite.
- Die Vorschläge werden bei Bedarf von Claude erzeugt. Dafür sendet das Backend nur die Textdaten des Weins bzw. die Liste der Keller-Weine und den Essenswunsch an die Anthropic API. Es werden keine Fotos gesendet und keine Vorschläge gespeichert.
- Ist kein Anthropic-API-Schlüssel konfiguriert, zeigen beide Funktionen einen verständlichen Hinweis statt eines Fehlers.

Annahmen (bewusst gewählt, nicht rückfragepflichtig):
- Das Essen wird frei eingegeben, es gibt keinen festen Gerichtekatalog.
- Die Weinsuche auf der Essensseite berücksichtigt nur Weine mit mindestens einer Flasche im Keller (`Quantity > 0`). Ausgetrunkene Weine erscheinen nicht.
- Vorschläge sind flüchtig: Sie werden nicht im Datenmodell gespeichert und nicht im Archiv oder bei Flaschen vermerkt.
- Es gibt keine Web-Recherche. Die Vorschläge stützen sich auf das Allgemeinwissen des Modells sowie auf die Daten des Weins bzw. des Kellers.

**Out of scope:**
- Speichern oder Verwalten von Gerichten oder Lieblingskombinationen.
- Automatische Änderung von Weindaten (Trinkfenster, Notizen) durch die Vorschläge.
- Bewertung oder Vorschlag mehrerer Weine gleichzeitig zu einem Menü.
- Vorschläge für Weine, die nicht im Keller sind (auf der Essensseite).

## Capabilities

### New Capabilities
- `wine-food-pairing`: Vorschlag passender Gerichte zu einem einzelnen Wein in dessen Einzelansicht, inklusive Verfügbarkeitshinweis bei fehlendem API-Schlüssel.
- `food-wine-search`: Seite „Wein zum Essen“, auf der ein Essen eingegeben wird und passende Weine aus dem eigenen Keller vorgeschlagen werden.

### Modified Capabilities
<!-- Keine bestehende Spezifikation wird in ihren Anforderungen geändert. Die Navigation erhält einen Eintrag; die Spezifikation „app-navigation“ liegt noch im Änderungsordner show-cellar-room-in-mobile-nav und ist dort zu berücksichtigen. -->

## Impact

- **Backend (`src/WineCellar.Api`, `WineCellar.Application`, `WineCellar.Infrastructure`)**: zwei neue Endpunkte unter `/api/...` (Gerichte zu einem Wein; Weine zu einem Essen) mit Authentifizierung. Neuer Service nach dem Muster von `ClaudeWineResearchAgent`, aber mit reiner Textanfrage ohne Web-Tools.
- **Konfiguration**: nutzt den bestehenden Abschnitt `Anthropic` (`ApiKey`, `Model`). Kein neues Secret.
- **Frontend (`web/src/app`)**: neue Seite `pages/food-search`, neuer Abschnitt in der Einzelansicht `pages/wine-detail`, neuer Route-Eintrag in `app.routes.ts`, neuer Navigationspunkt in `app.html`.
- **Kosten/Limits**: jede Anfrage verursacht API-Kosten. Die Vorschläge werden nicht zwischengespeichert, nur bei expliziter Benutzeraktion ausgelöst.
- **Abhängigkeiten**: keine neuen Pakete erwartet.
- **Koordination**: Die Navigation wird auch im offenen Änderungsordner `show-cellar-room-in-mobile-nav` berührt. Die Reihenfolge der Zusammenführung ist vor der Umsetzung zu klären.
