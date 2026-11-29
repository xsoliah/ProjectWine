# Design

## Context

Siehe `proposal.md`. Bestand: `Wine` (Keller) und `ConsumptionRecord` (Archiv, Bewertung 0,5–5/6/7 über `ConsumptionRecord.EnsureValidRating`) sind an Flaschen gebunden. Die Foto-Erfassung (`CaptureDraft`, `CaptureService`, `CaptureWorker`, `IWineResearchAgent`) liefert asynchron ein `WineResearchResult` und wird über `AcceptAsync` zu einem Wein. Archiv-Statistik wird im Frontend aus der geladenen Liste berechnet (`pages/archive/archive.stats.ts`, `core/stats.ts`), Listenfilter über `list-filter`/`filter-expr`. Rebsorten sind Stammdaten pro Benutzer (`GrapeVariety`, `grape-picker`).

## Goals / Non-Goals

**Goals:**
- Verkostung als eigene, leichte Entität ohne Bestandsbezug.
- Wiederverwendung von Bewertungsskala, Rebsorten-Stammdaten, Foto-Pipeline, Listen- und Statistik-Bausteinen.
- Suche, die ohne externen Dienst und ohne KI-Kontingent funktioniert.

**Non-Goals:**
- Kein Zusammenführen mit Keller/Archiv (keine Übernahme in den Keller), kein Teilen in diesem Change (Feed folgt in `add-friends-social-feed`), keine Events/Gruppierung, kein Export.
- Kein Volltext-Index in der Datenbank; kein externer Weindaten-Dienst.

## Decisions

**1. Eigene Entität `Tasting` statt `ConsumptionRecord` oder `Wine` mit Flag.**
`Tasting`: `Id`, `OwnerId`, `Producer?`, `Name?`, `Vintage?`, `AlcoholPercent? (decimal 0–25, 1 Nachkommastelle)`, `Type? (WineType)`, `Rating? (double)`, `Note?`, `TastedAt (DateTime UTC)`, `CreatedAt`, Rebsorten über `TastingGrape (TastingId, GrapeVarietyId, Position)`. Alternative „Wine mit Menge 0“ verworfen: würde Keller-Listen, Statistik, Regale und Freundesfeed verschmutzen. Alternative `ConsumptionRecord` verworfen: erzwingt `WineId`. Die Bewertungsprüfung wird in einen gemeinsamen statischen Helfer (`Rating`) gezogen, den beide Entitäten nutzen, damit die Skala nur einmal definiert ist. Neue Migration `AddTastings`.

**2. Zeitstempel als UTC-Instant, Eingabe lokal.**
`TastedAt` wird als UTC gespeichert (wie `CreatedAt`); das Frontend zeigt und erfasst lokale Zeit (`datetime-local`), Standard „jetzt“. Zukunft wird serverseitig mit `TimeProvider` (kleine Toleranz von 5 Minuten für Uhrabweichung) abgelehnt. Das Jahr der Statistik ergibt sich aus der lokalen Zeit des Browsers.

**3. Smarte Suche serverseitig, in-memory, ohne KI.**
`GET /api/tastings/suggestions?q=…` lädt kompakt die eigenen Kandidaten (verschiedene Kombinationen aus Weingut/Name/Jahrgang/Rebsorten/Alkohol/Typ aus `Wines`, Archiv-Einträge über deren `Wine` und `Tastings`; je Eigentümer wenige Tausend Zeilen) und bewertet sie:
- Normalisierung: klein, Diakritika entfernt (ü→u, ß→ss), Satzzeichen weg, Füllwörter („weingut“, „château“, „domaine“, „cantina“ …) niedriger gewichtet.
- Tokenweise Zuordnung der Eingabe zu den Tokens von „Weingut + Name“: exakter Treffer, Präfix, sonst Levenshtein-Distanz (erlaubt ≤1 bei Länge 4–6, ≤2 ab 7); Reihenfolge egal.
- Score = Mittel der Token-Scores, Mindestscore filtert; Rückgabe max. 8, absteigend, Duplikate (gleich normalisiertes Weingut+Name+Jahrgang) zusammengeführt, bevorzugt wird die jüngste Quelle (Verkostung vor Keller vor Archiv).
Die Logik liegt als reine Klasse in `WineCellar.Application` (testbar ohne DB); das Frontend ruft sie mit Debounce (250 ms) bei Eingabe in Weingut- oder Bezeichnungsfeld auf. Alternativen: SQL `LIKE`/Trigramme (SQLite ohne Erweiterung nicht tippfehlertolerant), Suche per Claude (Kosten, Latenz, Kontingent) – verworfen.

