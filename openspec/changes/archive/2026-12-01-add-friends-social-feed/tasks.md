# Tasks

## 1. Profil und Datenmodell

- [x] 1.1 Domain: `UserProfile` (Anzeigename-Validierung 3–30 Zeichen, Normalisierung, Schalter `ShareActivity`/`ShareCellar`), `Friendship` (Status, `PairKey`) und `FeedEvent` mit Enum `FeedEventKind` (inkl. `Tasted`, Feld `TastingId`); Unit-Tests für Namensregeln und Paarschlüssel laufen grün
- [x] 1.2 `IAppDbContext`/`AppDbContext` um die drei Entitäten erweitern (Unique-Index Anzeigename und `PairKey`, Index `(OwnerId, CreatedAt)`, FKs ohne Mehrfach-Cascade) und Migration `AddSocialFeatures` erzeugen; Migration lässt sich auf einer leeren und einer bestehenden Datenbank anwenden
- [x] 1.3 `ProfileService`: Profil lazy anlegen (Standardname aus E-Mail ohne Offenlegung, Kollisionen auflösen), Anzeigename ändern, Datenschutz-Schalter setzen; Specs-Szenarien „Erster Aufruf“, „Name vergeben“, „Ungültiger Name“ grün
- [x] 1.4 Endpunkte `GET/PUT /api/profile` und `GET /api/users/search?q=` (Mindestlänge 2, max. 20, ohne eigenen Nutzer, Beziehungsstatus); Integrationstest inkl. „keine E-Mail-Suche“ grün
- [x] 1.5 Nutzer-Löschpfad prüfen und Freundschaften/Profil/Aktivitäten mitlöschen; Test „Konto gelöscht“ grün

## 2. Freundschaften

- [x] 2.1 `FriendService`: Anfrage senden (inkl. gegenseitige Anfrage → Freunde, Selbstanfrage und Doppelanfrage ablehnen), annehmen, ablehnen, zurückziehen, Freund entfernen, Listen (Freunde alphabetisch, erhaltene und gesendete Anfragen); alle Szenarien aus `friend-connections` als Specs-Features grün
- [x] 2.2 Zentralen `IFriendAccess` (`RequireFriendAsync`, `RequireCellarAccessAsync`) implementieren und registrieren; Tests „Fremder“, „offene Anfrage“, „Freundschaft beendet“ liefern 404
- [x] 2.3 Endpunkte `/api/friends` (Liste), `/api/friends/requests`, `POST /api/friends/requests`, `POST …/{id}/accept`, `DELETE …/{id}` usw.; OpenAPI-Dokument in Entwicklung enthält sie und Integrationstests sind grün

## 3. Aktivitäten und Feed

- [x] 3.1 `FeedPublisher` mit Momentaufnahme des Weins (Name, Erzeuger, Jahrgang, Typ, Herkunft, Etikett) ohne Preis/Gegenpartei/Notizen; Unit-Test prüft, dass diese Felder nicht im Ereignis vorkommen
- [x] 3.2 Hooks in `WineService` (Anlegen, Flaschen hinzufügen, Verbrauchen), `CaptureService` (Neuanlage/Zuordnung) und `RackService` (Verbrauch aus dem Regal) in derselben Speicher-Transaktion; je ein Specs-Szenario pro Pfad sowie „Korrekturen erzeugen nichts“ grün
- [x] 3.2a Hook in `TastingService` (Anlegen inkl. Übernahme aus Foto-Entwurf, Ändern gleicht die Aktivität an, Löschen entfernt sie; nur Weingut, Bezeichnung, Jahrgang, Weinart, Bewertung, `CreatedAt = TastedAt`); Szenarien „Wein verkostet“, „Bewertung nachträglich geändert“, „Verkostung gelöscht“ und „Keller unverändert“ grün
- [x] 3.3 `ArchiveService.DeleteAsync` entfernt die zugehörige Aktivität; Szenario „Archiveintrag rückgängig“ grün
- [x] 3.4 `FeedService` mit Keyset-Paginierung (20 je Seite), Filter auf akzeptierte Freunde und `ShareActivity`, ohne eigene Aktivitäten; Endpunkt `GET /api/feed`; Specs „Mehrere Freunde“, „Nachladen 45 Einträge“, „Nur Freunde“, „Teilen aus“, „Frühere Aktivitäten“ grün

