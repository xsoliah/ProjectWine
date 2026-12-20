# Weinkeller

Verwaltung deines Weinkellers: Weine per Barcode erfassen, Flaschen trinken, verkaufen oder verschenken (Archiv),
getrunkene Weine bewerten. Zugriff per Web-Oberfläche sowie Android/iOS-App.

| Schicht | Technik |
|---|---|
| Backend | ASP.NET Core (net10.0), EF Core, SQL Server, ASP.NET Identity (Bearer-Token, mehrere Benutzer) |
| Frontend | Angular (`web/`), Capacitor für Android/iOS |
| Specs | Reqnroll (Nachfolger von SpecFlow) + xUnit, Gherkin auf Deutsch |
| Hosting | IIS, ein einziger Site: die API liefert auch das gebaute Angular aus (`wwwroot`) |

```
src/WineCellar.Domain          Entitäten + Geschäftsregeln (Wine, ConsumptionRecord)
src/WineCellar.Application     Services (WineService, ArchiveService), DTOs, Schnittstellen
src/WineCellar.Infrastructure  EF Core DbContext (SQL Server), Barcode-Lookup (Open Food Facts)
src/WineCellar.Api             Minimal-API-Endpunkte, Auth, liefert Angular aus
tests/WineCellar.Specs         Feature-Dateien (Gherkin) + Step-Definitionen
web/                           Angular + Capacitor
```

## Voraussetzungen

- .NET SDK (du hast 11 installiert; das Projekt zielt auf `net10.0`, was mit dem SDK 11 gebaut wird)
- Node.js 22+ (nur zum Bauen des Frontends)
- SQL Server (deine vorhandene Instanz)
- Auf dem Server: IIS + **ASP.NET Core Hosting Bundle** passend zur Ziel-Runtime (10.x für `net10.0`)

Willst du auf `net11.0` wechseln: `TargetFramework` in `Directory.Build.props` ändern, die Paketversionen `10.0.*`
in den `.csproj`-Dateien auf `11.0.*` anheben und auf dem Server das Hosting Bundle 11 installieren.

## Erster Start (Entwicklung)

```powershell
# 1. Datenbank-Verbindung prüfen: src/WineCellar.Api/appsettings.json (Standard: lokale Instanz, Windows-Authentifizierung)
# 2. EF-Tool wiederherstellen (lokales Tool aus dotnet-tools.json, passend zu EF Core 10)
dotnet tool restore

# 3. Backend starten (legt/migriert die Datenbank beim Start)
dotnet run --project src/WineCellar.Api --urls http://localhost:5000

# 4. Frontend im Dev-Modus (Proxy auf :5000)
cd web; npm ci; npm start
```

Schritte 3 und 4 in einem: `.\dev.ps1` startet API (Development, :5000) und Angular (:4200) zusammen im selben
Fenster und öffnet den Browser (`-NoBrowser` unterdrückt das). Strg+C beendet beide; stürzt einer ab, wird der
andere mit beendet. Sind die Ports schon belegt (alte Instanz), bricht das Skript mit einem Hinweis ab.
Andere Ports: `-ApiUrl http://localhost:5055 -WebPort 4300` (der Proxy in `web/proxy.conf.mjs` folgt `-ApiUrl`).
**Am Handy testen (iPhone/Android im selben WLAN):** `.\dev.ps1 -Lan` startet das Frontend per HTTPS mit selbst
signiertem Zertifikat im ganzen Netz und zeigt die Adresse als **QR-Code in der Konsole** an (mit der Handy-Kamera scannen; `-NoQr`
unterdrückt ihn, die Adresse steht weiterhin als Text da, z. B. `https://192.168.1.20:4200`). HTTPS ist nötig,
sonst bleibt die Kamera für den Barcode-Scan gesperrt. Die Zertifikatswarnung in Safari einmal über „Details
einblenden“ → „Diese Website besuchen“ bestätigen. Voraussetzungen: Das WLAN ist in Windows als *Privates Netzwerk*
eingestuft, und Port 4200 ist einmalig freigegeben (Admin-PowerShell):
`New-NetFirewallRule -DisplayName "Weinkeller Dev-Server (TCP 4200)" -Direction Inbound -Protocol TCP -LocalPort 4200 -Action Allow -Profile Private`.
In öffentlichen WLANs (Hotel, Flughafen) sind Geräte meist voneinander abgeschottet. Dort den PC stattdessen mit dem
persönlichen Hotspot des iPhones verbinden.
Ist die Ausführung von Skripts deaktiviert („…kann nicht geladen werden…“), stattdessen `.\dev.cmd` aufrufen.

