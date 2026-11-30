## Why

Der Weinkeller ist heute eine reine Einzelnutzer-App: Jeder sieht nur seine eigenen Weine. Wein ist aber ein soziales Thema – man empfiehlt Flaschen, verschenkt sie, öffnet sie gemeinsam. Mit einer Freundesfunktion im Stil eines kleinen sozialen Netzwerks können Nutzer sehen, was im Freundeskreis eingelagert, getrunken, verschenkt oder verkauft wird, und sich Anregungen aus fremden Kellern holen.

## What Changes

- Jeder Nutzer bekommt ein **Profil** mit eindeutigem Anzeigenamen (die E-Mail-Adresse wird anderen nie gezeigt) und Datenschutz-Einstellungen („Aktivitäten teilen“, „Keller für Freunde sichtbar“).
- Nutzer können **andere Nutzer suchen** (nach Anzeigename), **Freundschaftsanfragen** senden, annehmen, ablehnen, zurückziehen und **Freunde entfernen**.
- Neuer **Newsfeed** mit den Aktivitäten der Freunde, neueste zuerst, seitenweise nachladbar:
  - Wein eingelagert (neuer Wein per Scan/Erfassung/manuell oder weitere Flaschen eines vorhandenen Weins)
  - Wein getrunken (mit Bewertung, sofern vergeben)
  - Wein verschenkt
  - Wein verkauft
  - Wein verkostet (Eintrag aus dem Verkostungsbuch, mit Bewertung, sofern vergeben)
- Aktivitäten entstehen automatisch aus den bestehenden Abläufen (Anlegen, Flaschen hinzufügen, Erfassen, Verbrauchen, Verkosten) und werden beim Rückgängigmachen eines Archiveintrags bzw. beim Löschen einer Verkostung wieder entfernt.
- **Profilansicht eines Freundes** (schreibgeschützt): Kopfdaten, sein Kellerraum in 3D bzw. – wenn kein Kellerraum eingerichtet ist – seine Regale, sowie seine Weine; ein Wein lässt sich im Detail ansehen. Nicht-Freunde sehen nur Anzeigenamen und die Schaltfläche „Freundschaftsanfrage senden“.
- Neue Navigation: „Freunde“ (Suche, Anfragen, Liste) und „Feed“, in Desktop- und Mobilnavigation.
- **Voraussetzung:** Der Change `add-tasting-book` (Verkostungsbuch) wird vor diesem Change umgesetzt; die Aktivität „verkostet“ baut auf dessen Entität `Tasting` auf.
- Nicht sichtbar für Freunde: Einkaufspreise, Verkaufspreise, Käufer/Beschenkte, private Notizen und Verkostungsnotizen.

Nicht Teil dieser Änderung (out of scope): Kommentare, Likes, Direktnachrichten, Push-/E-Mail-Benachrichtigungen, öffentliche Profile, Gruppen, Freunde-Vorschläge/Kontaktimport, Blockieren/Melden, Übernahme eines Freundes-Weins in den eigenen Keller.

## Capabilities

### New Capabilities
- `social-profile`: Anzeigename, Nutzersuche und Datenschutz-Einstellungen des eigenen Profils.
- `friend-connections`: Freundschaftsanfragen und -verwaltung zwischen zwei Nutzern.
- `activity-feed`: Entstehung, Inhalt, Sichtbarkeit und Abruf der Freundesaktivitäten.
- `friend-cellar-view`: Schreibgeschützte Profilansicht eines Freundes mit Keller, Regalen und Weinen.

### Modified Capabilities
<!-- Keine: Die bestehenden Specs ändern ihre Anforderungen nicht; Aktivitäten werden als Nebeneffekt der vorhandenen Abläufe erzeugt (siehe activity-feed). -->

## Impact

- **Domain/Infrastructure**: neue Entitäten `UserProfile`, `Friendship`, `FeedEvent`; EF-Migration; `AppDbContext`/`IAppDbContext` erweitert.
- **Application**: neue Dienste `ProfileService`, `FriendService`, `FeedService`, `FriendCellarService`; Hooks in `WineService`, `CaptureService`, `RackService` (Verbrauch), `ArchiveService` (Rückgängig) und `TastingService` (Verkosten, Ändern, Löschen).
- **API**: neue Endpunkt-Gruppen `/api/profile`, `/api/users`, `/api/friends`, `/api/feed`, `/api/friends/{id}/cellar`, plus freundesgeprüfter Bildabruf (bisher sind Bilder strikt nach Besitzer gefiltert).
- **Web (Angular)**: neue Seiten Freunde, Feed, Nutzerprofil; Navigation; Einstellungen um Profil erweitert; Wiederverwendung der vorhandenen 3D-Komponenten (Kellerraum, Regal, Flasche) im Lesemodus.
- **Datenschutz**: erstmals werden Daten über Nutzergrenzen hinweg gelesen – jede Abfrage MUSS auf akzeptierte Freundschaft geprüft werden.
- **Tests**: neue Specs-Features und Unit-Tests im Projekt `WineCellar.Specs`.
