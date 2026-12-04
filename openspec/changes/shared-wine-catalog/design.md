# Design

## Context

`Wine` (src/WineCellar.Domain/Wine.cs) vereint heute Stammdaten, Bilder und persönliche Angaben und gehört über `OwnerId` genau einem Benutzer. `RackSlot`, `ConsumptionRecord` und `FeedEntry` verweisen auf `Wine.Id`. `Tasting` ist Freitext. Bilder werden über Endpunkte ausgeliefert, die prüfen, ob der Abrufer der Besitzer ist. `FuzzyWineMatcher` sucht bisher nur in den eigenen Daten. Motivation: siehe proposal.md.

## Goals / Non-Goals

**Goals:**
- Klare Trennung zwischen dem Katalogwein (gemeinsam) und dem Kellereintrag (persönlich).
- Möglichst wenig Bruch in Regalen, Archiv und Feed: Diese verweisen weiter auf den Kellereintrag.
- Die Migration läuft verlustfrei und lässt sich wiederholen.

**Non-Goals:**
- Kein Änderungsverlauf und kein Moderations- oder Freigabeprozess für Katalogänderungen. Jeder darf direkt ändern; ein Verlauf kann später folgen.
- Kein nachträgliches Zusammenführen von Dubletten durch den Benutzer (zum Beispiel Tippfehlervarianten nach der Umstellung).
- Keine öffentliche Sicht ohne Anmeldung.

## Decisions

1. **Neue Entität `CatalogWine`, `Wine` bleibt der Kellereintrag.** Alle Stammdaten-, Bild- und Trinkkurvenfelder wandern von `Wine` nach `CatalogWine`. `Wine` behält `Id`, `OwnerId`, `CatalogWineId`, `Quantity`, `PurchasePrice`, `Notes`, `CreatedAt`, `Records` und `Slots`. Dadurch bleiben die Fremdschlüssel von `RackSlot`, `ConsumptionRecord` und `FeedEntry` unverändert.
   *Alternative:* `Wine` zum Katalog machen und einen neuen `CellarEntry` einführen. Verworfen, weil dann alle abhängigen Tabellen umgeschlüsselt werden müssten.

2. **Identitätsschlüssel `NormalizedKey`.** Er besteht aus Weingut, Bezeichnung, Jahrgang und Flaschengröße. Die Texte werden mit der vorhandenen Tokenisierung aus `FuzzyWineMatcher` normalisiert (klein, ohne Akzente, ohne Satzzeichen, Leerzeichen zusammengefasst; Wortreihenfolge bleibt). Ein Unique-Index liegt auf `NormalizedKey`. Die Flaschengröße gehört zum Schlüssel, weil sie laut Vorgabe nur am Katalogwein stehen darf; eine Magnum ist daher ein eigener Katalogwein.
   *Alternative:* Größe am Kellereintrag. Verworfen, weil das der Vorgabe widerspricht.

3. **DTOs bleiben flach.** `WineDto` liefert weiterhin alle Felder, setzt sie aber aus Katalogwein und Kellereintrag zusammen. Beim Speichern schreibt `WineService` die Stammdaten in den Katalogwein und den Rest in den Kellereintrag. Das hält die Änderungen im Angular-Frontend klein. Neu sind `GET /api/catalog/search` (Text oder Barcode) und `POST /api/catalog/{id}/cellar` (in den Keller übernehmen).

4. **Fotosuche nutzt die vorhandene Erkennung.** Die Capture-Analyse liefert Weingut, Name, Jahrgang und Barcode. Damit wird vor der Recherche im Katalog gesucht (Barcode exakt, sonst Schlüssel, sonst unscharfe Textsuche). So entsteht keine eigene Bildähnlichkeitssuche.
   *Alternative:* Embedding- oder Bildvergleich. Verworfen als unnötig aufwendig; kann später folgen.

5. **Etikettenbewertung über Claude.** `ILabelQualityRater` ist in der Application-Schicht definiert und wird in Infrastructure über den vorhandenen Claude-Client umgesetzt, mit einem Vision-Aufruf auf das zugeschnittene Bild. Die Antwort ist JSON mit einer Note von 0 bis 100 und einer Begründung. Zusätzlich gibt es eine deterministische Untergrenze: Bilder unter der Mindestauflösung erhalten höchstens 30 Punkte. Die Note wird an `CatalogWine` gespeichert (`LabelScore`, `BackScore`). Bilder, die verlieren, werden gelöscht; Originalfotos bleiben privat beim Einreicher.