### Datenbank-Migrationen

Das Schema wird über EF-Core-Migrationen in `src/WineCellar.Infrastructure/Migrations` verwaltet und beim Start
der API automatisch eingespielt. Nach einer Änderung am Datenmodell eine neue Migration erzeugen:

```powershell
dotnet ef migrations add <Name> --project src/WineCellar.Infrastructure --startup-project src/WineCellar.Api
```

Läuft die API gerade (gesperrte DLLs), mit `--configuration Release` bauen. Manuell einspielen:
`dotnet ef database update --project src/WineCellar.Infrastructure --startup-project src/WineCellar.Api`.

## Tests / Specs

```powershell
dotnet test
```

Die Specs (`tests/WineCellar.Specs/Features/*.feature`) laufen gegen die echten Services und eine In-Memory-SQLite-DB;
nur die externe Barcode-Datenbank und der angemeldete Benutzer sind ersetzt.

**Spec-driven weiterentwickeln:** neues Verhalten zuerst als Szenario in einer `.feature`-Datei beschreiben, `dotnet test`
(Schritt ist „pending/undefined“), Step-Definitionen ergänzen, dann Domain/Service implementieren, bis das Szenario grün ist.

Hinweis: SpecFlow wird nicht mehr weiterentwickelt, Reqnroll ist der Community-Nachfolger mit derselben Gherkin-Syntax und
fast identischen Attributen (`[Given]`, `[When]`, `[Then]`, `[Binding]`). Die Feature-Dateien sind 1:1 kompatibel.

## Deployment auf IIS

1. **Datenbank anlegen** (Beispiel, Windows-Authentifizierung über die App-Pool-Identität):
   ```sql
   CREATE DATABASE WineCellar;
   GO
   CREATE LOGIN [IIS APPPOOL\Weinkeller] FROM WINDOWS;   -- erst nach dem Anlegen des App-Pools (Schritt 3)
   USE WineCellar;
   CREATE USER [IIS APPPOOL\Weinkeller] FOR LOGIN [IIS APPPOOL\Weinkeller];
   ALTER ROLE db_owner ADD MEMBER [IIS APPPOOL\Weinkeller];
   ```
   Läuft SQL Server auf einem anderen Rechner, nimm stattdessen einen SQL-Login im Connection String.
2. **Paket bauen:** `.\publish.ps1` (baut Angular, kopiert es nach `wwwroot`, `dotnet publish` nach `.\publish`).
3. **IIS einrichten:** App-Pool „Weinkeller“ mit *Kein verwalteter Code*; neue Website auf den Publish-Ordner; HTTPS-Bindung mit Zertifikat.
   HTTPS ist Pflicht: der Kamera-Scan im Browser und die Android-App funktionieren nur über HTTPS.
4. **Connection String** in `appsettings.Production.json` im Zielordner (nicht im Repo; beim Update nicht überschreiben):
   ```json
   {
     "ConnectionStrings": { "Default": "Server=MEINSERVER;Database=WineCellar;Trusted_Connection=True;TrustServerCertificate=True" },
     "Auth": { "AllowRegistration": true }
   }
   ```
5. **Registrierung schließen:** nachdem alle Familienmitglieder ein Konto haben, `Auth:AllowRegistration` auf `false` setzen.
6. **Updates:** `app_offline.htm` in den Zielordner legen, Dateien kopieren (ohne `appsettings.Production.json`), `app_offline.htm` löschen.
   Datenbank-Änderungen werden beim Start per Migration eingespielt.

## Mobile Apps (Capacitor)

```powershell
cd web
npm run build
npx cap add android      # und/oder: npx cap add ios (nur auf macOS)
npm run cap:sync
npx cap open android
```

- Beim ersten Start der App die Server-URL eintragen (z. B. `https://wein.example.com`).
- Android: Kamera-Berechtigung ist durch das ML-Kit-Plugin abgedeckt, ggf. `AndroidManifest.xml` laut Plugin-README ergänzen.
- iOS: in `Info.plist` `NSCameraUsageDescription` setzen.
- Die CORS-Origins für die Apps (`https://localhost`, `capacitor://localhost`) stehen in `appsettings.json` unter `Cors:Origins`.

