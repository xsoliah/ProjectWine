# Design

## Context

- `Country` und `Region` (`src/WineCellar.Domain/Origins.cs`) sind flach: `Region` gehört zu genau einem Land, `NormalizedName` ist nur `Trim().ToUpperInvariant()`, eindeutig pro `(CountryId, NormalizedName)`.
- `WineService.ApplyOriginAsync` verlangt existierende IDs; das Wein-Formular (`wine-form.ts`) blockiert beim Speichern mit „bitte anlegen oder auswählen“, solange ein getippter Name nicht existiert.
- `CaptureService.GetAsync` ordnet recherchierte Namen nur bei exakter normalisierter Gleichheit zu; sonst bleibt die Region leer.
- `OriginService.MergeRegionAsync/MergeCountryAsync` und die Herkunftsverwaltung in den Einstellungen sind der bestehende Weg gegen Dubletten.
- Weine verweisen mit `CountryId` und `RegionId` auf die Stammdaten; Löschen ist per `Restrict` abgesichert. Statistik und Pivot gruppieren nach Land/Region.

## Goals / Non-Goals

**Goals:**
- Beim Speichern eines Weins nie mehr von Hand eine Region anlegen müssen.
- Dubletten wie Venezia/Venezien, Toscana/Toskana/Tuscany, Italy/Italien gar nicht erst entstehen lassen.
- Regionen als Baum (Land › Region › Unterregion), Weine hängen an der genauesten Ebene.

**Non-Goals:**
- Keine eingebaute Weltliste aller Weinregionen und keine KI-Einordnung der Elternregion.
- Keine Hierarchie für Länder, keine automatische Zusammenführung unsicherer Bestandsdubletten.
- Die Statistik bekommt keine neue Auswertung nach Ebenen (siehe Risiken).

## Decisions

**1. Elternbezug statt Tiefenfeld.** `Region.ParentRegionId` (nullable, selbstreferenzierend, `Restrict`). Invarianten im Domänenmodell/Service: Elternregion im selben Land, keine Zyklen. Alternative „eigene Tabelle je Ebene“ verworfen: Tiefe ist nicht fest (Toskana › Bolgheri › Bolgheri Superiore). Wein behält `RegionId`; die Kette wird beim Mapping über die Eltern berechnet.

**2. Eindeutigkeit bleibt pro Land, nicht pro Elternregion.** Der Index `(CountryId, NormalizedName)` bleibt, damit „Bolgheri“ nicht unter zwei Eltern doppelt entsteht und der Matcher eindeutig bleibt. Preis: gleichnamige Unterregionen unter verschiedenen Eltern desselben Landes (selten) sind nicht möglich; das ist gewollt.

**3. `OriginMatcher` (reine Funktionen, gut testbar).**
- `OriginName.Fold(name)` (Domain; nur für Länder/Regionen, Rebsorten und Regale behalten `Normalize`): Trim, Großschreibung, Akzente entfernen (Unicode-Normalisierung FormD), Satzzeichen und Mehrfach-Leerzeichen zu einem Leerzeichen, „ß“→„ss“. Wird als `NormalizedName` gespeichert (ersetzt `ToUpperInvariant`; Feldbreite unverändert).
- Synonymtabelle als eingebettete Konstante (Land: Italy/Italien/Italia, Spain/Spanien/España, France/Frankreich, Germany/Deutschland, Austria/Österreich …; Regionen: Toscana/Toskana/Tuscany, Piemonte/Piemont/Piedmont, Venezia/Venezien/Veneto/Venetien, Sicilia/Sizilien/Sicily, Bordeaux/Bordeau …). Jede Gruppe hat einen Schlüssel; zwei Namen der gleichen Gruppe sind ein **sicherer** Treffer. Die Tabelle ist klein und wächst über Aliase des Benutzers statt über Code.
- Ähnlichkeit: normalisierte Levenshtein-Distanz auf dem gefalteten Namen (Distanz ≤ 1 bei Länge ≤ 6, ≤ 2 bis Länge 12, sonst ≤ 3) und Präfix-/Enthalten-Prüfung ab 5 Zeichen. **Sicher** ab Distanz ≤ 1 bzw. Gruppentreffer bzw. exakter Falt-Gleichheit/Alias; darüber bis zur Grenze **unsicher** (Vorschlag). Venezia/Venezien (Distanz 2) ist über die Synonymgruppe sicher, nicht über die Distanz.
- Klammer-/Komma-Zerlegung: `^(?<kind>[^(,–-]+?)\s*(\((?<parent>[^)]+)\)|[,–-]\s*(?<parent>.+))$` → Unterregion + Elternhinweis. Gilt der Zusatz nicht als Region desselben Landes (z. B. „Barolo DOCG“, „Rosso (trocken)“), wird nicht zerlegt, sondern der Rest bleibt der Name. Entscheidung: Zerlegen nur, wenn der Zusatz einen sicheren Treffer unter den Regionen/Aliasen des Landes hat **oder** ein Name mit Großbuchstaben-Anfang ohne Ziffern ist; der Spec-Fall „Collio (Friaul)“ legt so Friaul als neue Elternregion an.

