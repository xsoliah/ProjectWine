# Tasks

## 1. Backend: Domäne und Datenbank

- [x] 1.1 Entität `ShelfPhoto` (inkl. ClientId, Fächer, Status, Barcode?, DraftId?) in `WineCellar.Domain` anlegen
- [x] 1.2 `CaptureDraft.ShelfPhotoId` ergänzen
- [x] 1.3 DbContext-Konfiguration (eindeutiger Index OwnerId+ClientId) und EF-Migration erstellen

## 2. Backend: Services und Endpunkte

- [x] 2.1 `ShelfPhotoService`: Hochladen (idempotent über ClientId, kein Kontingent), Auflisten, Verwerfen (Bilder löschen, Fächer frei)
- [x] 2.2 Recherche starten für mehrere Regalfotos bis zum Tageslimit; Entwurf mit Fotos, Anzahl, Barcode und ShelfPhotoId erzeugen; Status nachführen
- [x] 2.3 Zuordnen zu eigenem Wein oder Katalogwein ohne Recherche, inkl. Einlagern in die Fächer
- [x] 2.4 Entwurf übernehmen: Fächer des Regalfotos verwenden, belegte Fächer melden, Regalfoto auf erledigt setzen
- [x] 2.5 Rack-Belegung und Einlagerungsvorschlag berücksichtigen offene Regalfotos als reserviert
- [x] 2.6 Minimal-API-Endpunkte unter `/api/shelf-photos` und Zähler in den Capture-Counts
- [x] 2.7 Reqnroll-Features (Deutsch) für Upload-Idempotenz, Kontingent, Tageslimit-Teilstart, Zuordnen, Übernehmen ins Fach, belegtes Fach, Verwerfen, Privatsphäre, Vorschlag meidet reservierte Fächer

## 3. Frontend: Offline-Grundlagen

- [ ] 3.1 IndexedDB-Ablage für Aufnahmen (Blobs + Metadaten) mit `navigator.storage.persist()`
- [ ] 3.2 Regal-Cache: beim Online-Laden der Regale speichern, mit Zeitstempel lesen
- [ ] 3.3 Verbindungserkennung und Upload-Warteschlange (sequentiell, Backoff, Löschen erst nach 2xx, manuelles Wiederholen)
- [ ] 3.4 Unit-Tests für Warteschlange und Ablage

## 4. Frontend: Schnellerfassung

- [ ] 4.1 Seite „Regal fotografieren“ mit Regal-/Fachwahl (Kennzeichnung belegt/Foto vorhanden, Hinweis), Foto vorne/hinten, Anzahl, Speichern
- [ ] 4.2 Nächstes freies Fach vorauswählen; Belegung mehrerer Fächer bei Anzahl > 1
- [ ] 4.3 Lokale Barcode-Erkennung auf den Fotos wiederverwenden und mitspeichern
- [ ] 4.4 Hinweis, wenn offline noch keine Regaldaten vorhanden sind; Anzeige „Stand von …“
- [ ] 4.5 Einstieg unter „Hinzufügen“

## 5. Frontend: Nachbearbeitung

- [ ] 5.1 Liste „Regalfotos“ im Keller neben den Entwürfen mit Zähler, Status und lokalen Einträgen
- [ ] 5.2 Aktionen: Recherche starten (einzeln/Mehrfachauswahl), Wein zuordnen, Verwerfen mit Rückfrage
- [ ] 5.3 Entwurfsübernahme: Einlagern ins Fach bzw. Meldung und Schritt „Einlagern“ bei belegtem Fach
- [ ] 5.4 Regalraster: Fächer „Foto, noch nicht erfasst“ markieren, Antippen zeigt Foto und öffnet Eintrag

## 6. Verifikation

- [ ] 6.1 `dotnet test` und `npm test` grün
- [ ] 6.2 Im Browser mit DevTools-Offline: Aufnahmen offline machen, Reload, online gehen, Upload und Nachbearbeitung prüfen
