# Tasks

## 1. Domäne und Datenbank

- [x] 1.1 Bewertungsprüfung (0,5–5 in Halbschritten, Top, Hammer) aus `ConsumptionRecord` in einen gemeinsamen Helfer ziehen; `dotnet test` für `Bewertungen.feature` bleibt grün
- [x] 1.2 Entität `Tasting` (+ `TastingGrape`) mit Validierung (Weingut oder Name Pflicht, Alkohol 0–25 mit einer Nachkommastelle, Jahrgang 1800–laufendes Jahr, Notiz ≤ 500, Zeitpunkt nicht in der Zukunft) anlegen; Unit-Tests für jede Regel grün
- [x] 1.3 `CaptureDraft.Target` (`Cellar` Standard | `Tasting`) ergänzen, `AppDbContext` konfigurieren und Migration `AddTastings` erzeugen; Migration läuft gegen eine bestehende DB, vorhandene Entwürfe haben `Cellar`

## 2. Verkostungs-Service und API

- [x] 2.1 `TastingService` mit Anlegen, Ändern, Löschen, Liste (neueste zuerst) und Rebsorten-Zuordnung (nur eigene Stammdaten); `OwnerId`-Prüfung, fremde IDs → NotFound; Feature `Verkostungsbuch.feature` (Anlegen, Pflichtfelder, ungültiger Alkohol, Zeitstempel/Zukunft, Bearbeiten, Löschen, fremder Eintrag) grün
- [x] 2.2 Endpunkte `/api/tastings` (GET Liste, POST, PUT `{id}`, DELETE `{id}`) und DTOs in `Contracts`; Aufruf ohne Login → 401, manueller Aufruf der Endpunkte liefert erwartete Antworten
- [x] 2.3 Reine Klasse für die unscharfe Suche (Normalisierung, Token-Abgleich mit Levenshtein, Bewertung, Duplikatzusammenführung) in `WineCellar.Application`; Unit-Tests für „sasicaia“, „tenuta san guid“, „smaragd gruner“ (Umlaut/Reihenfolge), Kein-Treffer und Duplikate grün
- [x] 2.4 `GET /api/tastings/suggestions?q=` über Keller, Archiv und frühere Verkostungen des Benutzers (max. 8 Treffer, Quelle und vorbefüllbare Felder je Vorschlag); Feature-Szenarien „Tippfehler“, „Vorschlag übernehmen“ und „Nur eigene Daten“ grün

## 3. Foto-Erfassung für Verkostungen

- [x] 3.1 `WineResearchResult` um `AlcoholPercent` erweitern; Research-Prompt und `ResearchResponseReader` anpassen (Plausibilität 0–25, Altentwürfe ohne Feld lesbar); Reader-Tests inkl. „135 %“ → leer grün
- [x] 3.2 `CaptureService.CreateAsync`/Endpunkt `POST /api/captures` um `target` erweitern (Standard `Cellar`, bei `Tasting` Flaschenanzahl ignoriert), Entwurfs-DTOs liefern `Target`; Feature „Entwurf für Verkostung“ in `FotoErfassung.feature` grün, bestehende Szenarien unverändert grün
- [x] 3.3 `POST /api/tastings` mit `fromCaptureId`: legt Verkostung an und markiert den Entwurf in derselben Transaktion als übernommen (nur eigener, fertiger Entwurf mit Ziel `Tasting`); Szenarien „Entwurf übernehmen als Verkostung“ (kein neuer Wein) und „Abbrechen“ grün

## 4. Frontend: Erfassen und Liste

- [x] 4.1 Modelle und `ApiService`-Methoden für Verkostungen, Vorschläge und `target` bei Captures; Vitest-Specs für die Abbildung grün
- [x] 4.2 Maske `tasting-form` (Weingut, Bezeichnung mit Vorschlagsliste und Debounce, Rebsorten via `grape-picker`, Jahrgang, Alkohol mit Komma, `star-rating`, Weinart, Zeitpunkt `datetime-local` mit „jetzt“ als Standard, Notiz); Vorschlag wählen füllt vor; im Browser mit `preview_start` geprüft (Tastatur, mobile Breite)
- [x] 4.3 Routen `tastings`, `tastings/new`, `tastings/:id/edit`; Seite `tastings` mit Liste, Leerzustand mit Aktionen „Von Hand“ / „Per Foto“, Filter (`list-filter`), Bearbeiten und Löschen mit Bestätigung; Menüpunkt „Verkostungen“ in `app.html` (auch mobil); Klick-Test im Browser
- [x] 4.4 Foto-Einstieg: `photo-capture` mit Ziel `Tasting` (ohne Flaschenanzahl, nicht angeboten ohne Foto-Erfassung); Entwurfsliste kennzeichnet „Verkostung“; `draft-review` verzweigt bei `Target = Tasting` zur vorbefüllten Maske mit „vom Etikett/aus dem Web“-Markern und Alkoholgehalt; Ende-zu-Ende mit Testentwurf im Browser geprüft