**3a. Fremde Daten:** Alle Abfragen filtern auf `OwnerId == user.UserId`; Vorschläge enthalten keine IDs fremder Daten.

**4. Foto-Erfassung über `CaptureDraft` mit Ziel.**
`CaptureDraft.Target` (`Cellar` Standard | `Tasting`), Migration mit Default `Cellar` – bestehende Entwürfe unverändert. `CreateAsync` nimmt ein optionales `target`; bei `Tasting` wird `BottleCount` ignoriert (1). Worker, Warteschlange, Limit und Wiederholung bleiben unverändert. `AcceptAsync` wird für Tastings nicht benutzt; stattdessen `POST /api/tastings` mit optionalem `fromCaptureId`, das die Verkostung anlegt und den Entwurf in derselben Transaktion als übernommen markiert (Besitz und Ziel werden geprüft). Der Vorderfoto-Bildverbrauch (Etikett-Zuschnitt, Flaschenfreistellung) ist bei Ziel „Verkostung“ nicht nötig; die Fotos werden nach Übernahme wie bei verworfenen Entwürfen behandelt. Alternative eigene Tabelle `TastingCapture` verworfen (Duplikat von Worker/Quota/Retry).

**5. Alkoholgehalt in der Recherche.**
`WineResearchResult` bekommt `AlcoholPercent: Researched<double>?`; Research-Prompt und `ResearchResponseReader` werden um das Feld erweitert (Plausibilitätsprüfung 0–25 im Reader, sonst `null`, wie bei den übrigen Feldern). Bestehende gespeicherte `ResultJson` ohne das Feld bleiben lesbar (Feld optional). Bei Ziel „Keller“ wird es nur angezeigt.

**6. Frontend.**
- Route `tastings` (Liste + Statistik per `ViewSwitch`, wie Archiv: „Liste · Statistik“) und `tastings/new`, `tastings/:id/edit` mit gemeinsamer Maske `tasting-form`.
- Maske: Weingut- und Bezeichnungsfeld mit Vorschlagsliste (Combobox-Verhalten, Tastatur bedienbar, `aria-live`), `grape-picker` ohne Prozent, Jahrgang, Alkohol (`inputmode=decimal`, Komma erlaubt), `star-rating`, Weinart, Zeitpunkt, Notiz. Foto-Einstieg „Per Foto“ nutzt `photo-capture` mit Ziel `Tasting` (nicht verfügbar → Schaltfläche fehlt).
- Entwurf öffnen (`draft-review`) verzweigt nach `Target` zur Maske mit Vorbefüllung und „vom Etikett/aus dem Web“-Markern.
- Statistik: `tastings.stats.ts` analog `archive.stats.ts` (Kennzahlen Anzahl, Ø Bewertung, Ø Alkohol; Aufteilungen Jahr, Weinart, Rebsorte, Bewertung) auf `core/stats.ts`; Zeilen-Tipp setzt den Listenfilter.
- Navigation: Menüpunkt „Verkostungen“ nach „Archiv“; mobil im selben Muster wie bestehende Punkte (Abstimmung mit `show-cellar-room-in-mobile-nav`).

**7. Unbekannte Rebsorten.** Wie bei Fotos/Barcode: erkannte Rebsorten werden bestehenden Stammdaten zugeordnet oder als „neu“ vorgeschlagen; angelegt wird erst nach Bestätigung beim Speichern.

**8. „Mit KI suchen“ für Weine, die der Benutzer noch nie hatte.** Die lokale Suche (Entscheidung 3) kennt nur eigene Daten und hilft beim ersten Mal nicht. Ergänzend `POST /api/tastings/lookup { text }`: `IWineResearchAgent.ResearchAsync` bekommt den Modus `lookupOnly` (keine Fotos, wie `curveOnly`), der Prompt behandelt den Text als Daten, lässt die KI per Websuche den gemeinten Wein bestimmen und die korrekte Schreibweise liefern; unauffindbar → `isWineLabel = false`. Das Ergebnis läuft durch `CaptureProcessor.Sanitize` und kommt als `TastingLookupDto` (Rebsorten als Namen) zurück; nichts wird gespeichert. Kontingent wie bei `DrinkingCurveService`: Prüfung vorher (`EnsureEnabled`, `EnsureQuotaAvailableAsync`), Verbrauch nach dem Lauf, auch ohne Fund. Das Frontend zeigt das Ergebnis als Vorschlag „Aus dem Web (KI)“, gleich wie lokale Vorschläge; Rebsorten, die nicht in den Stammdaten stehen, erscheinen als „neu“ und werden erst beim Speichern angelegt (Entscheidung 7). Die Schaltfläche erscheint ab drei getippten Zeichen und nur, wenn die KI eingerichtet ist (`quota.enabled`). Alternative eingebaute Weinliste verworfen (nie vollständig, Pflegeaufwand).