## 4. Freundes-Keller (Backend)

- [x] 4.1 `FriendCellarService` und schlanke, schreibgeschützte DTOs (Profil, Keller, Regal-Gitter, Weine mit Bestand > 0, Wein-Detail ohne Preis/Notizen/Archiv); Endpunkte `GET /api/users/{id}` (abgestuft für Nicht-Freunde/Freunde/selbst), `/api/friends/{id}/cellar`, `/racks/{rackId}`, `/wines`, `/wines/{wineId}`
- [x] 4.2 Bildabruf `/api/friends/{id}/wines/{wineId}/images/{label|back|bottle}` mit Freundschafts- und Eigentumsprüfung; Test, dass fremde Bild-IDs über den bestehenden Abruf weiterhin nicht erreichbar sind
- [x] 4.3 Zugriffs-Specs für alle Endpunkte (Fremder, Anfrage offen, Freundschaft beendet, `ShareCellar` aus, andere `OwnerId`/Rack/Wein-IDs in der URL) und „nur GET“ grün

## 5. Web: Freunde, Feed und Profil

- [x] 5.1 API-Client/Modelle (`friends`, `feed`, `users`) im Angular-Core mit Unit-Tests der Mapper und des Cursors; `ng test` für die neuen Dateien grün
- [x] 5.2 Seite „Freunde“ (`/friends`): Suche mit Debounce und Mindestlänge, Aktionen je Beziehungsstatus, erhaltene/gesendete Anfragen, Freundesliste mit Entfernen-Rückfrage (vorhandene Confirm-Komponente); Bedienung im Browser verifiziert
- [x] 5.3 Seite „Feed“ (`/feed`): Einträge mit Freund, Art (inkl. „verkostet“, ohne Flaschenzahl und Etikettenbild), Wein, Flaschenzahl, Bewertung (Sterne-Komponente) und relativer Zeit, „Mehr laden“, Leerzustand mit Link zur Suche; im Browser verifiziert (Desktop und Mobil)
- [x] 5.4 Nutzerprofil (`/users/:id`): abgestufte Ansicht; Freund mit Kellerraum zeigt 3D-Raum, ohne Raum die Regale, ohne Regale die Weinliste; Wein-Detail ohne Preis/Notizen; komplett ohne Bearbeiten-Aktionen
- [x] 5.5 Lesemodus-Eingabe für `cellar-room-3d`, `rack-3d` und Wein-Ansicht (keine Drag-/Änderungs-Events); Komponententests prüfen, dass im Lesemodus nichts gefeuert wird
- [x] 5.6 Einstellungen: Anzeigename ändern und Schalter „Aktivitäten teilen“/„Keller für Freunde sichtbar“; Fehlermeldung bei vergebenem Namen sichtbar
- [x] 5.7 Routen `/friends`, `/feed`, `/users/:id` (Auth-Guard) und Navigationseinträge in Desktop- und Mobilnavigation; Prüfung, dass die Navigation auf kleinen Bildschirmen nicht überläuft

## 6. Integration

- [x] 6.1 Ende-zu-Ende-Durchlauf mit zwei Testnutzern im Browser: suchen → Anfrage → annehmen → einer scannt/trinkt/verschenkt/verkauft/verkostet → Aktivitäten im Feed des anderen → Profil mit Keller ansehen → Freundschaft beenden; alle Specs-Projekte (`dotnet test`) und `ng test`/Build grün
- [x] 6.2 README/Hinweise zur neuen Funktion und zur Datenschutz-Einstellung ergänzen; Dokumentation beschreibt, was Freunde sehen und was nicht
