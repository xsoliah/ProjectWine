# Tasks

## 1. Domain und Datenmodell

- [ ] 1.1 `CatalogWine` mit allen Stammdaten-, Bild-, Trinkkurven- und Score-Feldern, `NormalizedKey`, `UpdatedBy` und `UpdatedAt` anlegen; Validierung aus `Wine.EnsureValid` dorthin verschieben; Unit-Tests für Validierung und Schlüsselbildung (Groß-/Kleinschreibung, Akzente, Satzzeichen) grün
- [ ] 1.2 `Wine` auf den Kellereintrag reduzieren (Verweis `CatalogWineId`, Anzahl, Preis, Notizen, Slots, Records); vorhandene Domain-Tests anpassen und grün
- [ ] 1.3 `Tasting.CatalogWineId` (optional) ergänzen; Tests für die Verkostung grün
- [ ] 1.4 `AppDbContext` konfigurieren (Unique-Index auf `NormalizedKey`, Unique-Index auf (`OwnerId`, `CatalogWineId`)) und die erste EF-Migration erzeugen; `dotnet ef migrations list` zeigt sie

## 2. Migration bestehender Daten

- [ ] 2.0 Länder, Regionen, Aliase und Rebsorten global machen (Besitzerfilter aus OriginService, OriginResolver, GrapeService, Capture, Statistik und Tasting entfernen; neue Unique-Indizes) und vorhandene gleichnamige Einträge zusammenführen; Gherkin-Szenarien für „Herkunft ist gemeinsam“, „Rebsorten sind gemeinsam“ und das Zusammenführen grün

- [ ] 2.1 Idempotenten Zusammenführungsschritt umsetzen (Gruppieren, Gewinner je Feld, Kellereinträge je Benutzer zusammenlegen, Slots, Records und Feed umhängen); Integrationstest mit zwei Benutzern und doppelten Weinen prüft Anzahlen, Slots und Archiv
- [ ] 2.2 Verkostungen eindeutig verknüpfen; Test für die Fälle eindeutig, kein Treffer und mehrdeutig
- [ ] 2.3 Zweite Migration entfernt die alten Spalten und setzt `CatalogWineId` auf NOT NULL; Lauf gegen eine Kopie der Entwicklungsdatenbank ist erfolgreich und die App startet

## 3. Application und API

- [ ] 3.1 `WineService` auf Katalog und Keller umstellen (Anlegen sucht den Katalogwein per Schlüssel oder legt ihn an, Stammdaten-Updates gehen an den Katalogwein, Ablehnung bei Dublette); Service-Tests grün
- [ ] 3.2 Katalogsuche (Text unscharf, Barcode exakt, eigene Weine zuerst) und die Endpunkte `GET /api/catalog/search` und `POST /api/catalog/{id}/cellar`; API-Tests grün
- [ ] 3.3 `CaptureService`: vor der Recherche im Katalog suchen und den Treffer anbieten; nach der Recherche keinen doppelten Katalogwein anlegen; Tests grün
- [ ] 3.4 Bild-Endpunkte: Katalogbilder für alle Angemeldeten, sonst nur für den Besitzer; Tests für fremdes Original, fremdes Katalogetikett und Abruf ohne Anmeldung
- [ ] 3.5 `DrinkingCurveService`, `BottleShapeService`, `BackImageService`, `FriendCellarService`, Statistik und Pairing auf den Katalogwein umstellen; die gesamte Testsuite (`dotnet test`) ist grün

## 4. Etikettenbewertung

- [ ] 4.1 `ILabelQualityRater` und die Claude-Umsetzung (Vision-Aufruf, JSON-Note, Auflösungsgrenze); Tests des Response-Readers mit Beispielantworten
- [ ] 4.2 `LabelImageService`/`BackImageService`: eingereichtes Etikett bewerten, nur bei höherer Note ersetzen, Verlierer löschen, Rückfall bei Ausfall des Modells; Tests mit einem Fake-Rater für ersetzen, verwerfen und Ausfall
- [ ] 4.3 Nachbewertung der migrierten Etiketten im Zusammenführungsschritt; Test mit zwei Etiketten, das bessere bleibt

## 5. Web-Frontend

- [ ] 5.1 Wein hinzufügen: Katalogsuche (Text, Barcode, Foto) vor der Recherche, „In den Keller übernehmen“ ohne Foto, Hinweis auf ähnliche Weine vor dem Neuanlegen; im Browser durchgespielt
- [ ] 5.2 Weinformular: Stammdaten gelten für alle Besitzer (Hinweis im Formular), persönliche Felder getrennt; Meldung bei Dublette; im Browser geprüft
- [ ] 5.3 Etikett einreichen: Meldung „besseres Etikett vorhanden“ bzw. „dein Etikett wird jetzt verwendet“; im Browser geprüft
- [ ] 5.4 Verkostung: Katalogweine in der Suche, Verweis speichern, Etikett im Eintrag anzeigen; im Browser geprüft

## 6. Integration

- [ ] 6.1 End-to-End mit zwei Testbenutzern: gleicher Wein, ein Katalogwein, Etikettentausch, Verkostung mit Verweis, Freundesansicht unverändert; im Browser vorgeführt

## Workflow follow-up

- Umsetzung auf eigenem Branch im eigenen Worktree; testbereiten Stand im Browser zeigen, dann mergen und aufräumen.
- Change nach der Abnahme archivieren.
