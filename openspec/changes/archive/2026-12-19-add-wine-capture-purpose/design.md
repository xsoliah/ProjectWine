## Context

Siehe proposal.md – Why. Heute gibt es drei getrennte Einstiege: `/wines/new` (Katalogsuche `app-catalog-search`, Barcode, Foto-Entwurf über `app-photo-capture`, Formular, danach `app-placement-step`), die Verkostungsmaske (`tasting-edit`, verknüpft optional `catalogWineId`) und Foto-Entwürfe mit `CaptureTarget` Keller/Verkostung (`draft-review`). Der Katalog (`CatalogService`: Suche per Text/Barcode/Foto, `POST catalog/{id}/cellar`) ist die gemeinsame Grundlage. `simplify-mobile-navigation` bringt den Tab „Hinzufügen“ (zeigt derzeit auf `/wines/new`) und die Mehr-Seite.

## Goals / Non-Goals

**Goals:**
- Ein Ablauf „finden → Zweck wählen“ auf einer neuen Seite, der die vorhandenen Bausteine wiederverwendet.
- Merkliste als kleine, private Liste von Katalogweinen.
- Foto-Entwürfe mit drittem Ziel „Merkliste“.

**Non-Goals:**
- Kein Umbau von `/wines/new` und der Verkostungsmaske über das Vorbelegen hinaus.
- Keine Freigabe der Merkliste für Freunde, keine Preise oder Händler, keine Erinnerungen.
- Kein neuer Suchalgorithmus; die Katalogsuche bleibt, wie sie ist.

## Decisions

- **Neue Seite `/add`** (`pages/add-wine`) mit zwei Zuständen: *Suche* (Textfeld mit Katalogtreffern, „Barcode scannen“, Barcode-Eingabe, „Etikett fotografieren“) und *Treffer* (Weinkarte + drei Zweck-Knöpfe). Ohne Treffer zeigt die Karte die bekannten Angaben (Barcode, Suchtext oder Foto-Vorschau) und dieselben drei Knöpfe. Der Tab „Hinzufügen“ zeigt auf `/add`; `mobileTab()` ordnet `/add` dem Tab „Hinzufügen“ zu. Alternative (Zweckwahl in `/wines/new` einbauen) verworfen: Die Seite ist schon voll und ist der Keller-Einstieg auf dem Desktop.
- **Katalogsuche wiederverwenden**: Die Suchlogik von `app-catalog-search` wird so getrennt, dass sie einen gewählten Katalogwein ausgibt, statt sofort einzulagern (neuer Output `picked`, bisheriges `taken` bleibt für `/wines/new`).
- **Etikettfoto**: Erst Katalogsuche per Foto (vorhandener Weg „vorgeschlagen, bevor eine neue Recherche startet“). Ohne Treffer wird das Foto im Ablauf gehalten und erst nach der Zweckwahl mit dem passenden `CaptureTarget` als Entwurf gestartet – so verbraucht nur ein echter Entwurf Kontingent.
- **Einlagern**: vorhandenes `POST catalog/{id}/cellar` mit Flaschenanzahl (fügt bei vorhandenem Kellereintrag Flaschen hinzu), danach `app-placement-step` wie in `/wines/new`. Ohne Treffer Weiterleitung nach `/wines/new` mit Barcode als Query-Parameter bzw. Foto-Entwurf mit Ziel Keller.
- **Verkosten**: Navigation nach `/tastings/new?catalogWine=<id>`; `tasting-edit` liest den Parameter, lädt den Katalogwein (`GET catalog/{id}`) und belegt Name, Weingut, Jahrgang, Typ, Rebsorten und `catalogWineId` vor.
- **Merkliste im Backend**: Entität `WatchlistEntry` (Id, UserId, CatalogWineId, Note, CreatedAt), eindeutiger Index (UserId, CatalogWineId), EF-Migration. `WatchlistService` + `WatchlistEndpoints`: `GET watchlist`, `POST watchlist` (catalogWineId, note; 409 bei Duplikat), `PATCH watchlist/{id}` (Notiz), `DELETE watchlist/{id}`; nur eigene Einträge (sonst 404). Die Antwort enthält die Katalogdaten inklusive Etikett wie bei Verkostungen.
- **Merken ohne Treffer von Hand**: Kurzes Formular legt über den vorhandenen Katalog-Anlegeweg einen Katalogwein an und ruft danach `POST watchlist`.
- **Capture-Ziel `Watchlist`**: neuer Wert in `CaptureTarget`. `draft-review` zeigt für dieses Ziel die Stammdaten ohne Flaschenanzahl und mit „Merken“; Übernehmen nutzt den vorhandenen Katalogabgleich (vorhandenen Katalogwein verwenden oder neu anlegen) und legt den Merklisteneintrag an. Entwurfsliste kennzeichnet das Ziel.
- **Zusammenführen und Aufräumen**: `CatalogMerger` hängt Merklisteneinträge auf den verbleibenden Katalogwein um (Duplikate je Benutzer werden zusammengelegt); `AccountCleanupService` löscht die Merkliste eines entfernten Kontos.
- **Erreichbarkeit**: Mehr-Seite bekommt in der Gruppe „Keller“ den Eintrag „Merkliste“; die Desktop-Seitenleiste bekommt „Merkliste“ nach „Archiv“; `section()`/`mobileTab()` ordnen `/watchlist` „Mehr“ bzw. dem neuen Desktop-Eintrag zu.

## Risks / Trade-offs

- **Zwei Wege zum Einlagern** (`/add` und `/wines/new`) → doppelter Pflegeaufwand; gemildert, weil beide dieselben Bausteine nutzen.
- **Foto im Zwischenzustand** geht bei Seitenwechsel vor der Zweckwahl verloren → akzeptiert; die Zweckwahl folgt direkt auf die Suche.
- **Abhängigkeit von `simplify-mobile-navigation`**: Ohne diesen Change gibt es keinen Tab „Hinzufügen“; `/add` ist dann nur per Link erreichbar. Reihenfolge: erst jenen mergen und archivieren.
- **Merkliste im Katalog-Merge** ist eine neue Stelle, die beim Zusammenführen vergessen werden könnte → eigener Test.

## Migration Plan

Neue Tabelle per EF-Migration, keine Änderung bestehender Daten; neuer Enum-Wert ist rückwärtskompatibel. Rollback: Revert und Migration zurücknehmen.