**9. Rebsorten-Anteile.** `TastingGrape` bekommt `Percent` (nullable, Migration `AddTastingGrapePercent`); `Tasting.SetGrapes` validiert wie `Wine.SetGrapes` (je 1–100, Summe ≤ 100, keine Doppelten). Die API nimmt `grapes: [{ grapeId, percent }]` (dasselbe `WineGrapeRequest` wie beim Wein) und liefert `percent` in Liste, Vorschlägen und KI-Ergebnis; Fotoentwurf und KI-Suche übernehmen die gefundenen Anteile. Rebsorten zusammenführen (`GrapeService.MergeAsync`) addiert die Anteile bei Verkostungen wie bei Weinen (gemeinsame Funktion `MergeShares`).

**10. Tippfehlertolerante Rebsortenauswahl im Frontend.** Der gemeinsame `grape-picker` ersetzt die Browser-`datalist` durch eine eigene Vorschlagsliste (Combobox: Pfeiltasten, Enter, Escape). `suggestGrapes` (rein, getestet) bewertet wie die serverseitige Weinsuche (Wörter, Präfix, Editierdistanz ≤ 1/2) über die eigenen Rebsorten und eine mitgelieferte Liste häufiger Rebsorten (`STANDARD_GRAPES`); eigene stehen zuerst, nicht vorhandene häufige werden als „neu anlegen“ gekennzeichnet und erst durch Auswahl angelegt. Läuft komplett im Browser (keine KI, kein Kontingent). Die Änderung gilt auch für das Wein-Formular, weil beide denselben Picker nutzen (Delta `grape-varieties`).

**11. Ein gemeinsames Suchfeld „Wein“.** Man sucht einen Wein; Weingut und Bezeichnung ergeben sich daraus. Die Maske zeigt beim Neuanlegen zuerst nur ein Feld „Wein“ mit den Vorschlägen (lokal, „Mit KI suchen“) und „So übernehmen: „…““. Nach Auswahl eines Vorschlags oder „So übernehmen“ erscheinen Weingut und Bezeichnung als zwei änderbare Felder (bei „So übernehmen“ steht der Text in der Bezeichnung) plus „Anderen Wein suchen“. Beim Bearbeiten und bei Foto-Entwürfen sind die zwei Felder von Anfang an sichtbar. Speichern ohne Auswahl übernimmt den getippten Text als Bezeichnung. Gespeichert wird unverändert in zwei Feldern (`Producer`, `Name`); es ändern sich nur Frontend, Spec und Tests, nicht API und Datenmodell.

## Risks / Trade-offs

- [Unscharfe Suche liefert unpassende Vorschläge] → Mindestscore, Tests mit realen Beispielen (Tippfehler, Umlaute, Reihenfolge), Vorschlag ist nur Vorbefüllung, nie Pflicht.
- [Viele Kandidaten bei großem Bestand verlangsamen die Suche] → Projektion nur der nötigen Spalten, Vorfilter auf mindestens einen gemeinsamen Buchstaben-Trigramm-Treffer; Grenze beobachten, Index später falls nötig.
- [Foto-Kontingent wird durch Verkostungen schneller aufgebraucht] → bewusst geteilt (ein Limit, ein Mechanismus); Anzeige des Restkontingents bleibt.
- [Migration `Target`] → Default `Cellar`, nicht null, rückwärtskompatibel; Rollback durch Entfernen der Spalte ohne Datenverlust im Keller.
- [Alkoholfeld in `ResultJson` fehlt bei Altentwürfen] → Feld optional lesen.
- [Überschneidung mit offenen Changes `merge-cellar-statistics-into-overview`, `add-friends-social-feed`] → keine gemeinsamen Dateien außer Navigation (`app.html`); beim Zusammenführen Menü prüfen. Der Newsfeed-Eintrag „verkostet“ wird im Change `add-friends-social-feed` umgesetzt, der danach folgt; dieser Change legt dafür nur die Voraussetzungen (Zeitstempel, stabile ID, `TastingService` als einzige Schreibstelle).

## Migration Plan

1. Migration `AddTastings` (Tabellen `Tastings`, `TastingGrapes`, Spalte `CaptureDrafts.Target` mit Default).
2. Backend und Frontend gemeinsam ausrollen; ohne API-Schlüssel bleibt nur die manuelle Erfassung sichtbar.
3. Rollback: Migration zurücknehmen; Verkostungsdaten gingen verloren, Keller/Archiv sind unberührt.
