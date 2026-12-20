## Context

Katalog, Länder/Regionen/Aliase und Rebsorten sind gemeinsame Daten aller Benutzer (`CatalogWine`, `Country`, `Region`, `OriginAlias`, `GrapeVariety`; `OwnerId` ist nur informativ). Bilder liegen als Blobs in `StoredImage`; Katalogetiketten sind für alle sichtbar. Die Datenbank wird beim Start per `InitializeDatabaseAsync` migriert, danach laufen `OriginRenormalizer` und `CatalogMerger`. Die Eindeutigkeit der Katalogweine regelt `CatalogKey.Of(...)`, die der Herkunft `OriginName.Fold`.

## Goals / Non-Goals

**Goals:** ein kuratierter, reproduzierbarer Grundbestand (~150 Weine, ~60 Regionen, gängige Rebsorten) mit Etiketten; sicher gegenüber vorhandenen Daten; wiederholbar ohne Duplikate.

**Non-Goals:** Vollständigkeit; mehrere Jahrgänge je Wein; Bewertungen, Trinkkurven oder Flaschenmaße (Flaschenform bleibt automatisch); Pflege des Bestands über die Oberfläche; automatisches Nachladen von Etiketten zur Laufzeit.

## Decisions

**Versionierter Seeder statt reiner EF-Datenmigration.** Die Daten müssen gegen vorhandene Länder, Regionen, Rebsorten und Katalogweine nach Faltungsregeln abgeglichen werden; das ist mit `migrationBuilder.InsertData` nicht sauber lösbar. Daher: eine echte EF-Migration `AddSeedHistory` legt nur die Tabelle `SeedHistory` (Name, Version, Zeitpunkt) an; ein `MasterDataSeeder` in der Infrastruktur läuft in `InitializeDatabaseAsync` direkt nach `MigrateAsync`, prüft die Version und spielt den Bestand in **einer Transaktion** ein. Für den Benutzer fühlt sich das wie eine Migration an (einmalig beim Update). Alternative „Seeder ohne Tabelle, rein idempotent“ wurde verworfen, weil dann jeder Start den Bestand abgleichen müsste und vom Benutzer gelöschte Seed-Daten wiederkehren würden. Spätere Erweiterungen erhöhen nur die Version.

**Datenquelle als eingebettete Ressourcen.** `masterdata/seed.v1.json` (Länder mit Regionenbaum und Aliasen, Rebsorten, Weine) und `masterdata/labels/<id>.jpg` sind Embedded Resources der Infrastruktur. Weine referenzieren Land/Region/Rebsorten über stabile Schlüsselnamen aus derselben Datei. Dadurch braucht die Migration weder Netz noch Dateizugriff.

**Abgleich vor dem Anlegen.** Länder, Regionen (je Land, über Name *und* Alias, gefaltet), Rebsorten (`OriginName.Normalize`) und Katalogweine (über `CatalogKey.Of`) werden zuerst gesucht und nur bei Fehlen angelegt. Vorhandene Datensätze werden nie überschrieben; bei bereits vorhandenen Katalogweinen werden nur leere Felder (Art-unabhängig: Trinkfenster, Rebsorten, Herkunft, Etikett) ergänzt. Seed-Datensätze erhalten die `OwnerId` eines reservierten Systembenutzers `system` (Bilder ebenso; sie sind über die Katalogsichtbarkeit für alle lesbar).