## Ansichten: Kacheln, Tabelle, Statistik

Der Keller lässt sich über den Umschalter „Ansicht“ als **Kacheln** (Standard) oder **Tabelle** anzeigen, das Archiv
zusätzlich als **Statistik**, die Regale als Kacheln oder Tabelle; die Wahl wird je Liste im Gerät gemerkt (eine früher
gemerkte Ansicht „Pivot“ öffnet als „Statistik“, im Keller eine gemerkte „Statistik“ als „Kacheln“). Die Tabelle und der Filter-Editor sind eigene Komponenten (ohne Drittanbieter-Bibliothek); sie werden erst beim Wechsel in die Ansicht bzw. beim Öffnen des Filter-Editors geladen.

- **Statistik des Kellers** steht auf der **Übersicht** (Startseite): Kennzahlen und Verteilungs-Diagramm, darunter je Regal
  (und „Ohne Fach“) eine Karte mit Flaschen, Weinarten, Regionen und geschätztem Wert sowie die Liste „Trinkfenster“ mit
  Flaschen, Anteil und Wert. Ein Antippen einer Karte oder Zeile öffnet die Keller-Tabelle mit passendem Filter.
- **Statistik des Archivs** (ohne Diagramme, folgt den Filtern): Kacheln (Flaschen, Einträge, Ø Bewertung, Summe Preis) und
  Listen nach Jahr, Abgangsart, Weinart und Bewertung. Ein Antippen einer Karte oder Zeile zeigt die zugehörigen Einträge als
  Tabelle („Zurück zur Statistik“). Der „geschätzte Wert“ ist Flaschen × Einkaufspreis; Weine ohne Preis zählen nicht mit.
- **Spaltenfilter**: Filterzeile unter den Spaltenköpfen (auf dem Handy über „Filterzeile“ ein-/ausblendbar) und Werteliste
  mit Häufigkeit im Spaltenkopf. Spaltenwahl, Sortierung und Spaltenbreiten werden je Liste im Gerät gemerkt
  („Spalten zurücksetzen“).
- **Verschachtelte Filter**: „Filter erstellen/Bearbeiten“ öffnet den Filter-Editor mit beliebig tief geschachtelten
  Gruppen („Und“, „Oder“, „Nicht“). Der aktive Filter steht als Text über der Liste und lässt sich aus-/einschalten,
  bearbeiten und löschen. Er gilt für alle Ansichten der Liste gleichermaßen und steht als JSON im Adressparameter `f`
  (alte Parameter wie `?type=Red` werden übersetzt, die Suche steht in `q`). Mehrwertige Felder (Rebsorte, Regal) werden mit
  „enthält“ gefiltert.
- Die Tabelle lässt sich als CSV exportieren (UTF-8 mit BOM, Semikolon). Sortieren und Filtern laufen im Frontend, das Backend
  ist unverändert.

## Verkostungsbuch

Unter **Verkostungen** (mobil „Proben“) hältst du Weine fest, die du auf Verkostungen probierst – wie im Papier-Verkostungsbuch,
aber ohne Keller und Archiv zu berühren (es gibt keine Flasche, die den Bestand verlässt). Ein Eintrag hat Weingut,
Weinbezeichnung (eines von beiden genügt), Rebsorten, Jahrgang, Alkohol in %, Bewertung (dieselbe Skala wie im Archiv, bis
„Hammer“), optional Weinart und Notiz sowie einen **Zeitpunkt** (Standard „jetzt“, nachträglich änderbar, nicht in der Zukunft).

- **Smarte Suche:** Beim Tippen von Weingut oder Bezeichnung schlägt die App passende Weine aus deinem Keller, dem Archiv und
  früheren Verkostungen vor (`GET /api/tastings/suggestions?q=`). Sie verträgt Tippfehler, Groß-/Kleinschreibung, Umlaute,
  Teilwörter und andere Wortreihenfolge („smaragd gruner“ findet „Grüner Veltliner Smaragd“); ein Vorschlag füllt Weingut,
  Bezeichnung, Jahrgang, Rebsorten, Alkohol und Weinart vor. Die Suche läuft rein auf dem Server (`FuzzyWineMatcher`), ohne KI
  und ohne Kontingent; es werden nur eigene Daten vorgeschlagen.
