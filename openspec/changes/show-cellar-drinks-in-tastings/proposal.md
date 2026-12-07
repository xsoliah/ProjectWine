## Why

Wenn ich eine Flasche aus meinem Keller trinke und bewerte, landet sie nur im Archiv. Im Verkostungsbuch – meiner Sammlung aller Weine, die ich probiert habe – fehlt sie, und damit auch in der Verkostungsstatistik. Umgekehrt sollen Verkostungen auf Messen oder auswärts weiterhin **nicht** in die Keller-/Archivstatistik einfließen, weil dort keine Flasche aus meinem Bestand beteiligt ist. Die Beziehung ist also bewusst einseitig.

## What Changes

- Getrunkene Flaschen aus dem Keller (Archiveinträge der Art „Getrunken“) erscheinen automatisch im Verkostungsbuch – in Liste, Filter und Statistik; die Statistik weist in einer Aufteilung „Nach Herkunft“ aus, welche Einträge aus dem Keller stammen.
- Diese Einträge werden beim Lesen aus dem Archiv abgeleitet, nicht kopiert: Bewertung und Notiz bleiben eine einzige Quelle (das Archiv). Änderungen und Löschungen im Archiv wirken sofort im Verkostungsbuch.
- Im Verkostungsbuch sind sie als „Aus dem Keller“ gekennzeichnet; Bearbeiten bzw. Löschen führt zum Archiveintrag.
- Verkauft/verschenkt erscheint nicht im Verkostungsbuch.
- Verkostungen aus dem Verkostungsbuch fließen weiterhin **nicht** in Archiv oder Kellerstatistik ein (unverändert, jetzt explizit spezifiziert).
- Die Purpose-Beschreibung von `tasting-book` („ohne dass eine Flasche im Keller oder Archiv beteiligt ist“) wird angepasst.

## Capabilities

### New Capabilities
<!-- keine -->

### Modified Capabilities
- `tasting-book`: Liste und Statistik umfassen zusätzlich getrunkene Kellerflaschen; Einseitigkeit gegenüber der Archivstatistik wird festgeschrieben.

## Impact

- Backend: `TastingService.ListAsync` (bzw. eigener Endpoint) liefert zusätzlich abgeleitete Einträge aus `ConsumptionRecords` (Kind = Drunk) inkl. Weindaten (Weingut, Name, Jahrgang, Rebsorten, Alkohol, Weinart); `TastingDto` erhält eine Herkunftskennzeichnung und den Verweis auf den Archiveintrag.
- Frontend: `web/src/app/pages/tastings/*` – Kennzeichnung, Bearbeiten/Löschen leitet ins Archiv, Filter „Herkunft“; `tastings.stats.ts` zählt die neuen Einträge mit und erhält die Aufteilung „Nach Herkunft“.
- Keine Datenmigration, keine Änderung an Archiv- oder Kellerstatistik.
- Hinweis: Die offene Änderung `shared-wine-catalog` ändert ebenfalls `tasting-book` (bereits gemergt, noch nicht archiviert) – vor dem Archivieren dieser Änderung zuerst jene archivieren.