## 5. Statistik

- [x] 5.1 `tastings.stats.ts` mit Kennzahlen (Anzahl, Ø Bewertung, Ø Alkohol) und Aufteilungen Jahr, Weinart, Rebsorte, Bewertung inkl. „Ohne Bewertung“/„Ohne Angabe“; Vitest-Specs (Beispiele der Spec: Ø 4,5 / Ø 12,5 %, Jahre 67 %/33 %) grün
- [x] 5.2 Ansicht „Statistik“ auf der Seite `tastings` (`ViewSwitch`, Wiederverwendung der Archiv-Statistik-Bausteine) mit Zeilen-Tipp → gefilterte Liste und Banner „Zurück zur Statistik“; im Browser geprüft, inkl. leerem Buch

## 6. Abschluss

- [x] 6.1 README um Verkostungsbuch ergänzen (Funktion, Foto-Kontingent geteilt); `dotnet test` und `npm test`/`ng build` in `web` laufen vollständig grün

## 7. Mit KI suchen

- [x] 7.1 Agent-Modus `lookupOnly` (Interface, Claude-Agent, Prompt „Text ist Daten, korrekte Schreibweise, sonst isWineLabel=false“) und `TastingService.LookupAsync` mit Kontingent-Prüfung, `POST /api/tastings/lookup`; Features „Wein mit KI finden“, „KI findet keinen Wein“, „Zu kurzer Suchtext“, „Tageslimit erreicht“, „Ohne API-Schlüssel“ und Prompt-Test grün
- [x] 7.2 Frontend: Schaltfläche „Mit KI suchen“ ab drei Zeichen (nur mit eingerichteter KI, Hinweis auf Tageslimit und Restkontingent), Ergebnis als Vorschlag „Aus dem Web (KI)“, Fehlermeldungen; Vitest für die Umwandlung grün, Ablauf im Browser geprüft

## 8. Rebsorten: Anteile und tippfehlertolerante Auswahl

- [x] 8.1 `TastingGrape.Percent` mit Migration, Validierung wie beim Wein, `grapes: [{ grapeId, percent }]` in API, Vorschlägen, Foto-Entwurf und KI-Ergebnis, Zusammenführen addiert Anteile; Features „Rebsorten mit Anteilen“, „Anteile über 100“, „Ungültiger Anteil“, „Rebsorten zusammenführen mit Anteilen“ und Unit-Tests grün
- [x] 8.2 Frontend: Anteilsfelder in der Verkostungsmaske, Anzeige „Blaufränkisch 60 %“ in Liste und Vorschlägen; Vitest für `grapeText` und die Zuordnung grün
- [x] 8.3 `grape-picker`: Vorschlagsliste (Combobox) mit `suggestGrapes` und `STANDARD_GRAPES`, Tastaturbedienung; Vitest für Tippfehler, Akzente, Wortreihenfolge, „neu anlegen“, bereits gewählte Sorten grün; im Browser geprüft (Verkostung und Wein-Formular)

## 9. Gemeinsames Suchfeld

- [x] 9.1 Maske: ein Suchfeld „Wein“ mit Vorschlägen, „Mit KI suchen“ und „So übernehmen“; nach Auswahl Weingut/Bezeichnung als zwei Felder mit „Anderen Wein suchen“; Bearbeiten und Foto-Entwurf zeigen die zwei Felder direkt; Speichern ohne Auswahl übernimmt den Text als Bezeichnung; im Browser geprüft, Build und Frontend-Tests grün

## Workflow follow-up

- Nach Umsetzung Change archivieren (`/openspec-archive-change`), damit `tasting-book` und die Ergänzungen in `photo-capture` in die Haupt-Specs übergehen.