- **Mit KI suchen:** Kennt die lokale Suche den Wein nicht (z. B. weil du ihn zum ersten Mal probierst), bietet die Maske
  „Mit KI suchen“ an: Die KI bestimmt per Websuche aus dem getippten Text den gemeinten Wein und liefert korrekte Schreibweise,
  Jahrgang, Rebsorten und Alkohol als Vorschlag (`POST /api/tastings/lookup`). Zählt zum Tageslimit der Foto-Erfassung; erscheint
  nur, wenn die KI eingerichtet ist.
- **Per Foto:** „Per Foto“ liest das Etikett mit der Foto-Erfassung (Ziel „Verkostung“, gleiches Tageslimit, siehe unten) und öffnet
  die Maske vorbefüllt – inklusive Alkoholgehalt, den die Recherche jetzt ebenfalls liefert. Erst das Speichern legt den Eintrag an;
  es entsteht kein Wein. Der Entwurf erscheint auch unter „Entwürfe“ (als „Verkostung“).
- **Statistik:** Wie im Archiv Liste · Tabelle · Statistik (Anzahl, Ø Bewertung, Ø Alkohol; Aufteilung nach Jahr, Weinart,
  Rebsorte und Bewertung; Antippen filtert die Liste). Berechnet im Frontend aus der geladenen Liste.

## Freunde und Feed

Wie ein kleines soziales Netzwerk: Du siehst, was deine Freunde einlagern, trinken, verschenken, verkaufen und verkosten, und kannst
ihren Keller ansehen – nur lesend. Die Seiten **Feed** und **Freunde** (mobil ein gemeinsamer Tab „Freunde“, die Seite schaltet
zwischen beiden um) sowie das Nutzerprofil (`/users/:id`) sind neu; die Einstellungen bekommen den Abschnitt „Profil und Freunde“.

- **Anzeigename:** Jeder hat einen eindeutigen Namen (3–30 Zeichen: Buchstaben, Ziffern, Leerzeichen, Punkt, Unterstrich,
  Bindestrich; Groß-/Kleinschreibung zählt nicht). Beim ersten Aufruf nach dem Update bzw. nach der Registrierung wird er aus dem Teil
  der E-Mail-Adresse vor dem „@“ vorbelegt (bei Kollision mit Zahl) und lässt sich in den Einstellungen ändern. **Die E-Mail-Adresse sieht
  und findet niemand**: Die Suche läuft nur über Anzeigenamen (mindestens 2 Zeichen, höchstens 20 Treffer).
- **Freundschaft:** Anfrage senden, annehmen, ablehnen, zurückziehen, Freund entfernen (mit Rückfrage). Zwischen zwei Nutzern gibt es
  höchstens eine Beziehung; schicken sich beide gleichzeitig eine Anfrage, sind sie sofort befreundet. Abgelehnte und zurückgezogene
  Anfragen werden gelöscht – der Absender erfährt von einer Ablehnung nichts.
- **Aktivitäten** entstehen automatisch aus den vorhandenen Abläufen (Anlegen/Erfassen, Flaschen hinzufügen, Trinken/Verschenken/Verkaufen
  auch aus dem Regal, Verkostung) und verschwinden wieder, wenn der Archiveintrag rückgängig gemacht oder die Verkostung gelöscht wird;
  Änderungen einer Verkostung gleichen die Aktivität an. Gespeichert wird eine Momentaufnahme (Wein, Anzahl, Bewertung, Zeitpunkt), sie
  bleibt auch lesbar, wenn der Wein später geändert oder gelöscht wird. Vor dem Update gelagerte oder getrunkene Weine haben keine
  Aktivität (kein Rückfüllen). Der Feed lädt 20 Einträge je Seite („Mehr laden“, Keyset-Paginierung) und kennt keine Echtzeit –
  „Aktualisieren“ lädt neu.
- **Profilansicht eines Freundes:** Kopfdaten (Mitglied seit, Flaschen, Weine), der Kellerraum in 3D (mit platzierten Regalen), sonst die
  Regale, sonst die Weine; Regale und Weine lassen sich öffnen, ein Wein im Detail mit 3D-Flasche. Alles ist schreibgeschützt.
  Fremde sehen nur den Anzeigenamen und „Anfrage senden“.
