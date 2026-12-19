## 1. Backend: Merkliste

- [x] 1.1 Entität `WatchlistEntry` (UserId, CatalogWineId, Note, CreatedAt) mit eindeutigem Index (UserId, CatalogWineId), DbSet und EF-Migration
- [x] 1.2 `WatchlistService`: Liste (neueste zuerst, mit Katalogdaten und Etikett), Anlegen (Duplikat → Konflikt), Notiz ändern, Entfernen; nur eigene Einträge
- [x] 1.3 `WatchlistEndpoints`: `GET/POST watchlist`, `PATCH/DELETE watchlist/{id}` registrieren
- [x] 1.4 `CatalogMerger` hängt Merklisteneinträge um (Duplikate zusammenlegen); `AccountCleanupService` löscht die Merkliste
- [x] 1.5 Tests: Anlegen/Duplikat/Entfernen, fremde Einträge → nicht gefunden, Merge, Kontolöschung

## 2. Backend: Erfassungsziel Merkliste

- [x] 2.1 `CaptureTarget.Watchlist` ergänzen; Start ohne Flaschenanzahl wie bei Verkostung
- [x] 2.2 Übernehmen eines Merkliste-Entwurfs: Katalogwein finden oder anlegen, Merklisteneintrag anlegen, Entwurf als übernommen markieren, kein Kellereintrag
- [x] 2.3 Tests für Start und Übernehmen mit Ziel Merkliste (Kontingent wie Keller-Entwurf)

## 3. Frontend: Bausteine

- [x] 3.1 API-Client und Modelle für Merkliste; `CaptureTarget` um `Watchlist` erweitern
- [x] 3.2 `app-catalog-search`: Output `picked` (Katalogwein auswählen ohne Einlagern), `taken` für `/wines/new` unverändert
- [x] 3.3 `tasting-edit`: Query-Parameter `catalogWine` lädt den Katalogwein und belegt die Maske vor
- [x] 3.4 `/wines/new`: Query-Parameter `barcode` belegt das Formular vor (für „Einlagern“ ohne Treffer)

## 4. Frontend: Hinzufügen-Ablauf

- [x] 4.1 Seite `pages/add-wine` mit Zustand *Suche* (Text, Barcode scannen/eingeben, Etikettfoto mit Katalogabgleich) und Route `add` unter `authGuard`
- [x] 4.2 Zustand *Treffer*: Weinkarte, „Anderer Wein“, Zweck-Knöpfe Einlagern/Verkosten/Merken
- [x] 4.3 Einlagern: Flaschenanzahl, `catalog/{id}/cellar`, danach `app-placement-step`
- [x] 4.4 Verkosten: nach `/tastings/new?catalogWine=<id>`; Merken: `POST watchlist` mit Bestätigung bzw. „schon gemerkt“
- [x] 4.5 Ohne Treffer: Einlagern → `/wines/new` (Barcode) bzw. Foto-Entwurf Keller; Verkosten → Verkostungsmaske bzw. Foto-Entwurf Verkostung; Merken → Kurzformular bzw. Foto-Entwurf Merkliste (Recherche erst nach Zweckwahl)
- [x] 4.6 Tab „Hinzufügen“ auf `/add` umstellen, `mobileTab()` um `/add` ergänzen

## 5. Frontend: Merkliste und Entwürfe

- [x] 5.1 Seite `pages/watchlist` (Liste mit Etikett, Daten, Notiz bearbeiten, Entfernen, Einlagern, Verkosten; leerer Zustand mit Link zu `/add`), Route `watchlist`
- [x] 5.2 Eintrag „Merkliste“ in „Mehr“ (Gruppe Keller) und in der Desktop-Seitenleiste nach „Archiv“; `section()`/`mobileTab()` anpassen
- [x] 5.3 `draft-review` und Entwurfsliste: Ziel „Merkliste“ kennzeichnen, prüfen ohne Flaschenanzahl, „Merken“ übernimmt

## 6. Prüfung

- [x] 6.1 `dotnet test`, `ng build` und `ng test` grün
- [x] 6.2 Browser 375 px: Barcode-Treffer → je Zweck einmal durchspielen; Textsuche ohne Treffer → Merken von Hand; Merkliste: Notiz, Einlagern, Verkosten, Entfernen
- [x] 6.3 Browser 1440 px: Seitenleiste mit „Merkliste“, `/wines/new` und Verkostungsmaske unverändert nutzbar
