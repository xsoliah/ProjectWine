# Proposal

## Why

Die Tabelle (DevExtreme DataGrid) und der Filter-Editor (DevExtreme FilterBuilder) sind kommerzielle Komponenten mit Lizenzschlüssel, eigener Stylesheet-Logik und einem großen Bundle. Die App nutzt davon nur einen kleinen Teil: Tabelle mit Sortierung, Spaltenwahl, Spaltenbreite, fixierter Namensspalte, Spaltenfiltern und CSV-Export sowie einen verschachtelten Filter-Editor. Diese Funktionen lassen sich mit eigenen, kleinen Bausteinen im bestehenden Design abdecken. Damit entfällt die Lizenzpflicht (inkl. Testhinweis ohne Schlüssel), das Bundle wird kleiner, und Aussehen sowie Bedienung liegen vollständig in der App.

## What Changes

- **Eigene Tabelle** `app-list-table` (ersetzt `shared/dx/dx-data-grid.ts`): Sortierung per Spaltenkopf (aufsteigend, dann absteigend), Spaltenwahl und Spaltenbreite, Namensspalte bleibt fixiert, Spaltenfilter mit Werteliste samt Häufigkeit und Suche, Filterzeile (umschaltbar), „Spalten zurücksetzen“, CSV-Export, Zeile öffnet die Einzelansicht. Gemerkte Spalten und Sortierung bleiben je Liste auf dem Gerät erhalten.
- **Eigener Filter-Editor** `app-list-filter-editor` (ersetzt `shared/dx/dx-filter-editor.ts`): verschachtelte „und“-/„oder“-/„nicht“-Gruppen mit höchstens vier Ebenen, Bedingungen je Feldtyp (Text, Zahl, Datum, Stufen) mit Auswahllisten.
- **Eigene Filterauswertung** (ersetzt die Nutzung von `devextreme/data/query` in `core/filter-expr.ts`).
- **Filterformat bleibt gleich.** Der Filterausdruck behält seine heutige Form (Listen-Notation mit `and`/`or`/`!`), damit bestehende Adressen mit Filtern weiter funktionieren.
- Entfernung der Abhängigkeiten `devextreme` und `devextreme-angular`, der Dateien `shared/dx/dx-setup.ts`, `shared/dx/dx-theme.ts`, des Skripts `dx:license` und des lokalen Lizenzschlüssels `src/.devextreme/`, sowie der DevExtreme-Stylesheet-Logik in `core/theme.service.ts` und `styles.css`.
- **Nicht Teil:** Die Pivotansicht und ihre DevExtreme-Module (PivotGrid, Chart) werden durch den Change `replace-pivot-with-statistics` entfernt und sind hier nicht zu bearbeiten.

## Capabilities

### New Capabilities
- Keine. Die Oberfläche bleibt in Verhalten und Bedienung gleich; es geht um die Umsetzung.

### Modified Capabilities
- Keine. Die bestehenden Anforderungen in `list-table-pivot-views` (Sortierung, Spalten wählen, Filter, CSV-Export, Bedienung auf kleinen Bildschirmen) gelten unverändert. Dieser Change ist deshalb ein reiner Umbau ohne Spec-Delta (`skip_specs: true`), mit Abnahme über die vorhandenen Szenarien.

## Impact

- **Frontend (`web/`)**: `shared/dx/*` (ersetzt), `shared/list-filter.ts`, `core/filter-expr.ts`, `core/list-view-state.ts`, `core/theme.service.ts`, `styles.css`, `package.json` (Abhängigkeiten entfernen), Seiten `pages/cellar`, `pages/archive`, `pages/racks` (Einbindung der neuen Tabelle), `README.md` (Hinweis zu DevExtreme entfernen).
- **Abhängigkeit**: `replace-pivot-with-statistics` muss vorher umgesetzt oder archiviert sein, weil dort die Pivot-Module entfernt werden. Ohne diesen Schritt bleiben DevExtreme-Pakete zwangsläufig im Bundle.
- **Überschneidung**: `use-laptop-screen-space` ändert die Tabellenbreite (`dx-data-grid` mit `width: 100%`). Diese Änderung muss auf die neue Tabelle übertragen werden.
- **Kein Backend, keine Datenänderung.** Gemerkte Ansichten und Spaltenwahl bleiben im Gerätespeicher erhalten, soweit das Format gleich bleibt; abweichende alte Einträge werden verworfen.
- **Lizenz**: Entfällt. Der Lizenzschlüssel wird nicht mehr benötigt.