- **Was Freunde sehen – und was nicht:** Sichtbar sind Weinname, Erzeuger, Jahrgang, Typ, Herkunft, Rebsorten, Trinkfenster,
  Flaschenzahl, Etikett und Bewertungen getrunkener oder verkosteter Weine. **Nie** sichtbar sind Einkaufs- und Verkaufspreise,
  Käufer und Beschenkte, Notizen (auch Verkostungsnotizen), Alkoholgehalt und Rebsorten einer Verkostung, Archiv und Verbrauchshistorie.
  Weine ohne Bestand werden nicht gezeigt.
- **Datenschutz-Einstellungen** (Einstellungen → „Profil und Freunde“, jeweils standardmäßig **an**): „Aktivitäten teilen“ und „Keller
  für Freunde sichtbar“. Sie wirken beim Abrufen – wer „Aktivitäten teilen“ ausschaltet, verschwindet sofort auch mit früheren
  Aktivitäten aus den Feeds; wer den Keller verbirgt, zeigt Freunden nur den Anzeigenamen. Nicht-Freunde sehen unabhängig davon nichts.
- **Zugriffsschutz:** Jeder Zugriff auf Daten eines anderen Nutzers läuft über `IFriendAccess` (bestätigte Freundschaft nötig, sonst
  404 – ohne zu verraten, ob es die Daten gibt). Für Freunde gibt es ausschließlich lesende Endpunkte mit eigenen, schlanken DTOs;
  Bilder liefert `/api/images/{id}` weiterhin nur dem Besitzer, Freunde bekommen sie über die freundesgeprüften Pfade unten.
- **Konto löschen:** Die App hat (noch) keinen Löschpfad für Nutzer. Wird ein Konto trotzdem entfernt, vorher
  `AccountCleanupService.RemoveSocialDataAsync(userId)` aufrufen: Er löscht Freundschaften beider Richtungen, Profil und Aktivitäten
  (SQL Server erlaubt nur einen Kaskadenpfad, daher kaskadiert nur die Anfragenden-Seite der Freundschaft).
- **Migration:** `AddSocialFeatures` ist rein additiv (Tabellen `user_profiles`, `friendships`, `feed_events`).

## Kellerraum begehen

Die 3D-Ansicht unter **Kellerraum** hat oben links einen Umschalter **Übersicht / Begehen**:

- **Übersicht:** der ganze Raum von schräg oben (Drehen, Zoomen); ein Tipp auf ein Regal (oder in der Regalliste) wechselt zu „Begehen“ und stellt die Kamera vor dieses Regal.
- **Begehen:** Ego-Perspektive auf 1,60 m Augenhöhe. Gehen mit **W/A/S/D** oder den **Pfeiltasten**, Umsehen durch **Ziehen** mit der Maus; ein **Klick auf den Boden** geht dorthin. Auf Touch-Geräten unten links ein **Joystick**, Umsehen durch Wischen. Wände und Regale halten 25 cm Abstand, man gleitet an ihnen entlang.
- **Regale aus der Nähe** (bis 3 m) zeigen Flaschen wie in der Regal-Einzelansicht: ein Tipp auf ein Fach fährt die Reihe aus („Reihe einfahren“, Escape oder Tipp ins Leere fährt sie ein), ein Tipp auf eine ausgefahrene Flasche zoomt sie mit Weinbeschreibung, Vor/Zurück-Blättern, **Fach-Aktionen** (Trinken/Verkaufen/Verschenken, Aus dem Fach nehmen, Im Regal öffnen) und „Zum Wein“. Ein fernes Regal antippen geht davor.
- Im Keller eines Freundes funktioniert „Begehen“ genauso, nur ohne Fach-Aktionen. Mit „Bewegung reduzieren“ springt die Kamera statt zu fliegen.

## Einlagerungsvorschlag

Nach dem Anlegen eines Weins (Barcode, Foto oder von Hand) und nach „Flaschen hinzufügen“ bietet die App den Schritt
**Einlagern** an, sobald ein Regal mit freien Fächern existiert (ohne Regal erscheint ein Hinweis). Der Vorschlag nennt
konkrete Fächer mit kurzer Begründung und Vorschau; „Einlagern“ übernimmt ihn in einer Aktion (alles oder nichts),
„Selbst wählen“ öffnet die Regalansicht im Einlagern-Modus, „Später“ lässt die Flaschen nicht eingelagert. Auf der
Weinseite gibt es dafür „Einlagerung vorschlagen“.

