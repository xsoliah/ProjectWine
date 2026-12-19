# Design

## Context

Siehe proposal.md – Why. Heute erzeugt die Foto-Erfassung (`photo-capture`, `combined-wine-capture`) sofort einen `CaptureDraft` mit `StoredImage`s und startet die Recherche, die das Tageslimit (`CaptureUsage`) belastet. Die App hat keinen Service Worker und keine Offline-Ablage; `storage.service.ts` speichert nur kleine Schlüssel/Werte (Capacitor Preferences bzw. localStorage). Regale (`Rack`, `RackSlot`) werden nur online geladen. Der Schritt „Einlagern“ (`rack-placement-suggestion`) folgt nach dem Anlegen eines Weins.

## Goals / Non-Goals

**Goals:**
- Eine Aufnahme pro Fach in wenigen Sekunden, komplett offline.
- Keine verlorenen Aufnahmen: lokal dauerhaft bis zum bestätigten Upload.
- Wiederverwendung der bestehenden Entwurfs-Pipeline für die spätere Erfassung.

**Non-Goals:**
- Kein allgemeiner Offline-Modus der App (Kellerliste, Bearbeiten usw. bleiben online).
- Keine Recherche oder Barcode-Datenbankabfrage offline; die lokale Barcode-Erkennung auf dem Foto darf laufen, ist aber nicht erforderlich.
- Kein Erkennen mehrerer Flaschen auf einem Regalfoto (ein Foto = ein Wein).

## Decisions

1. **Eigene Entität `ShelfPhoto` statt `CaptureDraft` mit neuem Status.** Felder: Id, OwnerId, ClientId (Guid vom Gerät, eindeutig je Owner → idempotenter Upload), FrontImageId, BackImageId?, RackId, Liste der Fächer (Reihe/Spalte), BottleCount, CapturedAt, Status (Open, Researching, DraftReady, Done, Failed), DraftId?. Begründung: Drafts sind an Recherche/Limit gekoppelt; eine eigene Entität hält diese Logik unverändert. Alternative „Draft mit Status Parked“ verworfen, weil Listen, Zähler und Worker überall angepasst werden müssten.
2. **Zielfächer am Entwurf.** `CaptureDraft` bekommt optional `ShelfPhotoId`; beim Übernehmen werden die Fächer des Regalfotos verwendet. Belegte Fächer → bestehender Schritt „Einlagern“ für die Restflaschen.
3. **Lokale Ablage im Frontend: IndexedDB** (Web und Capacitor-WebView) für Bilder (Blob, bereits verkleinert wie beim Upload) und Metadaten; kleiner Wrapper ohne neue Abhängigkeit (oder `idb` falls schlank). Alternative Capacitor Filesystem verworfen: zwei Codepfade, IndexedDB läuft in beiden Umgebungen. Beim ersten Start `navigator.storage.persist()` anfragen.
4. **Regal-Cache.** Beim Laden der Regale (online) wird eine kompakte Darstellung (Regale, Größe, belegte Fächer, offene Regalfotos) mit Zeitstempel in IndexedDB abgelegt. Offline nutzt die Fachwahl diesen Stand plus lokale, noch nicht hochgeladene Aufnahmen.
5. **Upload-Warteschlange.** Service im Frontend lauscht auf `online`-Ereignis (Capacitor Network-Plugin nativ, falls vorhanden) und App-Start; sendet sequenziell `POST /api/shelf-photos` (multipart, mit ClientId). Server antwortet bei bekannter ClientId mit dem vorhandenen Eintrag (200) statt neu anzulegen. Lokal gelöscht wird erst nach 2xx. Exponentielles Backoff, manuelle Wiederholung.
6. **Endpunkte:** `GET /api/shelf-photos`, `POST /api/shelf-photos`, `DELETE /api/shelf-photos/{id}`, `POST /api/shelf-photos/research` (Liste von Ids, startet bis zum Limit), `POST /api/shelf-photos/{id}/assign` (wineId oder catalogWineId). Zähler offener Regalfotos in den bestehenden Capture-Counts.
7. **Fachbelegung.** Offene Regalfotos sind keine `Bottle`-Platzierungen; Rack-Belegung und Einlagerungsvorschlag ziehen sie als „reserviert“ zusätzlich heran. So bleibt die Flaschenzählung korrekt, bis der Wein wirklich angelegt ist.
8. **Bildgröße.** Bilder werden vor der lokalen Ablage wie beim heutigen Upload verkleinert; die Barcode-Erkennung (vor dem Verkleinern) läuft lokal mit und speichert einen erkannten Code am Regalfoto mit.

9. **Service Worker für die App-Dateien.** Ohne ihn startet die Web-App ohne Netz gar nicht. `@angular/service-worker` speichert nur die gebauten App-Dateien (keine API-Antworten), aktiv nur im Produktions-Build und nicht in der nativen App (die bringt ihre Dateien mit).
10. **Belegung im Regal per Overlay.** `RackDto` bleibt unverändert; Regalansicht und Schnellerfassung legen die Regalfotos (`GET /api/shelf-photos`) selbst darüber. Der Einlagerungsvorschlag berücksichtigt reservierte Fächer auf dem Server.

## Risks / Trade-offs

- [Browser löscht IndexedDB bei Speicherknappheit (iOS Safari)] → persistenten Speicher anfragen, Zahl nicht hochgeladener Aufnahmen prominent anzeigen, native App bevorzugen.
- [Veralteter Regal-Cache, Fach inzwischen belegt] → Hinweis „Stand von …“, beim Übernehmen erneut prüfen (Fallback „Einlagern“).
- [Doppelte Aufnahmen für dasselbe Fach] → Hinweis bei der Fachwahl; Verwerfen jederzeit möglich.
- [Abmelden mit nicht hochgeladenen Aufnahmen] → Aufnahmen liegen gerätebezogen, nicht benutzerbezogen; meldet sich ein anderer Benutzer an, würden sie in dessen Konto hochgeladen. Für ein privates Gerät akzeptiert.
- [„Einlagern“-Angebot zählt reservierte Fächer als frei] → Das Angebot im Frontend prüft nur die Regal-Zusammenfassung; ist alles außer reservierten Fächern voll, meldet der Vorschlag „nicht genug Platz“.
- [Große Datenmengen beim Upload über Mobilfunk] → Bilder bereits verkleinert; sequentieller Upload.

## Migration Plan

EF-Migration: Tabelle `ShelfPhotos` (+ Fächer als JSON-Spalte oder Kindtabelle), Spalte `ShelfPhotoId` an `CaptureDrafts`. Rein additiv; Rollback durch Entfernen der Migration, bestehende Daten unberührt.
