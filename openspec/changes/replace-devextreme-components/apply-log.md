# Apply-Log: replace-devextreme-components

## 2026-12-01 – Abschluss auf `spec/replace-devextreme-components`

### Tests
- `ng test`: 43 Testdateien, 387 Tests, alle grün (neu: `core/filter-tree.spec.ts` Operatoren/Werteauswahl je Feldtyp,
  `shared/list-table.spec.ts` Komponententest, Formatierungstest in `core/list-model.spec.ts`).
- `ng build`: ohne DevExtreme-Warnungen (einzige Warnung: bestehendes CSS-Budget `rack-detail.css`, unabhängig).

### Bei der Abnahme gefundene und behobene Fehler
- Filter-Editor öffnete leer (NG0950): Baum wurde im Feldinitialisierer aus `fields()` gebaut, bevor Eingaben gesetzt
  waren → `linkedSignal`.
- Filter-Editor zeigte bestehende Bedingungen als erstes Feld/ersten Operator (`[value]` auf `<select>` vor dem
  Rendern der Optionen) → `[selected]` an den Optionen.

### Browser (Dev-Server, echte Daten)
| Szenario | Ergebnis |
|---|---|
| Sortierung | Jahrgang auf/ab, `aria-sort` gesetzt, leere Werte am Ende |
| Spalten wählen | Optionale Spalte ein-/ausgeblendet, bleibt nach Neuladen (`table:cellar`) |
| Spaltenfilter | Werteliste mit Häufigkeit; zwei Werte → „oder“ im Ausdruck und in der Adresse |
| Filter-Editor | Bestehender Filter korrekt geladen, Bedingung ergänzt, übernommen → Adresse aktualisiert |
| Zurück-Navigation | stellt Filter aus der Adresse wieder her |
| Zeilenklick | öffnet Einzelansicht des Weins |
| CSV-Export | per Unit-Test (Formelschutz, BOM, Semikolon); im Browser nicht ausgelöst (Download) |
| Schmaler Bildschirm (375 px) | horizontal scrollbar, Namensspalte bleibt fixiert |
| Seiten | Keller, Archiv, Regale rendern die Tabelle ohne Konsolenfehler |
| Theme hell/dunkel | Zellen folgen `--surface` und Textfarbe |
| Tastatur | Spaltenkopf per Enter sortiert, Filter per Leertaste geöffnet, Fokus in Werteliste; alle Bedienelemente benannt |

### Bundle (`ng build`, Summe aller JS-Dateien)
| Stand | JS gesamt | größte Datei | CSS |
|---|---|---|---|
| vorher (`34180cc`, mit DevExtreme) | 4.958 kB | 1.806 kB | 10,0 kB |
| nachher | 1.927 kB | 544 kB | 10,0 kB |