Berechnet wird der Vorschlag **regelbasiert auf dem Server** (keine KI, kein Kontingent, deterministisch):
Ein freies Fach wird nach seinen Nachbarn bewertet (gleiche Reihe näher = mehr Gewicht, angrenzende Reihen weniger).
Die Ähnlichkeit zweier Weine ergibt sich aus Punkten: derselbe Wein 100, gleicher Erzeuger 40, gleiche Region 25,
gleiches Land 20, gleicher Typ 15, ähnlicher Jahrgang und ähnliches Trinkfenster je 5. Fremde Nachbarn geben einen
kleinen Abzug, ein Fach mit lauter leeren Nachbarn einen kleinen Bonus, damit ein „Exot“ in einer freien Ecke landet.
Mehrere Flaschen kommen als zusammenhängender Abschnitt in eine Reihe, sonst in die angrenzende Reihe bzw. ein anderes
Regal. Bei Gleichstand gewinnt das Regal mit mehr freien Fächern, dann Name, Reihe, Spalte (leeres Regal: oben links).
Die Gewichte stehen als Konstanten in `PlacementPlanner`.

## Barcode-Erfassung

`GET /api/wines/lookup/{barcode}` prüft zuerst deinen Keller (Flasche hinzufügen statt Duplikat), dann Open Food Facts.
Die Abdeckung für Weine ist lückenhaft: bei unbekannten Barcodes gibst du die Daten einmal manuell ein, danach erkennt
die App den Barcode aus deinem Keller.

## Grundbestand (Stammdaten)

Beim ersten Start nach dem Update spielt `InitializeDatabaseAsync` einmalig einen Grundbestand ein (`MasterDataSeeder`):
Weinländer und -regionen mit Aliasen („Italy“, „Tuscany“), gängige Rebsorten und rund 180 bekannte Weine als
Katalogweine (Weingut, Bezeichnung, Referenzjahrgang, Art, 0,75 l, Herkunft, Rebsorten, Trinkfenster, wo vorhanden
ein Etikett). Der Import läuft ganz oder gar nicht in einer Transaktion, wird in der Tabelle `SeedHistory` vermerkt
und spielt dieselbe Version nie erneut ein. Vorhandene Länder, Regionen, Rebsorten und Katalogweine werden
wiederverwendet (nur leere Felder und ein fehlendes Etikett werden ergänzt), Kellereinträge entstehen nicht.
Etiketten des Grundbestands haben die Wertung 40; jedes bessere Benutzeretikett ersetzt sie.

Die Daten liegen als eingebettete Ressourcen in `src/WineCellar.Infrastructure/MasterData/masterdata/`
(`seed.v1.json`, `labels/<wein-id>.jpg`). Erweiterungen kommen als neue Version (`seed.v2.json`) in einem eigenen Change.

Etiketten kommen nur aus frei lizenzierten Quellen (Wikimedia Commons: CC0, CC BY, CC BY-SA, gemeinfrei) und werden
vorab mit dem Entwicklungswerkzeug `tools/seed-labels` beschafft, nie bei der Migration:

```powershell
dotnet run --project tools/seed-labels -- search            # Kandidaten suchen und herunterladen (tools/seed-labels/work/)
# work/candidates.json prüfen: "accepted": true für passende Bilder, bei Bedarf "corners" setzen
dotnet run --project tools/seed-labels -- build             # 900 x 1200 JPEG, manifest.json, ATTRIBUTION.md, missing.txt
```

## Foto-Erfassung (KI-Recherche)

Unter „Wein hinzufügen“ → „Per Foto erfassen“ fotografierst du das Etikett. Ein Agent (Claude Opus 5.5 mit Websuche)
recherchiert im Hintergrund Name, Weingut, Jahrgang, Herkunft, Rebsorten, Trinkfenster usw. Das Ergebnis erscheint unter
„Entwürfe“, wo du es prüfst und als Wein übernimmst. Als Etikettenbild wird nur das Etikett gespeichert: entzerrt,
ohne Hintergrund, im Hochformat 900 × 1200 px; den Zuschnitt kannst du jederzeit über „Zuschnitt anpassen“ korrigieren.

