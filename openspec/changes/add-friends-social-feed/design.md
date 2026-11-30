# Design

## Context

Siehe proposal.md – Why. Ist-Zustand:

- Identity (`AppUser : IdentityUser`) ohne Anzeigenamen; Anmeldung per E-Mail.
- Alle Dienste filtern über `ICurrentUser.UserId` auf `OwnerId` (Wine, Rack, RackSlot, CellarRoom, StoredImage, ConsumptionRecord). Es gibt keine nutzerübergreifende Lesemöglichkeit; Bilder werden ebenfalls nach Besitzer ausgeliefert.
- Voraussetzung: `add-tasting-book` ist umgesetzt (Entität `Tasting`, `TastingService`).
- Verbrauch läuft über `Wine.Consume(...)` (aufgerufen aus `WineService` und `RackService`), Einlagern über `WineService.CreateAsync`/`AddBottlesAsync` und `CaptureService` (neuer Wein oder `AddToWineId`). Rückgängig: `ArchiveService.DeleteAsync`.
- Die Web-App hat bereits 3D-Komponenten für Kellerraum, Regal und Flasche (`cellar-room-3d`, `rack-3d`, `bottle-3d`), die bisher mit den eigenen Daten und Bearbeitungsmodus arbeiten.

## Goals / Non-Goals

**Goals:**
- Nutzerübergreifender Lesezugriff ausschließlich für bestätigte Freunde, an genau einer Stelle durchgesetzt.
- Aktivitäten ohne Änderung der Außensicht bestehender Abläufe erzeugen.
- Bestehende 3D-Komponenten im Lesemodus wiederverwenden statt neu bauen.

**Non-Goals:**
- Echtzeit (SignalR/Push): Der Feed wird beim Öffnen und per „Mehr laden“/Aktualisieren geholt.
- Rückfüllen historischer Aktivitäten für Weine, die vor dieser Änderung eingelagert oder getrunken wurden.
- Moderation, Blockieren, Benachrichtigungen.

## Decisions

### 1. Eigene Entitäten statt Erweiterung von `AppUser`
`UserProfile` (Key `UserId`, `DisplayName`, `NormalizedDisplayName` unique, `ShareActivity`, `ShareCellar`, `CreatedAt`), `Friendship` und `FeedEvent`. `AppUser` bleibt unverändert, damit Identity-Migrationen unberührt bleiben und die E-Mail strikt intern bleibt. `UserProfile` wird lazy beim ersten sozialen Aufruf und beim Registrieren angelegt; Standardname aus dem E-Mail-Teil vor dem „@“, bereinigt und bei Kollision mit Zahl ergänzt.
*Alternativen:* Spalten an `AspNetUsers` – verworfen (vermischt Identity und Fachlichkeit); Suche über E-Mail/Username – verworfen (Datenschutz, Namensraum der Anmeldung).

### 2. Freundschaft als eine Zeile je Paar
`Friendship(Id, RequesterId, AddresseeId, Status {Pending, Accepted}, CreatedAt, AcceptedAt)`. Eindeutigkeit des *ungeordneten* Paars über einen berechneten/gespeicherten Schlüssel `PairKey = min(a,b) + "|" + max(a,b)` mit Unique-Index; so sind doppelte und gegenläufige Anfragen ausgeschlossen. Eine gegenläufige Anfrage setzt die vorhandene `Pending`-Zeile auf `Accepted`. Ablehnen/Zurückziehen/Entfernen löscht die Zeile (kein „Abgelehnt“-Status, damit niemand eine Ablehnung erkennt oder spammt-blockiert wird).
FK auf `AppUser` mit Cascade nur für eine der beiden Seiten (SQL Server verbietet mehrere Cascade-Pfade, vgl. `RackSlot`); die andere Seite wird beim Nutzer-Löschen im Code bereinigt – analog zum bestehenden Vorgehen bei `RackSlot`, zu prüfen anhand des vorhandenen Löschpfads für Nutzer.