**Etiketten vorab beschaffen, nicht bei der Migration.** Ein Entwicklungswerkzeug (`tools/seed-labels`, nicht Teil der ausgelieferten App) lädt je Wein ein Foto aus Wikimedia Commons (API liefert Urheber und Lizenz), lässt es durch die bestehende Etikettenextraktion (`SkiaLabelImageExtractor`, Ecken erkennen, entzerren, 900 × 1200 JPEG) laufen und schreibt Bild plus Manifesteintrag (`source`, `author`, `license`, `url`) ins Repository. Nur Lizenzen, die Weitergabe erlauben (CC0, CC-BY, CC-BY-SA, gemeinfrei), werden akzeptiert; fehlt ein Treffer, bleibt der Wein ohne Etikett und das Werkzeug listet ihn. Eine Quellen-/Lizenzdatei (`ATTRIBUTION.md`) wird aus dem Manifest erzeugt, damit Namensnennungen erfüllt sind. Der Benutzer hat „echte Fotos aus dem Netz“ gewählt; die Beschränkung auf freie Lizenzen ist die Bedingung, unter der das vertretbar ist. Beliebige Shop-/Herstellerbilder werden nicht übernommen.

**Niedrige Qualitätswertung.** Seed-Etiketten bekommen `LabelScore` = 40 (feste Konstante unter `LabelQuality`), wodurch `LabelQuality.Replaces` jedes bessere Benutzeretikett durchlässt. Der Claude-Rater wird für den Seed nicht benötigt, das Einspielen bleibt offline.

**Kein Seed für Kellereinträge, Barcodes, Flaschenmaße.** Barcodes sind ungeprüft und würden die Barcodesuche verfälschen; die Flaschenform wird automatisch bestimmt.

**Inhalt kuratiert, nicht generiert.** Als Nachschlagequelle für Fakten (Region, Rebsorten, Trinkfenster) dient u. a. Gute-Weine.de (Lobenberg); von dort werden nur Fakten übernommen, keine Bilder oder Texte, da die Produktfotos urheberrechtlich geschützt sind und keine Erlaubnis vorliegt. Auswahl ~150 Weine aus Bordeaux, Burgund, Rhône, Champagne, Loire, Elsass, Toskana, Piemont, Veneto, Spanien, Portugal, Deutschland, Österreich, USA, Australien, Chile, Argentinien, Südafrika, Neuseeland u. a., je ein Referenzjahrgang. Angaben (Rebsorten, Region, Trinkfenster) werden vor dem Einchecken stichprobenartig geprüft; der Bestand ist eine Starthilfe, kein Faktenarchiv, und alle Daten bleiben für Benutzer korrigierbar.

## Risks / Trade-offs

- **Urheberrecht der Etiketten** → Beschränkung auf frei lizenzierte Bilder samt Manifest und Attribution; ggf. kommen weniger als 150 Etiketten zustande (Weine ohne Bild bleiben im Bestand).
- **Repository-/Datenbankgröße** (~15–30 MB Bilder) → Etiketten komprimiert (JPEG, ~100–200 KB); Bilder nur bei Bedarf einlesen.
- **Falsche Grunddaten** → Prüfung im Review; Benutzer können Stammdaten ändern (`wine-catalog`).
- **Kollision mit Benutzerdaten** (Wein mit leicht abweichendem Namen wird doppelt) → Abgleich nach `CatalogKey`; Fuzzy-Treffer werden bewusst nicht automatisch zusammengeführt, der Benutzer kann Dubletten selbst beheben.
- **Abbruch mitten im Import** → eine Transaktion, Version erst am Ende vermerkt.
- **Systembenutzer `system`** existiert nicht als echter Benutzer → keine Verknüpfung auf `AppUser`; zu klären im Apply, ob Fremdschlüssel auf `OwnerId` bestehen (laut Modell nur Textspalte).

## Migration Plan

1. EF-Migration `AddSeedHistory` mit der Tabelle `SeedHistory`.
2. Seeder und Ressourcen bauen, Tests gegen leere und gefüllte Datenbank.
3. Beim ersten Start nach dem Update spielt `InitializeDatabaseAsync` Version 1 ein.
4. Rückbau: Die Tabelle und die Seed-Datensätze (`OwnerId = 'system'`, ohne Kellereintrag) lassen sich per Skript entfernen; Benutzerdaten bleiben unberührt.

## Open Questions

- Soll der Seed über einen Admin-Befehl später erweiterbar sein (Version 2)? Vorerst nein: nur über neue Version in einem späteren Change.
