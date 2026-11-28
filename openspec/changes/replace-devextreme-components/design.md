# Design

## Context

Die DevExtreme-Nutzung besteht aus vier Stellen, siehe proposal.md („Why“):

- `web/src/app/shared/dx/dx-data-grid.ts`: Tabelle (DataGrid mit Spaltenfiltern, Filterzeile, Spaltenwahl, Fixierung, Sortierung, Zustandsspeicherung). Eingebunden in `pages/cellar/cellar.html`, `pages/archive/archive.ts`, `pages/racks/racks.ts`.
- `web/src/app/shared/dx/dx-filter-editor.ts`: Filter-Editor (FilterBuilder), eingebunden über `shared/list-filter.ts`.
- `web/src/app/core/filter-expr.ts`: Auswertung des Filterausdrucks über `devextreme/data/query`, nachgeladen über `ensureFilterEngine()`; Nutzung in `core/list-view-state.ts` (`engineReady`). Tests in `core/filter-expr.spec.ts` decken das Format und die Auswertung bereits ab.
- `web/src/app/shared/dx/dx-setup.ts` (Lizenz, deutsche Texte), `dx-theme.ts` (Stylesheet je Theme) und das zugehörige Ereignis in `core/theme.service.ts`.

Der Filterausdruck ist ein Listenformat (`[["type","=","Rot"],"and",[…]]`, Negation `["!", …]`) und steht in der Adresse. Das Format bleibt unverändert, damit gespeicherte Adressen funktionieren. Die Pivotansicht wird durch `replace-pivot-with-statistics` entfernt und hier nicht berührt.

## Goals / Non-Goals

**Goals:**
- Keine Abhängigkeit mehr auf `devextreme`/`devextreme-angular`; kein Lizenzschlüssel und kein `dx:license`-Schritt.
- Tabelle und Filter-Editor verhalten sich wie heute (Verhalten laut `list-table-pivot-views` und Filter-Spec-Szenarien).
- Auswertung des Filterausdrucks gibt für alle heute getesteten Fälle dasselbe Ergebnis zurück.

**Non-Goals:**
- Keine Virtualisierung großer Listen; Sammlungen sind persönliche Keller mit überschaubarer Größe.
- Kein Ersatz durch eine andere Drittbibliothek (z. B. AG Grid, TanStack Table): das Ziel ist Eigenbau.
- Keine neuen Funktionen (Gruppierung, Zeilenauswahl, Export anderer Formate).
- Keine Änderung der Pivotansicht (eigener Change).

## Decisions

1. **Tabelle als eigene Komponente auf nativer `<table>`** (`shared/list-table.ts`, Name `app-list-table`). Spaltenbreiten per CSS-Grid bzw. `table-layout`, Namensspalte mit `position: sticky; left: 0`, horizontal scrollbar über den Container. *Alternative:* `display: grid` pro Zeile; verworfen, weil `<table>` Semantik (Screenreader, Tastatur) ohne Zusatzaufwand liefert.

2. **Zustand in Signalen, Gerätespeicher unverändert über `StorageService`.** Gespeichert werden Sichtbarkeit, Reihenfolge, Breite und Sortierung unter einem neuen Schlüssel `table:<id>` mit eigenem Format `{ order, hidden, widths, sort }`. Das alte Schlüsselformat `grid:<id>` wird nicht gelesen; unbekannte oder defekte Einträge fallen auf Standardwerte zurück. *Begründung:* Das alte Format ist an DevExtreme gebunden; eine Übernahme wäre fragil.

3. **Sortierung nach Feldtyp**, wie in der Spec gefordert: Zahlen numerisch, Daten chronologisch, Text mit `Intl.Collator('de', { sensitivity: 'base' })`. Leere Werte stehen unabhängig von der Richtung immer am Ende. Ein Klick auf den Kopf wechselt aufsteigend → absteigend; Kopf trägt `aria-sort`.

4. **Spaltenfilter als Popover am Spaltenkopf**: Werteliste mit Häufigkeit aus den aktuellen Daten, Suchfeld, Mehrfachauswahl (Filter mit „oder“). Datumsspalten ohne Werteliste (wie heute). Mehrwertfelder (Rebsorten, Regal) erhalten „enthält“/„enthält nicht“ wie heute. *Entscheidung zur Filterzeile:* Die Filterzeile bleibt als umschaltbare Zeile mit Textfeldern für Text- und Mehrwertfelder erhalten, Zahlen und Daten werden dort nicht gefiltert (wie heute über den Editor).