### 3. Zentrale Zugriffsprüfung `IFriendAccess`
Ein Dienst (`IFriendAccess.RequireFriendAsync(otherUserId)`) in der Application-Schicht liefert für Freunde das `UserProfile` des anderen, sonst `NotFoundException` (→ 404, verrät nichts). Alle Freundes-Dienste und -Endpunkte gehen ausschließlich darüber; es gibt keinen Weg, `OwnerId` aus der URL ungeprüft zu verwenden. Die Einstellung `ShareCellar` wird in diesem Dienst als zweite Prüfung für Keller-/Regal-/Weinzugriffe angeboten (`RequireCellarAccessAsync`).
*Alternative:* EF-Global-Query-Filter mit „Viewer“-Kontext – verworfen, zu implizit und fehleranfällig für Sonderfälle wie Bilder.

### 4. Aktivitäten als persistierte Momentaufnahme
`FeedEvent(Id, OwnerId, Kind {Stored, Drunk, Gifted, Sold, Tasted}, Quantity, Rating?, WineId?, ConsumptionRecordId?, TastingId?, WineName, Producer, Vintage, WineType, OriginText, LabelImageId?, CreatedAt)`. Die Momentaufnahme macht den Feed unabhängig von späteren Änderungen/Löschungen und vermeidet teure Joins über Nutzergrenzen. Preis, Gegenpartei und Notizen werden gar nicht erst gespeichert (Datenschutz durch Konstruktion).
**Verkostungen (Kind `Tasted`):** `TastingId` verweist (ohne FK-Cascade) auf `Tasting` aus `add-tasting-book`; `CreatedAt` ist der Zeitpunkt der Verkostung (`TastedAt`), `Quantity` = 1, `LabelImageId` null (Verkostungen haben kein Etikettenbild), `OriginText` leer. Gespeichert werden nur Weingut, Bezeichnung, Jahrgang, Weinart und Bewertung – nicht Notiz, Alkoholgehalt oder Rebsorten. `TastingService` ruft den Publisher beim Anlegen (Ereignis erzeugen), Ändern (Momentaufnahme und `CreatedAt` des vorhandenen Ereignisses angleichen) und Löschen (Ereignis entfernen) in derselben Transaktion auf. Zurückdatierte Verkostungen erscheinen an ihrer Zeitposition im Feed (die Keyset-Sortierung bleibt stabil, ein bereits geladener Feed zeigt sie erst nach Aktualisieren).
`FeedEvent.OwnerId` wird indexiert auf `(OwnerId, CreatedAt DESC)`; `ConsumptionRecordId` lässt das Löschen beim Rückgängigmachen zu (Schlüssel ohne FK-Cascade, Löschen im `ArchiveService`).
Erzeugung: ein kleiner Dienst `FeedPublisher.Record…` wird in den vorhandenen Dienst-Methoden **in derselben `SaveChanges`-Transaktion** aufgerufen (`WineService.Create/AddBottles/Consume`, `CaptureService` bei Neuanlage/Zuordnung, `RackService` beim Verbrauch aus dem Regal). Er schreibt unabhängig von „Aktivitäten teilen“; die Einstellung greift erst beim Lesen, damit Ein-/Ausschalten rückwirkend konsistent ist (siehe Spec).
*Alternativen:* Domain-Events/Outbox – für den Umfang überdimensioniert; Feed zur Laufzeit aus Wine/ConsumptionRecord berechnen – verworfen, da „Einlagern“ nirgends als Ereignis gespeichert ist und Löschen von Weinen Historie vernichtet.

### 5. Feed-Abfrage mit Keyset-Paginierung
`GET /api/feed?before=<createdAt>&beforeId=<guid>` liefert 20 Einträge: `FeedEvents` ⨝ akzeptierte Freundschaften des Nutzers ⨝ `UserProfile.ShareActivity = true`, sortiert nach `(CreatedAt DESC, Id DESC)`. Keyset statt Offset, damit neu eintreffende Aktivitäten beim Nachladen nichts verschieben oder doppelt zeigen. Antwort enthält `nextCursor` oder `null`.

