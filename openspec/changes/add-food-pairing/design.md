## Context

Die Anthropic-Anbindung besteht bereits: `ClaudeWineResearchAgent` (Infrastructure/Research) nutzt `AnthropicOptions` (Abschnitt `Anthropic`, Standardmodell `claude-haiku-5-5`) und wird nur registriert, wenn ein `ApiKey` gesetzt ist (`DependencyInjection.cs`). Die Antwort wird als JSON im Systemprompt beschrieben und von einem Reader validiert, weil ein striktes Schema für diesen Anwendungsfall zu groß war. Das Frontend spricht die API über `core/api.service.ts`; Seiten liegen unter `web/src/app/pages/<name>` und werden lazy in `app.routes.ts` geladen. Die Einzelansicht ist `pages/wine-detail`.

Die neuen Funktionen brauchen keine Web-Recherche. Sie sind reine Textaufgaben an das Modell, ohne Tools und ohne Bilder. Siehe proposal.md, Abschnitt „Why“ und „What Changes“.

## Goals / Non-Goals

**Goals**
- Ein gemeinsamer, kleiner Dienst für beide Funktionen, der Wein- und Essensdaten in einen Prompt übersetzt und eine validierte Antwort liefert.
- Keine Persistenz von Vorschlägen.
- Gleiches Verhalten ohne API-Schlüssel wie bei der Fotoerfassung (Funktion erkennbar deaktiviert, keine externe Anfrage).

**Non-Goals**
- Kein Streaming, keine Chat-Historie, kein Thinking-Modus (Latenz und Kosten gering halten; Vorschläge sind kurz).
- Keine Änderung am Datenmodell und keine Migration.
- Keine Web-Tools, keine Bildverarbeitung.

## Decisions

### 1. Eigener Agent statt Erweiterung des Recherche-Agenten
Ein neuer Port `IFoodPairingAgent` in `WineCellar.Application` mit Implementierung `ClaudePairingAgent` in `WineCellar.Infrastructure/Pairing/`. Begründung: Der Recherche-Agent ist auf Bilder und Web-Tools zugeschnitten; Vermischung würde Prompt und Fehlerbehandlung verkomplizieren. Der `AnthropicClient` wird wie bisher mit `MaxRetries = 0` konfiguriert; Wiederholungen übernimmt der Aufrufer, wie bei `CaptureProcessor`.

Alternative verworfen: den Recherche-Agenten generisch machen. Mehr Aufwand, kein Nutzen für zwei kleine Textfunktionen.

### 2. Zwei Endpunkte plus Statusabfrage
- `GET /api/food-pairing/status` → `{ available: bool }`, damit das Frontend die Funktion ohne Fehlversuch ausblenden oder deaktivieren kann.
- `POST /api/wines/{id}/food-pairings` → bis zu fünf Gerichte mit Begründung.
- `POST /api/food-pairings/wine-for-meal` mit Body `{ "meal": "..." }` → bis zu drei Weine aus dem Keller mit Begründung.

Alle Endpunkte liegen unter `RequireAuthorization()`. Der Keller wird im Backend geladen, nicht vom Client übergeben. So kann die Anfrage nur Weine des angemeldeten Benutzers enthalten. Das erfüllt die Anforderung aus `food-wine-search`.

### 3. Datenauswahl für den Prompt (Datenschutz)
Ein eigenes DTO `PairingWine` (Name, Jahrgang, Erzeuger, Typ, Rebsorten mit Anteil, Land, Region, Trinkfenster von/bis, Anzahl Flaschen). Es enthält bewusst keine Notizen, Barcodes, Preise, Bilder oder Lagerorte. Das DTO wird im Application-Layer aus dem Domain-Modell gemappt, damit der Agent nie das volle `Wine` sieht.

### 4. Antwortformat
Systemprompt verlangt ein JSON-Objekt `{ "items": [{ "title": string, "reason": string, "wineId"?: string }] }`. `wineId` nur bei der Weinsuche und nur aus der übergebenen Liste erlaubt. Ein Reader validiert: unbekannte `wineId` wird verworfen; nicht parsebare Antwort ergibt Fehler `PairingUnavailable`, nie eine erfundene Liste. Die Obergrenzen (5 bzw. 3) werden im Reader erzwungen.

### 5. Prompt-Regeln
- Nur Angaben aus den übergebenen Daten verwenden; fehlende Angaben nicht erfinden.
- Antwort auf Deutsch.
- Bei der Weinsuche: Ist kein Wein passend, `items` leer lassen und einen kurzen `note` ausgeben (Feld `note?: string`).

### 6. Fehler und Leerzustände
- Kein Schlüssel → Status `available: false`; Endpunkte antworten mit `409` und Meldung „nicht eingerichtet“.
- Leerer Keller bei der Weinsuche → Anfrage gar nicht senden; Antwort mit Hinweis.
- Anthropic-Fehler → `502` mit Meldung; das Frontend behält die Eingabe.

### 7. Frontend
- `pages/wine-detail`: neuer Abschnitt „Passendes Essen“ mit Schaltfläche, Ladezustand, Liste. Keine Speicherung.
- `pages/food-search`: Textfeld (Pflicht, getrimmt), Button „Wein vorschlagen“, Ergebnisliste mit Link auf `/wines/:id`. Route `food`, Titel „Wein zum Essen – Weinkeller“.
- `app.html`: Navigationspunkt „Wein zum Essen“ im bestehenden Muster der anderen Einträge.

## Risks / Trade-offs

- **Kosten pro Anfrage**: Haiku ist günstig, aber jede Anfrage ist bezahlt. Mitigation: Ausführung nur auf Klick, keine automatische Vorschau. Ein Tageslimit wie bei der Fotoerfassung (`CaptureService`-Quota) ist optional und nicht Teil dieses Vorschlags.
- **Halluzinierte Weine**: Mitigation durch `wineId`-Validierung gegen die übergebene Liste.
- **Lange Kellerlisten**: Ein großer Keller erhöht Tokenzahl. Mitigation: nur Weine mit `Quantity > 0`; bei sehr vielen Weinen (Grenzwert offen, siehe unten) später Vorfilterung.
- **Navigationskonflikt**: `app.html` wird auch im offenen Änderungsordner `show-cellar-room-in-mobile-nav` geändert. Vor der Umsetzung Reihenfolge klären.

## Migration Plan

Keine Datenmigration. Deployment: neue Endpunkte und Seite; ohne API-Schlüssel bleibt alles deaktiviert. Rollback durch Entfernen der Route und der Endpunkte.

## Open Questions

- Soll die Weinsuche Weine nach Trinkreife filtern (nur Weine im Trinkfenster bevorzugen) oder nur als Begründung berücksichtigen? Annahme für diesen Vorschlag: nur Begründung, kein harter Filter.
- Bis zu welcher Kellergröße wird die Liste ungefiltert an das Modell geschickt? Vorschlag: vorerst ohne Grenze, bei Bedarf Grenzwert nachziehen.