**4. Aliase in eigener Tabelle `origin_aliases`** (`OwnerId`, `CountryId?`, `RegionId?`, `Name`, `NormalizedName`; genau eines von `CountryId`/`RegionId` gesetzt; Eindeutigkeit pro Besitzer+Land bzw. Besitzer). Alternative „Aliase als zusätzliche Regionen mit Weiterleitung“ verworfen: führt wieder zu Mehrdeutigkeit in Liste und Pivot. Beim Zusammenführen wird der Quellname als Alias des Ziels angelegt (Aliase der Quelle wandern mit). Alias darf keinem Namen eines anderen Eintrags gleichen.

**5. Auflösung zentral in `OriginResolver` (Application).** `ResolveAsync(countryText, regionText, create: bool)` liefert `ResolvedOrigin { Country, Region, Suggestions, WillCreate }`. Ablauf: Land finden (Name → Alias → Synonymgruppe → Ähnlichkeit) → sonst anlegen (bei `create`); Region nach Zerlegung von unten nach oben auflösen/anlegen. Drei Aufrufer: (a) `POST /api/origins/resolve` mit `create=false` für den Vorab-Hinweis im Formular, (b) `WineService.Create/Update` mit `create=true`, (c) `CaptureService.GetAsync` mit `create=false` (Entwurf bleibt nebenwirkungsfrei; angelegt wird erst beim Übernehmen als Wein). So hat der Formular-Hinweis „wird neu angelegt“ garantiert dieselbe Antwort wie später das Speichern.

**6. `SaveWineRequest` bekommt optionale `CountryName`/`RegionName`.** Haben die Namen Vorrang vor IDs? Nein: sind IDs gesetzt, gilt das bisherige Verhalten (Validierung); nur wenn eine ID fehlt und ein Name da ist, wird aufgelöst/angelegt. Dadurch bleiben bestehende Clients und Szenarien gültig. Bei unsicheren Treffern **legt Speichern nie stillschweigend zusammen**: es wird angelegt, es sei denn, das Formular hat vorher den Vorschlag übernommen (dann kommt die ID des Vorschlags samt Alias-Wunsch `AddAlias`).

**7. Frontend.** `wine-form`: Land/Region bleiben Autocomplete (Baum für Regionen mit Einrückung/Pfad); unbekannte Eingabe zeigt einen Hinweis („Chianti wird neu angelegt“), bei Treffer einen Chip „Meinten Sie Toskana? [Übernehmen]“ aus `resolve` (entprellt). Die Fehlermeldungen „bitte anlegen oder auswählen“ und die Zwischenbuttons entfallen; Speichern sendet Namen. Herkunftsverwaltung: Baumansicht, „Unterregion anlegen“, „Verschieben nach …“, Aliasliste je Eintrag.

**8. Migration `AddRegionHierarchy`.** Neue Spalte, neue Tabelle, Neu-Normalisierung aller `NormalizedName` mit derselben Falt-Logik (C#-Schritt in der Migration über Daten, nicht SQL). Kollisionen innerhalb eines Landes (z. B. „Médoc“ und „Medoc“) werden durch Zusammenführen aufgelöst (Weine umhängen, Alias anlegen); Länder analog. Unsichere Bestandsdubletten bleiben unberührt und erscheinen weiter in der Liste (manuelles Zusammenführen).

**9. Umsetzungsnotizen.** (a) Die Neu-Normalisierung läuft als idempotenter Schritt nach `MigrateAsync` (`OriginRenormalizer`), nicht in der Migration selbst, weil sich Akzente in SQL schlecht falten lassen. (b) `GET /api/origins` liefert Regionen flach mit `parentRegionId`; das Frontend baut den Baum (`regionRows`). (c) Ein Vorschlag wird im Formular über den Aufruf `addRegionAlias`/`addCountryAlias` zum Alias, nicht über ein Feld im Speichern-Request. (d) Die Anzeige der Herkunftskette „Bolgheri, Toskana, Italien“ steht in Formular-Auswahl und Verwaltung; Wein-Detail und Listen zeigen weiter die genaueste Region.

## Risks / Trade-offs

- **Falschpositive Zusammenführungen** (z. B. „Côte Rôtie“ ≠ „Côtes du Rhône“): Distanzgrenzen niedrig, unsicher = nur Vorschlag. Beim Speichern ohne Formular (Erfassung) wird bei Unsicherheit **neu angelegt** statt zusammengeführt; Aufräumen bleibt per Zusammenführen möglich.
- **Falsche Elternregion** durch Klammer-Zerlegung („Rosso (trocken)“): nur zerlegen, wenn der Zusatz plausibel eine Region ist (siehe Entscheidung 3); die zerlegte Elternregion lässt sich in der Verwaltung verschieben.
- **Synonymtabelle ist nur ein Startbestand**: Abdeckung wächst über Aliase; fehlende Gruppen führen im Zweifel zu einer neuen Region, nicht zu Datenverlust.
- **Neu-Normalisierung im Bestand** ändert `NormalizedName`; abhängige Stellen (`CaptureService`, Statistik-Keys) müssen die neue Falt-Funktion nutzen. Gesamtes `OriginName.Normalize` wird deshalb ersetzt, nicht parallel gehalten.
- **Statistik/Pivot**: Weine hängen an der genauesten Region; Gruppierung „nach Region“ zeigt bis auf Weiteres diese Ebene, eine Auswertung nach Elternregion ist ein Folge-Change.