5. **Filterauswertung in eigenem Modul `core/filter-eval.ts`** mit denselben Operatoren wie heute (`=`, `<>`, `<`, `>`, `<=`, `>=`, `contains`, `notcontains`, `startswith`, `endswith`, `between`, `anyof`, `noneof`, `isblank`, `isnotblank`, `and`, `or`, `!`). Texte werden wie bisher ohne Groß-/Kleinschreibung verglichen. `filter-expr.ts` behält Parsen, Serialisieren und Lesbarkeit (`filterText`) und ruft die eigene Auswertung auf; `ensureFilterEngine`, `filterEngineReady` und der Nachlade-Zustand in `list-view-state.ts` entfallen. *Begründung:* Die Auswertung ist klein; die Tests in `filter-expr.spec.ts` sichern die Gleichheit.

6. **Filter-Editor als eigene Komponente** (`shared/list-filter-editor.ts`, `app-list-filter-editor`): Gruppen mit „und“/„oder“ und Negation, höchstens vier Ebenen, je Bedingung Feld, Operator und Wert. Wertauswahl für Stufen- und Textfelder mit festen Listen (`f.order` bzw. Werte aus den Daten), Datumseingabe nativ. Ausgabe ist derselbe `FilterExpr`.

7. **Formatierung über `Intl`**: Währung `de-DE` EUR mit zwei Nachkommastellen, Datum kurz `de-DE`. Die Texte sind bereits deutsch; kein Locale-Paket.

8. **Theme ohne DevExtreme-Stylesheet.** Die Tabelle und der Editor nutzen die vorhandenen CSS-Variablen des Themes. Das Ereignis aus `theme.service.ts` für das DevExtreme-Stylesheet entfällt, sofern keine weitere Stelle es nutzt (vor dem Entfernen prüfen).

## Risks / Trade-offs

- [Verhaltensunterschiede bei Tastatur und Fokus gegenüber DevExtreme] → Abnahme gegen die Szenarien der Spec `list-table-pivot-views` (Sortierung, Spalten wählen, Filter, Export, kleine Bildschirme) und Tastaturtest im Browser.
- [Gespeicherte Spaltenauswahl geht beim Wechsel verloren] → einmalig akzeptiert; Standardspalten sind sinnvoll gewählt.
- [Filter-Editor mit eigener Logik ist aufwendiger als der FilterBuilder] → Umfang auf die heute genutzten Operatoren begrenzen; Verschachtelung auf vier Ebenen wie heute.
- [Konflikte mit `use-laptop-screen-space`, das die Tabellenbreite über `dx-data-grid` setzt] → Breitenregel auf die neue Tabellenkomponente übertragen, sobald beide Changes vorliegen.
- [Ohne den Pivot-Change bleibt das Bundle groß] → Abhängigkeit im Proposal benannt; die Entfernung der Pakete erfolgt erst, wenn kein DevExtreme-Modul mehr importiert wird.

## Migration Plan

1. `replace-pivot-with-statistics` zuerst umsetzen oder archivieren (entfernt PivotGrid und Chart).
2. Auswertung (`core/filter-eval.ts`) mit den bestehenden Tests in `filter-expr.spec.ts` einführen; Tests müssen unverändert grün bleiben.
3. Tabelle und Filter-Editor einzeln ersetzen und jeweils die Seiten umstellen.
4. Entfernen: `shared/dx/*`, `dx:license`-Skripte und Lizenzdatei im Build, Abhängigkeiten `devextreme`/`devextreme-angular`, Eintrag `src/.devextreme/` in `.gitignore`, Stylesheet-Ereignis.
5. Rollback: Commit-weise Rücknahme; das Filterformat ändert sich nicht, daher bleiben Adressen gültig.

## Open Questions

Keine. Offene Annahmen (Filterzeile bleibt, Spaltenstand wird neu aufgebaut) sind oben getroffen und können im Apply-Schritt ohne Änderung der Spec korrigiert werden.
