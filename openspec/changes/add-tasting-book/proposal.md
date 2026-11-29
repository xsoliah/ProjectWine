## Why

Auf Verkostungen führt der Benutzer ein Verkostungsbuch auf Papier: Weingut, Weinbezeichnung, Rebsorte(n), Jahrgang, Alkohol in % und eine Bewertung. Diese Weine gehören nicht in den Keller und nicht ins Archiv (es gibt keine Flasche, die den Bestand verlässt), sollen aber in der App festgehalten und ausgewertet werden können – so wie das Archiv getrunkene Weine auswertet. Unterwegs ist Tippen mühsam und fehleranfällig; deshalb braucht es eine tippfehlertolerante Suche und die Erfassung per Foto.

## What Changes

- **Neues Verkostungsbuch** (Menüpunkt „Verkostungen“): Liste der verkosteten Weine, neueste zuerst, mit Suche, Bearbeiten und Löschen.
- **Eintrag erfassen** mit: Weingut, Weinbezeichnung, Rebsorte(n), Jahrgang, Alkohol in % und Bewertung (gleiche Skala wie überall: ½–5 Sterne, „Top“, „Hammer“). Optional: Weinart und kurze Notiz. Jeder Eintrag erhält einen **Zeitstempel** (Datum und Uhrzeit der Verkostung, standardmäßig „jetzt“, nachträglich änderbar).
- **Smarte Suche** bei Weingut und Weinbezeichnung: Vorschläge aus den eigenen Weinen (Keller, Archiv) und früheren Verkostungen, tolerant gegenüber Tippfehlern, Groß-/Kleinschreibung, Umlauten und Wortreihenfolge. Ein Vorschlag füllt Weingut, Bezeichnung, Jahrgang, Rebsorten und Alkohol vor.
- **Per Foto erfassen**: Foto des Etiketts aufnehmen; die bestehende Foto-Erkennung liest das Etikett und liefert die Angaben (neu: auch den Alkoholgehalt). Das Ergebnis öffnet die Verkostungsmaske vorbefüllt – es entsteht kein Wein im Keller.
- **Statistik der Verkostungen** wie im Archiv: Kennzahlen (Anzahl, Ø Bewertung, Ø Alkohol) und Aufteilungen nach Jahr, Weinart, Rebsorte und Bewertung; Tipp auf eine Zeile filtert die Liste.

Nicht Teil: Teilen von Verkostungen mit Freunden (kommt als Aktivität „verkostet“ im Newsfeed des Changes `add-friends-social-feed`, der auf diesen Change aufbaut), Verkostungs-Events als Gruppierung, Aroma-/Sensorik-Raster, Export, Übernahme einer Verkostung in den Keller.

## Capabilities

### New Capabilities
- `tasting-book`: Verkostungsbuch – Erfassen, Suchen (tippfehlertolerant), Bearbeiten, Auflisten und Auswerten verkosteter Weine mit Zeitstempel, unabhängig von Keller und Archiv.

### Modified Capabilities
- `grape-varieties`: Die Rebsortenauswahl (Wein-Formular und Verkostung) schlägt tippfehlertolerant eigene und häufige Rebsorten vor.
- `photo-capture`: Ein Entwurf kann statt für den Keller für eine Verkostung bestimmt sein; die Recherche liefert zusätzlich den Alkoholgehalt.

## Impact

- Backend: neue Entität `Tasting` (+ Rebsorten-Zuordnung) mit Migration, `TastingService`, Endpunkte `/api/tastings` (CRUD, Vorschläge, Statistik-Rohdaten über die Liste), Erweiterung von `CaptureDraft` (Ziel Keller/Verkostung), `WineResearchResult` und Research-Prompt/-Reader um Alkoholgehalt (`src/WineCellar.Domain`, `.Application`, `.Infrastructure`, `.Api`).
- Frontend: neue Seiten `tastings` (Liste + Statistik) und Erfassungsmaske, Menüpunkt, Foto-Einstieg (`pages/wine-new/photo-capture.ts`, `pages/drafts`, `pages/draft-review`), Wiederverwendung von `star-rating`, `grape-picker`, `list-filter`, `view-switch`, `core/stats.ts`.
- Tests: Reqnroll-Features (`tests/WineCellar.Specs`), Vitest-Specs für die Statistik-Logik.
- Eine Verkostung hat eine stabile ID, einen Zeitstempel sowie Weingut, Bezeichnung, Jahrgang, Weinart und Bewertung, sodass der Social-Feed sie später als Aktivität übernehmen kann; berührt keine Keller-/Archivdaten; teilt sich das Tageskontingent der Foto-Erfassung.