**Barcode und Foto in einer Maske:** Foto und Barcode sind dieselbe Erfassung. Auf „Wein hinzufügen“ nimmst du Vorder- und optional Rückenetikett auf; die App sucht auf beiden Fotos automatisch nach einem Barcode (EAN/UPC, Prüfziffer wird geprüft) und zeigt ihn an. Du kannst ihn ändern, scannen oder eintippen. Der Barcode wird mit dem Entwurf gespeichert und hat Vorrang vor dem, was der Agent liest. Ist der Wein per Barcode schon im Keller, bietet die Maske vor der Recherche „Flaschen hinzufügen“ an (ohne Kontingent). „Nur Barcode, ohne Foto“ bleibt als Nebenweg; ohne API-Schlüssel gilt der bisherige Barcode-Ablauf.

**API-Schlüssel einrichten** (ohne Schlüssel ist die Foto-Erfassung ausgeblendet, alles andere funktioniert):

```powershell
# lokal (User Secrets im Api-Projekt, landen nicht im Repo)
dotnet user-secrets init --project src/WineCellar.Api
dotnet user-secrets set "Anthropic:ApiKey" "<dein Schlüssel>" --project src/WineCellar.Api
```

Auf dem Server: Umgebungsvariable `Anthropic__ApiKey` im IIS-App-Pool setzen (IIS-Manager → Konfigurations-Editor →
`system.applicationHost/applicationPools` → Umgebungsvariablen), **niemals** in `appsettings*.json`.

Weitere Einstellungen (optional, `appsettings.Production.json`):

```json
{
  "Anthropic": { "Model": "claude-haiku-5-5", "Effort": "medium" },
  "PhotoCapture": { "DailyLimitPerUser": 20, "MaxParallel": 2 }
}
```

**IIS:** Die Recherche läuft als Hintergrunddienst im App-Pool. Damit er nicht einschläft, im App-Pool
„Startmodus“ = `AlwaysRunning` und bei der Website „Vorabladen aktiviert“ = `True` setzen (benötigt das IIS-Feature
„Anwendungsinitialisierung“). Liegengebliebene Entwürfe werden zusätzlich beim nächsten Öffnen der Entwurfsliste angestoßen.

**Datenschutz und Kosten:** Die Fotos werden zur Auswertung an die Anthropic-API übertragen; die App weist bei der ersten
Foto-Erfassung pro Gerät darauf hin. Jede Recherche verursacht API-Kosten; das Tageslimit pro Benutzer begrenzt sie.

**Gemessen (26.11.2026, 4 Fotos von Wikimedia Commons, Modell `claude-haiku-5-5`):** etwa 31.000 Eingabe- und 2.500
Ausgabe-Tokens plus 2 Websuchen pro Wein, rund 18 Sekunden. Kosten ≈ **2,4 Cent pro Wein**, davon 2 Cent für die
Websuchen; ein Foto ohne Wein ≈ 0,1 Cent. Haiku ist deshalb das Standardmodell. Mit `claude-opus-5-5` (40-fach teurere Tokens) wären es
grob 25–30 Cent. Haiku erkannte alle drei Weine richtig, setzte die Etikett-Ecken aber bei einem gewölbten, schräg
fotografierten Etikett zu ungenau (Glas sichtbar) – dann hilft „Zuschnitt anpassen“, oder Opus für genauere Ecken.
Für genauere Etikett-Ecken auf Opus umstellen: `"Anthropic": { "Model": "claude-opus-5-5" }`.

**Flasche und 3D-Ansicht:** Dieselbe Recherche erkennt zusätzlich die ganze Flasche (Umriss, Lage und Größe des Etiketts);
daraus entstehen ein Flaschenmaß, ein freigestelltes Flaschenbild und die drehbare 3D-Ansicht in der Einzelansicht.
Dafür die Flasche beim Fotografieren **aufrecht und ganz im Bild** halten (Mündung und Boden sichtbar). Sonst wird eine
Standardflasche mit dem Hinweis „Flasche prüfen“ gezeigt; Umriss und Etikettenlage lassen sich im Editor anpassen (ohne
Recherche, ohne Tageslimit). Bei bestehenden Weinen mit Originalfoto erkennt „Flasche erkennen“ die Flasche nachträglich
(eine Recherche, zählt aufs Tageslimit). Kosten und Dauer der erweiterten Recherche sind noch nicht mit echtem
API-Schlüssel gemessen.

