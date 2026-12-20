# Proposal

## Why

Jeder neue Benutzer startet mit einem leeren Katalog und leeren Listen für Länder, Regionen und Rebsorten und muss selbst bekannte Weine wie „Sassicaia“ oder „Château Margaux“ von Hand oder per Foto-Recherche erfassen. Das ist mühsam und kostet Recherche-Kontingent. Ein mitgelieferter Grundbestand bekannter Weine mit Etikett macht das Hinzufügen zu einer Suche statt einer Erfassung.

## What Changes

- Eine versionierte Datenmigration legt beim Update einmalig Stammdaten an: bekannte Weinländer und Weinregionen (mit Unterregionen und gängigen Aliasen wie „Italy“, „Tuscany“), gängige Rebsorten und rund 150 bekannte Weine als Katalogweine.
- Jeder Seed-Wein erhält Weingut, Bezeichnung, Referenzjahrgang, Art, Herkunft, Rebsorten, Flaschengröße, Trinkfenster und ein Vorderetikett im Standardformat (900 × 1200, JPEG).
- Etikettenbilder stammen aus echten Fotos aus dem Netz. Sie werden **nicht** bei der Migration geladen, sondern vorab per Entwicklungswerkzeug beschafft, in das Standardformat gebracht und samt Quelle und Lizenz in einem Manifest im Repository abgelegt; die Migration bettet nur diese fertigen Bilder ein. Weine ohne lizenzrechtlich verwendbares Bild bleiben zunächst ohne Etikett.
- Die Migration ist idempotent und fasst vorhandene Benutzerdaten nie an: gleiche Länder, Regionen, Rebsorten und Katalogweine werden wiederverwendet, nicht dupliziert oder überschrieben.
- Seed-Etiketten haben eine niedrige Qualitätswertung, sodass jedes bessere Etikett eines Benutzers sie ersetzt.

## Capabilities

### New Capabilities
- `wine-master-data-seed`: Einmaliger, idempotenter Import eines kuratierten Grundbestands (Länder, Regionen, Rebsorten, Katalogweine mit Etikett) und seine Schutzregeln gegenüber vorhandenen Daten.

### Modified Capabilities
- `wine-catalog`: Katalogweine können aus dem Grundbestand stammen; sie sind wie alle anderen sichtbar, suchbar und bearbeitbar.
- `wine-origins`: Der Grundbestand wird mit Aliasen mitgeliefert und gilt für alle Benutzer.
- `grape-varieties`: Gängige Rebsorten sind ab dem ersten Start vorhanden.

## Impact

- Neu: Seed-Manifest und Etikettenbilder im Repository (Größe ca. 150 × 100–200 KB), Seeder in der Infrastruktur, EF-Migration für die Seed-Versionsverwaltung, Entwicklungswerkzeug zum Beschaffen der Bilder.
- Betroffen: Datenbankinitialisierung (`InitializeDatabaseAsync`), Katalog-Schlüsselbildung (`CatalogKey`), Bildspeicher (`StoredImage`), Etikettenwertung (`LabelQuality`).
- Rechtlich: Etikettenfotos sind urheberrechtlich geschützt; es dürfen nur Bilder mit passender Lizenz (z. B. Wikimedia Commons) eingebettet werden, Quelle und Lizenz sind im Manifest festzuhalten.
- Keine API-Änderung, keine Änderung der Oberfläche.
