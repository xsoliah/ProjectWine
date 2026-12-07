## Context

Getrunkene Flaschen leben als `ConsumptionRecord` (Kind = Drunk, mit Rating/TastingNote) im Archiv; das Verkostungsbuch (`Tasting`) ist davon getrennt. Die Verkostungsstatistik wird im Frontend (`tastings.stats.ts`) aus der Liste berechnet, die `TastingService.ListAsync` liefert.

## Goals / Non-Goals

**Goals:** Getrunkene Kellerflaschen erscheinen in Liste/Statistik des Verkostungsbuchs; eine Quelle der Wahrheit für Bewertung und Notiz.
**Non-Goals:** Verkostungen ins Archiv übernehmen; Archiv- oder Kellerstatistik ändern; Aktivitätsfeed ändern (Trinken erzeugt dort bereits ggf. eigene Ereignisse).

## Decisions

1. **Beim Lesen ableiten statt kopieren.** `ListAsync` vereinigt eigene `Tastings` mit `ConsumptionRecords` (Kind = Drunk) inkl. `Wine`/`Catalog`. Alternative „beim Austragen eine `Tasting` anlegen“ verworfen: doppelte Daten, Bewertung im Archiv und Verkostungsbuch liefe auseinander, Altbestand bräuchte Migration.
2. **DTO-Erweiterung.** `TastingDto` erhält `Source` (`Tasting` | `Cellar`) und `ArchiveEntryId?`. Für Cellar-Einträge: `Id` = Archiv-Id, `TastedAt` = `Date` (lokale Mitternacht, ohne Uhrzeit angezeigt), Felder vom Wein/Katalog, `Rating`/`Note` vom Record. Sortierung gemeinsam nach Zeitpunkt.
3. **Nur lesend.** `GET/PUT/DELETE /tastings/{id}` bleiben auf echte Verkostungen beschränkt (Cellar-Ids → 404). Das Frontend leitet „Bearbeiten/Löschen“ bei Cellar-Einträgen ins Archiv.
4. **Filter „Herkunft“** in `tastings.views.ts` als weiteres Feld; die Statistik rechnet weiter über die Liste und erhält zusätzlich die Aufteilung „Nach Herkunft“, damit sichtbar bleibt, welche Einträge aus dem Keller stammen.
5. **Vorschläge (`SuggestAsync`)** bleiben unverändert (Archiv ist dort bereits Quelle).

## Risks / Trade-offs

- Ohne Uhrzeit liegen Cellar-Einträge am selben Tag ggf. vor/nach Verkostungen ungenau → akzeptiert.
- Altbestand an getrunkenen Flaschen erscheint sofort rückwirkend im Verkostungsbuch → gewünscht, im Hinweis zur Änderung erwähnen.
- Doppelzählung, falls jemand bisher getrunkene Kellerweine zusätzlich manuell als Verkostung erfasst hat → nicht automatisch bereinigt; der Herkunftsfilter macht es sichtbar.
