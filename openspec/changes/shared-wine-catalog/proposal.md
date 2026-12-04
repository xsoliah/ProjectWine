# Proposal

## Why

Heute legt jeder Benutzer für jeden Wein einen eigenen Datensatz an. Haben zwei Benutzer denselben Wein im Keller, gibt es ihn doppelt, jeweils mit eigenen Stammdaten, eigenem Etikett-Foto und eigener Trinkkurve. Verkostungen sind reiner Freitext ohne Verweis auf einen Wein. Ein gemeinsamer Weinkatalog, in dem es jeden Wein pro Jahrgang nur einmal gibt, macht die Daten einheitlich. Jeder Benutzer profitiert von dem, was andere schon erfasst haben, und muss nicht mehr selbst ein Etikett zuschneiden.

## What Changes

- **BREAKING** Neuer gemeinsamer **Katalogwein**, eindeutig durch Weingut, Bezeichnung, Jahrgang und Flaschengröße. Er trägt alle Stammdaten: Art, Herkunft, Rebsorten, Barcode, Flaschenform, Trinkfenster, Trinkkurve, Vorder- und Rückenetikett sowie Flaschenmaß und Flaschenbild.
- **BREAKING** Der bisherige Wein wird zum **Kellereintrag** des Benutzers. Er verweist auf einen Katalogwein und enthält nur noch Persönliches: Anzahl, Kaufpreis, Notizen, Regalplätze und Archiv. Stammdaten lassen sich pro Benutzer nicht mehr überschreiben.
- Alle angemeldeten Benutzer sehen alle Katalogweine, und jeder darf ihre Stammdaten ändern.
- „Wein hinzufügen“ sucht zuerst im Katalog per Text, Barcode oder Foto. Bei einem Treffer wird nur ein Kellereintrag angelegt, ohne Recherche. Nur bei unbekanntem Wein entsteht ein neuer Katalogwein.
- Verkostungen können auf einen Katalogwein verweisen, ausgewählt aus der Suchliste oder per Fotosuche. Freitext bleibt als Rückfall erhalten.
- **Bestes Etikett:** Jeder Benutzer darf sein Etikett fotografieren. Ein Modell bewertet, wie gut sich das Bild als Etikett eignet (Schärfe, Auflösung, Zuschnitt, Blendung). Am Katalogwein wird nur das bestbewertete Etikett gespeichert.
- **BREAKING** Länder, Regionen und Rebsorten werden gemeinsame Listen aller Benutzer, von allen pflegbar. Sonst könnte ein Katalogwein nicht auf die privaten Einträge eines einzelnen Benutzers verweisen.
- **Migration:** Vorhandene gleiche Weine aller Benutzer werden zu einem Katalogwein zusammengeführt. Verkostungen werden verknüpft, wo der Treffer eindeutig ist.

## Capabilities

### New Capabilities
- `wine-catalog`: gemeinsamer Katalogwein als einzige Quelle der Stammdaten, Kellereinträge mit Verweis darauf, Sichtbarkeit, Bearbeitung durch alle, Suche und Zusammenführung bestehender Daten.
- `label-quality-selection`: Bewertung eingereichter Etikettenfotos und Auswahl des besten Etiketts für einen Katalogwein.

### Modified Capabilities
- `wine-label-image`: Etikettenbilder von Katalogweinen sind für alle angemeldeten Benutzer sichtbar; Originalfotos und Entwurfsfotos bleiben privat.
- `wine-back-label-image`: Rückseitenbild gehört zum Katalogwein, bleibt beim Löschen eines Kellereintrags erhalten und ist für alle sichtbar.
- `bottle-recognition`: Flaschenmaß und Flaschenbild gehören zum Katalogwein und sind für alle sichtbar.
- `combined-wine-capture`: Die Prüfung „Wein bereits vorhanden“ sucht im ganzen Katalog statt nur im eigenen Keller.
- `tasting-book`: Verkostungen können auf einen Katalogwein verweisen; die Suche schlägt Katalogweine vor.
- `wine-origins`: Länder und Regionen sind gemeinsam statt privat; private Listen werden zusammengeführt.
- `grape-varieties`: Rebsorten sind gemeinsam statt privat; private Listen werden zusammengeführt.
- `drinking-curve`: Trinkzeitpunkt und Streuung werden am Katalogwein gepflegt und gelten für alle Besitzer.

## Impact

- **Domain/Datenbank:** neue Entität für den Katalogwein. `Wine` wird auf den Kellereintrag reduziert. `RackSlot`, `ConsumptionRecord`, `FeedEntry` und `Tasting` bekommen Verweise. Dazu kommt eine EF-Migration mit Zusammenführung.
- **Services:** `WineService`, `CaptureService`, `LabelImageService`, `BackImageService`, `BottleShapeService`, `DrinkingCurveService`, `FriendCellarService`, die Verkostungssuche (`FuzzyWineMatcher`), die Statistik und die Pairing-Funktion; `OriginService`, `OriginResolver` und `GrapeService` verlieren den Besitzerfilter.
- **API:** Wein-DTOs trennen Katalog- und Kellerfelder. Neue Endpunkte für die Katalogsuche und das Bearbeiten von Katalogweinen. Die Bild-Endpunkte bekommen neue Zugriffsregeln.
- **Web (Angular):** Erfassungsmaske, Weinformular, Detailansicht, Verkostungserfassung.
- **KI:** zusätzlicher Bewertungsaufruf je eingereichtem Etikettenfoto, über den vorhandenen Claude-Zugang.
