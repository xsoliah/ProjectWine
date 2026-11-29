## 1. Backend: Dienst und Antwortformat

- [x] 1.1 `IFoodPairingAgent` und Anfrage-/Antwort-Records in `src/WineCellar.Application/Pairing/` anlegen; `PairingWine` als Datenübergabe mit genau den Feldern aus design.md (Entscheidung 3)
- [x] 1.2 Mapping `Wine` → `PairingWine` nur für Weine mit `Quantity > 0` im Application-Layer (Test: Notizen, Barcode, Preis, Lagerorte erscheinen nicht)
- [x] 1.3 `ClaudePairingAgent` in `src/WineCellar.Infrastructure/Pairing/` mit `AnthropicOptions`, `MaxRetries = 0`, ohne Tools und ohne Thinking; Modell aus `Anthropic:Model`
- [x] 1.4 Systemprompt für beide Aufgaben (Gerichte zu Wein; Wein zu Essen) mit JSON-Vorgabe und den Regeln aus design.md (Entscheidung 5)
- [x] 1.5 Reader für die Antwort: JSON parsen, Obergrenzen 5 bzw. 3 erzwingen, `wineId` gegen übergebene Liste prüfen, sonst verwerfen; ungültige Antwort → `PairingUnavailable`
- [x] 1.6 Registrierung in `DependencyInjection.cs` nur mit konfiguriertem `ApiKey` (wie `ClaudeWineResearchAgent`); ohne Schlüssel bleibt `IFoodPairingAgent` ohne Implementierung

## 2. Backend: Endpunkte

- [x] 2.1 `src/WineCellar.Api/Endpoints/PairingEndpoints.cs` anlegen und in `Program.cs` einbinden; alle Routen mit `RequireAuthorization()`
- [x] 2.2 `GET /api/food-pairing/status` → `{ available }`
- [x] 2.3 `POST /api/wines/{id}/food-pairings` → Gerichte; `409` wenn nicht eingerichtet; `404` für fremden oder unbekannten Wein
- [x] 2.4 `POST /api/food-pairings/wine-for-meal` mit Body `{ "meal": string }` → Weine aus dem Keller; leerer Text → `400`; leerer Keller → Hinweis ohne Modellaufruf
- [x] 2.5 Fehlerabbildung: Anthropic-Fehler → `502` mit deutscher Meldung, über `ApiExceptionHandler` oder bestehenden Mechanismus

## 3. Backend: Tests

- [x] 3.1 Unit-Tests für Reader: gültige Antwort, unbekannte `wineId`, zu viele Einträge, kaputtes JSON
- [x] 3.2 Unit-Test für Mapping (Datenschutz: nur erlaubte Felder, nur `Quantity > 0`)
- [x] 3.3 Integrationstest der Endpunkte mit Fake-Agent: Benutzerisolation (fremde Weine erscheinen nicht), `409` ohne Schlüssel, leerer Keller

## 4. Frontend: API und Status

- [x] 4.1 `core/pairing.ts` mit Typen und Aufrufen für die drei Endpunkte; Fehler über `core/errors.ts` einordnen
- [x] 4.2 Statusabfrage beim Laden der Einzelansicht und der Seite „Wein zum Essen“ (nur einmal pro Sitzung zwischenspeichern)
- [x] 4.3 Unit-Tests für das Mapping der Antwortliste (Begründung und Link, leere Liste)

## 5. Frontend: Einzelansicht

- [x] 5.1 Abschnitt „Passendes Essen“ in `pages/wine-detail/wine-detail.html` mit Schaltfläche „Passendes Essen vorschlagen“
- [x] 5.2 Ladezustand, Sperre während der Anfrage, Fehlermeldung mit erneutem Versuch
- [x] 5.3 Hinweis statt Schaltfläche, wenn `available` false ist

## 6. Frontend: Seite „Wein zum Essen“

- [x] 6.1 Route `food` in `app.routes.ts` (Titel „Wein zum Essen – Weinkeller“), Komponente `pages/food-search/`
- [x] 6.2 Textfeld mit Trim, Leereingabe-Hinweis ohne Anfrage, Schaltfläche „Wein vorschlagen“
- [x] 6.3 Ergebnisliste mit Name, Jahrgang, Erzeuger, Begründung und Link auf `/wines/:id`; Hinweis bei leerer Liste oder leerem Keller
- [x] 6.4 Eingabe bleibt bei Fehler erhalten; keine Speicherung des Ergebnisses

## 7. Navigation

- [x] 7.1 Eintrag „Wein zum Essen“ in `web/src/app/app.html` nach dem bestehenden Muster; vorher Reihenfolge mit `show-cellar-room-in-mobile-nav` abstimmen (siehe proposal.md, Impact)
- [x] 7.2 Mobile Navigation und Laptop-Layout prüfen; `aria-current` für die neue Seite korrekt setzen

## 8. Verifikation

- [x] 8.1 Backend-Tests und Frontend-Tests laufen grün
- [ ] 8.2 Manuell in der App: Vorschlag in der Einzelansicht, Weinsuche zu einem Essen, Verhalten ohne API-Schlüssel
- [ ] 8.3 Kosten- und Latenzbeobachtung bei einigen Anfragen notieren und in der Spezifikation übernehmen, falls nötig
