## 1. Datenmodell und Migration

- [x] 1.1 Entität `SeedHistory` (Name, Version, AppliedAt) in Domain/Infrastruktur und `AppDbContext` anlegen; EF-Migration `AddSeedHistory` erzeugen
- [x] 1.2 Konstante `SeedLabelScore` (40) bei `LabelQuality` ergänzen und prüfen, dass `Replaces` jedes bessere Etikett durchlässt

## 2. Seed-Bestand kuratieren

- [x] 2.1 `masterdata/seed.v1.json` anlegen: Länder, Regionenbaum (~60 Regionen, z. B. Italien › Toskana › Bolgheri), Aliase (u. a. „Italy“, „Tuscany“), gängige Rebsorten
- [x] 2.2 ~150 Weine ergänzen (Weingut, Bezeichnung, Referenzjahrgang, Art, 0,75 l, Region, Rebsorten mit Reihenfolge, Trinkfenster)
- [ ] 2.3 Daten stichprobenartig auf Richtigkeit prüfen (Region, Rebsorten, Art, Jahrgang) und doppelte Schlüssel per Test ausschließen

## 3. Etiketten beschaffen

- [x] 3.1 Entwicklungswerkzeug `tools/seed-labels`: je Wein Bild aus Wikimedia Commons suchen, nur freie Lizenzen akzeptieren, Urheber/Lizenz/URL erfassen
- [ ] 3.2 Bild durch die bestehende Etikettenextraktion in 900 × 1200 JPEG bringen; Treffer prüfen und fehlerhafte Zuschnitte manuell korrigieren — zurückgestellt: Bestand wird ohne Etiketten eingespielt, Etiketten kommen von den Benutzern
- [ ] 3.3 Bilder unter `masterdata/labels/` und Quellenangaben im Manifest ablegen; `ATTRIBUTION.md` erzeugen; Weine ohne Bild auflisten — zurückgestellt (s. 3.2)
- [x] 3.4 Bilder und `seed.v1.json` als Embedded Resources der Infrastruktur einbinden

## 4. Seeder

- [x] 4.1 `MasterDataSeeder` mit Versionsprüfung über `SeedHistory` und einer Transaktion für den gesamten Import
- [x] 4.2 Länder/Regionen/Aliase abgleichen (gefaltet, über Name und Alias) und nur Fehlendes anlegen
- [x] 4.3 Rebsorten abgleichen; Katalogweine über `CatalogKey` abgleichen, nur leere Felder und fehlendes Etikett ergänzen
- [x] 4.4 Etiketten als `StoredImage` (Besitzer `system`) mit `LabelScore` aus 1.2 anlegen
- [x] 4.5 Seeder in `InitializeDatabaseAsync` nach `MigrateAsync` und vor `CatalogMerger` einhängen

## 5. Tests

- [x] 5.1 Leere Datenbank: Bestand vollständig, Herkunft und Rebsorten korrekt verknüpft, Version vermerkt
- [x] 5.2 Zweiter Lauf ändert nichts
- [x] 5.3 Bestehende Länder/Regionen/Rebsorten/Weine (auch abweichend geschrieben, umbenannt) bleiben unangetastet, nichts wird dupliziert
- [x] 5.4 Vorhandener Wein ohne Etikett erhält Seed-Etikett; vorhandenes Etikett bleibt
- [x] 5.5 Abbruch mitten im Import hinterlässt keine Daten und keine Version
- [x] 5.6 Besseres Benutzeretikett ersetzt Seed-Etikett; Katalogsuche findet Seed-Wein; Weine ohne Bild funktionieren

## 6. Abschluss

- [x] 6.1 README um Hinweis zum Grundbestand und zum Etiketten-Werkzeug ergänzen
- [ ] 6.2 Frisch gestartete App im Browser prüfen: Suche „sassicaia“, Etikettenanzeige, Herkunftsauswahl
