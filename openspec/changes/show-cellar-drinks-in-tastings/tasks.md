## 1. Backend

- [x] 1.1 `TastingDto` um `Source` (Tasting/Cellar) und `ArchiveEntryId?` erweitern
- [x] 1.2 `TastingService.ListAsync`: eigene `ConsumptionRecords` mit Kind = Drunk inkl. Wein/Katalog laden, zu Cellar-Einträgen mappen, mit Verkostungen gemeinsam absteigend sortieren
- [x] 1.3 Sicherstellen, dass GET/PUT/DELETE für Archiv-Ids weiterhin 404 liefern und Verkostungen nie in Archiv-/Kellerstatistik gelangen
- [x] 1.4 Tests: getrunken erscheint, verkauft/verschenkt nicht, Bewertungsänderung/Löschung im Archiv wirkt, mehrere Flaschen = ein Eintrag, fremde Records unsichtbar

## 2. Frontend

- [x] 2.1 Modell `Tasting` in `core/models` um `source`/`archiveEntryId` ergänzen
- [x] 2.2 Liste: Kennzeichnung „Aus dem Keller“, Datum ohne Uhrzeit; Bearbeiten/Löschen führt zum Archiveintrag
- [x] 2.3 Filter „Herkunft“ in `tastings.views.ts`; in `tastings.stats.ts` neue Aufteilung „Nach Herkunft“ (Verkostung / Aus dem Keller) mit Verzweigung in die Liste, Anzeige in `tastings-stats.ts`
- [x] 2.4 Unit-Tests für Filter und Statistik mit gemischten Einträgen

## 3. Prüfung

- [x] 3.1 Im Browser: Flasche austrinken → erscheint im Verkostungsbuch und in der Statistik; Messeverkostung → Archiv/Kellerstatistik unverändert
- [x] 3.2 `openspec validate show-cellar-drinks-in-tastings`
