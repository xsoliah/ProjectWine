# Proposal

## Why

Beim Hinzufügen eines Weins muss die Region heute oft von Hand angelegt werden, weil die Foto-Erfassung, die Recherche oder der Barcode-Scan nur Namen liefern (z. B. „Bolgheri (Toskana)“, „Tuscany“, „Venezia“). Passt der Text nicht exakt zu einer vorhandenen Region, blockiert das Formular mit „bitte anlegen oder auswählen“. Außerdem entstehen so Dubletten wie „Venezia“ und „Venezien“ oder „Bolgheri (Toskana)“ neben „Toskana“, die sich nur nachträglich zusammenführen lassen.

## What Changes

- Neu: **Automatisches Anlegen.** Ist die Region (oder das Land) eines Weins unbekannt, legt das System sie beim Speichern automatisch an; das Formular blockiert nicht mehr. Das gilt für Eingabe im Formular, Übernahme aus der Foto-Erfassung/Recherche und Barcode-Vorbelegung.
- Neu: **Ähnlichkeitserkennung.** Vor dem Anlegen sucht das System nach vorhandenen Einträgen, die dasselbe meinen: gleich nach Normalisierung (Groß-/Kleinschreibung, Akzente, Satzzeichen), bekannte Sprachvarianten (Toscana/Toskana/Tuscany, Venezia/Venezien/Veneto, Italy/Italien) und kleine Tippunterschiede. Sichere Treffer werden ohne Rückfrage verwendet, unsichere als Vorschlag („Meinten Sie …?“) angeboten.
- Neu: **Regionshierarchie.** Regionen können ineinander verschachtelt werden (Land › Region › Unterregion, z. B. Italien › Toskana › Bolgheri). Ein Wein verweist auf die genaueste Region; die übergeordneten ergeben sich aus der Hierarchie. Namen wie „Bolgheri (Toskana)“ werden in Unterregion und Elternregion zerlegt.
- Neu: **Aliase.** Beim Zusammenführen und beim Bestätigen eines Vorschlags merkt sich das System den abweichenden Namen als Alias der Zielregion, damit derselbe Text künftig automatisch passt.
- Geändert: Herkunftsliste, Wein-Formular, Zusammenführen und Löschen kennen die Hierarchie (Auswahl im Formular als Baum; Zusammenführen/Löschen berücksichtigen Unterregionen).
- **BREAKING (intern, ohne API-Bruch):** `Region.NormalizedName` wird akzent- und satzzeichen-unabhängig; die Migration normalisiert den Bestand neu und führt dabei entstehende exakte Dubletten innerhalb eines Landes automatisch zusammen.

## Capabilities

### New Capabilities
<!-- Keine -->

### Modified Capabilities
- `wine-origins`: Regionen werden automatisch angelegt, auf Ähnlichkeit geprüft, hierarchisch verschachtelt und mit Aliasen versehen; Wein-Formular, Barcode-/Erfassungs-Vorbelegung, Liste, Zusammenführen und Löschen passen sich an.

## Impact

- **Domain/Infrastruktur**: `Region.ParentRegionId` (selbstreferenzierend, nur innerhalb desselben Landes), neue Tabelle `origin_aliases`; Migration `AddRegionHierarchy` inkl. Neu-Normalisierung des Bestands.
- **Application**: `OriginService` (Baum-Liste, Zusammenführen/Löschen mit Unterregionen, Aliase), neuer `OriginMatcher` (Normalisierung, Synonymtabelle, Ähnlichkeitswert, Klammer-Zerlegung) und Auflösungsaufruf „resolve“; `WineService.ApplyOriginAsync` und `CaptureService.GetAsync` nutzen ihn; `SaveWineRequest` erhält optionale `CountryName`/`RegionName`.
- **API**: `POST /api/origins/resolve`; `GET /api/origins` liefert Elternbezug und Aliase; `PUT /api/origins/regions/{id}/parent`.
- **Frontend**: `wine-form` (kein Blockieren mehr, Vorschläge, Hinweis „wird neu angelegt“), Herkunftsverwaltung in den Einstellungen (Baum, Verschieben, Aliase), `origins.ts`, `models.ts`.
- **Tests**: `Herkunft.feature` erweitern, Unit-Tests für den Matcher, Komponententests im Frontend.
- **Nicht Teil**: Stammdatenliste bekannter Weinregionen, KI-gestütztes Einordnen der Elternregion, automatisches Aufräumen bestehender unsicherer Dubletten ohne Bestätigung, Hierarchie für Länder.