### 6. Freundes-Ansicht über eigene, schreibgeschützte Endpunkte
`/api/users/{id}` (Profil, je nach Beziehung abgestuft), `/api/friends/{id}/cellar` (Raum + platzierte Regale + Fächerbelegung), `/api/friends/{id}/racks/{rackId}`, `/api/friends/{id}/wines` (nur Bestand > 0) und `/api/friends/{id}/wines/{wineId}`. Eigene schlanke DTOs ohne Preis/Notizen/Archiv; es werden nicht die vorhandenen DTOs wiederverwendet, damit neue Felder nicht versehentlich nach außen wandern. Es gibt ausschließlich GET-Endpunkte.
Bilder: `/api/friends/{id}/wines/{wineId}/images/{label|back|bottle}` prüft Freundschaft und dass der Wein dem Freund gehört; der bestehende `/api/images/...`-Abruf bleibt strikt eigentümerbezogen.

### 7. Web: Wiederverwendung mit „Datenquelle“-Abstraktion
Die 3D-Komponenten erhalten ein `readonly`-Input und nehmen ihre Daten über die bestehenden Eingaben entgegen; die Freundes-Seite lädt die Daten über die neuen Endpunkte und mappt sie auf die vorhandenen Modelle (`Rack`, `CellarRoom`, `Wine`-Kurzinfo). Das Muster (kein Drag, keine Menüs im Lesemodus) wird einmal in der Komponente umgesetzt, nicht je Seite. Neue Routen: `/friends`, `/feed`, `/users/:id`; Einträge in der Navigation (Desktop und Mobil, vgl. `show-cellar-room-in-mobile-nav`).

### 8. Annahmen
- Standardwerte für beide Datenschutz-Schalter sind **an** (Freunde sind explizit bestätigt; Nutzer können jederzeit abschalten). Ein späterer Wechsel auf „aus“ ist rein eine Standardwert-Frage ohne Spec-Änderung der Struktur.
- Beim Löschen eines Nutzers werden Freundschaften beider Richtungen und Aktivitäten entfernt.
- Es gibt keine Obergrenze für Freunde; Suche ist auf 20 Treffer begrenzt.

## Risks / Trade-offs

- [Datenleck über Nutzergrenzen] → Zentraler `IFriendAccess`, ausschließlich GET, eigene DTOs, Spec-Tests für „Fremder“, „Anfrage offen“, „Freundschaft beendet“ und „Keller verborgen“ für jeden Endpunkt inkl. Bilder.
- [Nutzer-Enumeration über Suche] → Mindestlänge 2, Limit 20, Rate-Limit/Throttling der Suche prüfen (bestehende Middleware-Optionen), Suche nur über Anzeigenamen.
- [Doppelter Schreibpfad: Aktivität vergessen, wenn später ein neuer Einlager-/Verbrauchs-/Verkostungsweg entsteht] → alle Pfade laufen über `Wine.Consume`/`AddBottles`-Aufrufer bzw. `TastingService`; Tests je Pfad (manuell, Erfassung, Regal-Verbrauch, Verkosten per Hand und per Foto).
- [Feed-Tabelle wächst unbegrenzt] → Index auf `(OwnerId, CreatedAt)`; Aufräumen alter Einträge bewusst nicht Teil dieser Änderung.
- [Lesemodus in 3D-Komponenten könnte versehentlich Interaktionen enthalten] → Flag zentral in der Komponente + Komponententests, dass im Lesemodus keine Änderungs-Events feuern.
- [Migration mit bestehenden Nutzern] → `UserProfile` wird lazy erzeugt, keine Datenmigration für Bestandsnutzer nötig.

## Migration Plan

1. EF-Migration `AddSocialFeatures` (drei neue Tabellen, Indizes); rein additiv, kein Eingriff in bestehende Tabellen.
2. Deployment wie bisher (`publish.ps1`); Rollback = Migration zurücknehmen bzw. Feature unbenutzt lassen, da alles additiv ist.