6. **Bildzugriff.** Ein Bild ist für alle angemeldeten Benutzer abrufbar, wenn es als Label-, Back- oder Flaschenbild eines Katalogweins referenziert ist. Alle anderen Bilder bleiben auf den Besitzer beschränkt.

7. **Gemeinsame Stammlisten.** `Country`, `Region`, `RegionAlias` und `GrapeVariety` verlieren die Bedeutung von `OwnerId`: Die Spalte bleibt als „angelegt von“ erhalten, wird aber nicht mehr gefiltert. Die Eindeutigkeitsindizes wechseln von (Owner, Name) auf (Name) bzw. (Parent, Name). Die Zusammenführung nutzt die vorhandene Merge-Logik von `OriginService` und `GrapeService` (Verweise umhängen, Aliase übernehmen) und läuft vor der Zusammenführung der Weine, damit gleiche Weine auch gleiche Herkunft haben.
   *Alternative:* Namen als Text am Katalogwein. Verworfen, weil dann Regionshierarchie, Filter und Zusammenführen auf Weinen nicht mehr wirken.

8. **Verkostung.** `Tasting` bekommt das optionale Feld `CatalogWineId`. Die Freitextfelder bleiben als Momentaufnahme erhalten, damit die Statistik weiter funktioniert. Wird ein Katalogwein gewählt, werden sie aus ihm vorbefüllt.

## Risks / Trade-offs

- [Vandalismus oder Fehlbedienung bei offenen Stammdaten] → Beim Ändern werden die letzte Änderin und der Zeitpunkt gespeichert (`UpdatedBy`, `UpdatedAt`); ein Verlauf kann später folgen.
- [Tippfehler erzeugen trotz Normalisierung Dubletten] → Vor dem Anlegen eines neuen Katalogweins zeigt die Maske ähnliche Treffer der unscharfen Suche an.
- [Bewertung kostet je eingereichtem Etikett einen KI-Aufruf] → Bewertet wird nur, wenn tatsächlich ein Etikett eingereicht wird, nicht beim bloßen Übernehmen aus dem Katalog.
- [Gleichzeitiges Anlegen desselben Weins] → Der Unique-Index fängt das ab; bei einer Verletzung lädt der Service den vorhandenen Katalogwein und verwendet ihn.
- [Die Migration verändert Produktivdaten] → Vorher wird die SQLite-Datei gesichert, und die Migration wird zuerst gegen eine Kopie getestet.

## Migration Plan

1. EF-Migration: Tabelle `CatalogWines` anlegen, `Wines.CatalogWineId` (vorerst nullable) und `Tastings.CatalogWineId` hinzufügen.
2. Ein Datenschritt führt zuerst Länder, Regionen (je Ebene) und Rebsorten aller Benutzer nach normalisiertem Namen zusammen. Danach gruppiert ein idempotenter Datenschritt im Code (wie beim `OriginRenormalizer`) alle `Wines` nach `NormalizedKey`. Je Gruppe entsteht ein Katalogwein. Je Feld gewinnt der Wert aus dem zuletzt geänderten Datensatz, der es gesetzt hat. Rebsorten und Bilder kommen aus demselben gewinnenden Datensatz. Bei mehreren Etiketten werden diese nachträglich bewertet; das beste bleibt. Hat ein Benutzer mehrere Datensätze mit demselben Schlüssel, werden sie zu einem Kellereintrag zusammengelegt (Anzahlen addiert, Slots, Records und Feed umgehängt).
3. Verkostungen werden verknüpft, wo der Schlüssel ohne Flaschengröße genau einen Katalogwein trifft.
4. Zweite Migration: Stammdatenspalten aus `Wines` entfernen und `CatalogWineId` auf NOT NULL setzen.
5. Rückweg: die vor dem Deploy gesicherte Datenbank zurückspielen.

## Open Questions

- Schwelle für den Hinweis „ähnlicher Wein vorhanden“ vor dem Neuanlegen (Startwert: Score ≥ 0,85, anpassbar).