## API (alle Endpunkte außer `/api/auth/*` und `/health` brauchen `Authorization: Bearer …`)

| Methode | Pfad | Zweck |
|---|---|---|
| POST | `/api/auth/register`, `/login`, `/refresh` | Konto, Anmeldung, Token erneuern |
| GET | `/api/wines?search=&type=&inCellarOnly=` | Keller auflisten |
| GET | `/api/wines/lookup/{barcode}` | Barcode nachschlagen |
| POST/PUT/DELETE | `/api/wines`, `/api/wines/{id}` | Wein anlegen/ändern/löschen (Löschen entfernt auch das Archiv des Weins) |
| POST | `/api/wines/{id}/bottles` | Flaschen hinzufügen |
| POST | `/api/wines/{id}/consume` | Trinken/Verkaufen/Verschenken (Archiveintrag, optional mit Bewertung) |
| GET | `/api/wines/{id}/placement-suggestion?count=` | Einlagerungsvorschlag für die nicht eingelagerten Flaschen (ändert nichts) |
| POST | `/api/racks/placements` | Mehrere Flaschen eines Weins in einer Aktion einlagern (alles oder nichts) |
| GET | `/api/archive?kind=` | Archiv |
| PUT | `/api/archive/{id}` | Bewertung, Notiz, Käufer/Beschenkte/r, Preis ändern. Bewertung (`rating`): 0,5–5 Sterne in Halbschritten, darüber `6` = Top und `7` = Hammer |
| DELETE | `/api/archive/{id}` | Rückgängig (Flaschen kommen zurück in den Keller) |
| GET | `/api/captures/quota`, `/api/captures/counts` | Tageslimit und Verfügbarkeit; Anzahl fertiger/aller Entwürfe |
| POST | `/api/captures` | Foto-Erfassung starten (Multipart: `front`, optional `back`, `bottleCount`, `note`, `barcode`) → 202 |
| GET/DELETE | `/api/captures`, `/api/captures/{id}` | Entwürfe auflisten, ansehen, verwerfen |
| POST | `/api/captures/{id}/retry`, `/api/captures/{id}/accept` | Erneut recherchieren; übernehmen (`wineId` oder `addToWineId`) |
| PUT | `/api/captures/{id}/label-corners` | Etikett-Ecken im Entwurf anpassen |
| GET | `/api/images/{id}` | Bild (nur für den Besitzer) |
| PUT | `/api/wines/{id}/bottle-shape`, `/api/captures/{id}/bottle-shape` | Flaschenumriss und Etikettenlage anpassen (kein Limit) |
| POST | `/api/wines/{id}/bottle-shape/detect` | Flasche auf dem Originalfoto erkennen (zählt aufs Tageslimit) |
| PUT/DELETE | `/api/wines/{id}/label-image`, PUT `/api/wines/{id}/label-image/corners` | Etikettenbild setzen (Foto + Ecken), Zuschnitt anpassen, entfernen |
| GET/PUT | `/api/profile` | Eigenes Profil: Anzeigename, „Aktivitäten teilen“, „Keller für Freunde sichtbar“ (vergebener Name → 409) |
| GET | `/api/users/search?q=`, `/api/users/{id}` | Nutzersuche (nur Anzeigenamen); Profil, nach Beziehung abgestuft |
| GET/POST/DELETE | `/api/friends`, `/api/friends/requests`, `…/requests/{id}/accept`, `…/decline`, `DELETE …/requests/{id}`, `DELETE /api/friends/{userId}` | Freunde, Anfragen senden/annehmen/ablehnen/zurückziehen, Freund entfernen |
| GET | `/api/feed?before=&beforeId=` | Aktivitäten der Freunde, 20 je Seite, `nextCursor` für die nächste |
| GET | `/api/friends/{userId}/cellar`, `…/racks/{rackId}`, `…/wines`, `…/wines/{wineId}` | Keller, Regal, Weine eines Freundes (nur lesend, sonst 404) |
| GET | `/api/friends/{userId}/wines/{wineId}/images/{label\|back\|bottle}`, `…/events/{eventId}/image` | Bilder eines Freundes (Freundschaft und Eigentum werden geprüft) |

## Stand der Verifikation

Das Backend wurde ohne .NET SDK geschrieben und ist noch nicht kompiliert oder getestet. Erster Schritt bei dir:
`dotnet build` und `dotnet test`.
