# Tasks

## 1. Voraussetzung und Absicherung

- [x] 1.1 `replace-pivot-with-statistics` ist umgesetzt oder archiviert; kein Import von `devextreme/pivot*` oder `devextreme/chart*` mehr vorhanden (Prüfung: `git grep "devextreme/" -- web/src` zeigt nur noch Tabelle, Filter-Editor und Abfrage).
- [x] 1.2 Bestehende Tests grün als Ausgangslage (`npm test` in `web/`), Ergebnis im Apply-Log festhalten.

## 2. Filterauswertung ohne DevExtreme

- [x] 2.1 `web/src/app/core/filter-eval.ts` anlegen: Auswertung aller Operatoren aus design.md (Entscheidung 5), Textvergleich ohne Groß-/Kleinschreibung. Verifikation: neue Unit-Tests für jeden Operator und für Verschachtelung mit `!`, `and`, `or`.
- [x] 2.2 `core/filter-expr.ts` auf die eigene Auswertung umstellen; `ensureFilterEngine`, `filterEngineReady` und die Nutzung in `core/list-view-state.ts` (`engineReady`) entfernen. Verifikation: `core/filter-expr.spec.ts` läuft ohne Anpassung der Erwartungen grün.

## 3. Eigene Tabelle

- [x] 3.1 `web/src/app/shared/list-table.ts` (`app-list-table`) mit Eingaben wie `dx-data-grid.ts` (`rows`, `fields`, `filter`, `link`, `storageId`, `label`, `fileName`) und Ausgabe `filterChange`. Verifikation: Komponententest rendert Kopf und Zeilen aus `ListField`-Definitionen.
- [x] 3.2 Sortierung (Entscheidung 3): Klick wechselt aufsteigend/absteigend, `aria-sort` am Kopf, leere Werte immer am Ende. Verifikation: Unit-Test je Feldtyp (Zahl, Datum, Text ohne Groß-/Kleinschreibung).
- [x] 3.3 Spaltenwahl, Spaltenbreite per Ziehen, Namensspalte fixiert (`position: sticky`). Verifikation: Im Browser bei 375 px Breite horizontal scrollbar, Namensspalte bleibt sichtbar; Spalte ausblenden bleibt nach Neuladen erhalten.
- [x] 3.4 Spaltenfilter-Popover mit Werteliste, Häufigkeit und Suche; Filterzeile umschaltbar (Entscheidung 4). Verifikation: Auswahl mehrerer Werte ergibt „oder“ im Filterausdruck; Datumsspalte ohne Werteliste.
- [x] 3.5 Gespeicherter Zustand unter `table:<id>` mit Format `{ order, hidden, widths, sort }`, defekte Einträge fallen auf Standard zurück. Verifikation: Unit-Test für Laden mit ungültigem JSON.
- [x] 3.6 CSV-Export und Zeilenklick zur Einzelansicht übernehmen; Formelzeichen-Entschärfung (`=`, `+`, `-`, `@`) bleibt erhalten. Verifikation: Export-Test mit Formelzeile aus der Spec `list-table-pivot-views`.
- [x] 3.7 Seiten `pages/cellar/cellar.html`, `pages/archive/archive.ts`, `pages/racks/racks.ts` auf `app-list-table` umstellen. Verifikation: Alle drei Seiten rendern die Tabelle im Browser ohne Konsolenfehler.

## 4. Eigener Filter-Editor

- [x] 4.1 `web/src/app/shared/list-filter-editor.ts` (`app-list-filter-editor`): Gruppen mit „und“/„oder“, Negation, höchstens vier Ebenen (Entscheidung 6). Verifikation: Unit-Test erzeugt für eine verschachtelte Auswahl exakt den erwarteten `FilterExpr`.
- [x] 4.2 Bedingungen je Feldtyp mit Operatoren wie im bisherigen Editor (Stufen, Text, Zahl, Datum, Mehrwertfelder); Werteauswahl aus `order` oder den Daten. Verifikation: Unit-Test je Feldtyp.
- [x] 4.3 `shared/list-filter.ts` auf den neuen Editor umstellen. Verifikation: Filter übernehmen, Adresse enthält den Filter, Zurück-Navigation stellt ihn wieder her.

## 5. Formatierung, Theme und Aufräumen

- [x] 5.1 Währung (EUR, zwei Nachkommastellen) und Datum (kurz) über `Intl` im Format `de-DE`. Verifikation: Unit-Test mit festen Werten.
- [x] 5.2 Stylesheet-Logik entfernen: `shared/dx/dx-theme.ts`, DevExtreme-Ereignis in `core/theme.service.ts` (nur wenn ungenutzt), Regeln in `styles.css` (Abschnitt „DevExtreme“). Verifikation: Theme hell/dunkel umschalten, Tabelle und Editor folgen den CSS-Variablen.
- [x] 5.3 `shared/dx/` vollständig löschen (`dx-setup.ts`, `dx-data-grid.ts`, `dx-filter-editor.ts`). Verifikation: `git grep -i devextreme -- web/src` liefert keinen Treffer außer Kommentaren, die gestrichen werden.
- [x] 5.4 Abhängigkeiten entfernen: `devextreme`, `devextreme-angular` aus `web/package.json`; Skripte `dx:license` und `prestart`/`prebuild`/`pretest`/`prewatch`/`cap:sync` bereinigen; Eintrag `src/.devextreme/license-key.ts` in `web/.gitignore` entfernen. Verifikation: `npm install` ohne Fehler, `ng build` ohne Warnungen zu DevExtreme.
- [x] 5.5 README-Hinweise zu DevExtreme und zum Lizenzschlüssel entfernen. Verifikation: `git grep -i "devextreme\|lizenzschl" -- README.md web/README.md` ohne Treffer.

## 6. Abnahme

- [x] 6.1 Alle Szenarien der Spec `list-table-pivot-views` (ohne Pivot-Teile) im Browser prüfen: Sortierung, Spalten wählen, Filter in Kacheln und Tabelle, CSV-Export, Zeile öffnet Einzelansicht, schmaler Bildschirm. Verifikation: Ergebnis je Szenario im Apply-Log.
- [x] 6.2 Tastatur: Umschalter, Spaltenköpfe, Filter und Editor per Tab/Enter/Leertaste erreichbar mit zugänglicher Bezeichnung. Verifikation: Tastaturdurchlauf ohne Maus auf Keller und Archiv.
- [x] 6.3 Bundle prüfen: Größe von `ng build` vor und nach dem Umbau im Apply-Log festhalten. Verifikation: Vergleichswerte vorhanden.

## Workflow follow-up

- Nach Umsetzung und Abnahme: `openspec archive replace-devextreme-components` (über den Apply-/Archiv-Workflow, nicht in diesem Planungsschritt).
- Abhängigkeit für das Archivieren: `replace-pivot-with-statistics` vorher archivieren, damit die Pivot-Anforderungen in der Hauptspec nicht doppelt bleiben.
