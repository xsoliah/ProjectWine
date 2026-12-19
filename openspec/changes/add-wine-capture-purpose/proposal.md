## Why

Wer unterwegs einen Wein scannt, weiß oft erst danach, was er damit will: einlagern, gerade verkosten oder einfach nur merken. Heute muss man das vorher entscheiden (Keller → „Wein hinzufügen“, Verkostungen → „Verkostung erfassen“), und zum bloßen Merken gibt es gar keinen Ort. Der neue mobile Tab „Hinzufügen“ aus `simplify-mobile-navigation` soll deshalb einen gemeinsamen Einstieg bekommen: erst finden, dann Zweck wählen.

## What Changes

- **Neuer Hinzufügen-Ablauf** (neue Seite, Ziel des Tabs „Hinzufügen“): Schritt 1 sucht den Wein über Katalogsuche (Text), Barcode (Scan oder Eingabe) oder Etikettfoto. Schritt 2 zeigt den gefundenen Wein und fragt nach dem Zweck: **Einlagern**, **Verkosten** oder **Merken**.
  - **Einlagern**: Flaschenanzahl wählen, Wein in den Keller übernehmen, danach der bestehende Schritt „Einlagern“ (Regalplatz). Ist der Wein schon im Keller, werden Flaschen hinzugefügt.
  - **Verkosten**: Die Verkostungsmaske öffnet sich mit dem Katalogwein vorbelegt; erst Speichern legt die Verkostung an.
  - **Merken**: Der Wein kommt auf die Merkliste.
- **Kein Treffer im Katalog**: Der Zweck wird trotzdem gewählt. Einlagern führt in die bisherige Erfassung (Formular bzw. Foto-Entwurf mit Ziel „Keller“), Verkosten in die Verkostungsmaske bzw. einen Foto-Entwurf mit Ziel „Verkostung“, Merken in einen Foto-Entwurf mit dem neuen Ziel „Merkliste“ oder ein kurzes Formular.
- **Neue Merkliste**: eigene Seite mit den gemerkten Weinen (Etikett, Name, Weingut, Jahrgang, Datum, optionale Notiz). Von dort: Einlagern, Verkosten, Entfernen. Gespeichert im Backend, nur für den Benutzer selbst sichtbar. Erreichbar über „Mehr“ (Gruppe Keller) und auf dem Desktop über einen neuen Eintrag „Merkliste“ in der Seitenleiste.
- **Foto-Entwürfe** bekommen ein drittes Ziel „Merkliste“: Übernehmen legt (falls nötig) den Katalogwein an und setzt ihn auf die Merkliste, ohne Kellereintrag.
- Die bisherigen Einstiege bleiben: „Wein hinzufügen“ im Keller (`/wines/new`) und „Verkostung erfassen“ funktionieren unverändert.

## Capabilities

### New Capabilities

- `wine-add-flow`: Gemeinsamer Hinzufügen-Ablauf – Wein finden, dann Zweck (Einlagern, Verkosten, Merken) wählen.
- `wine-watchlist`: Persönliche Merkliste von Katalogweinen mit Übergang zu Einlagern und Verkosten.

### Modified Capabilities

- `photo-capture`: Ziel des Entwurfs um „Merkliste“ erweitert; Übernehmen eines solchen Entwurfs setzt den Wein auf die Merkliste.

## Impact

- Frontend (`web/src/app`): neue Seiten für den Hinzufügen-Ablauf und die Merkliste, Routen, Tab „Hinzufügen“ zeigt auf den neuen Ablauf, Eintrag in „Mehr“ und Desktop-Seitenleiste, Verkostungsmaske nimmt einen vorbelegten Katalogwein an, Entwurf prüfen für Ziel „Merkliste“.
- Backend (`src/`): neue Entität Merklisteneintrag (Benutzer, Katalogwein, Notiz, Zeitpunkt) mit Migration, Endpunkte zum Lesen, Anlegen und Entfernen; Erfassungsziel `Watchlist` im Capture-Ablauf.
- Abhängigkeit: setzt `simplify-mobile-navigation` voraus (Tab „Hinzufügen“, Mehr-Seite) und ist nach diesem zu archivieren.

## Annahmen (bitte prüfen)

- Die Merkliste ist privat und erscheint nicht im Feed und nicht im Profil für Freunde.
- Ein Wein steht höchstens einmal auf der Merkliste; erneutes Merken meldet „schon gemerkt“.
- Einlagern oder Verkosten aus der Merkliste entfernt den Eintrag nicht automatisch; man entfernt ihn selbst.
- Der Zweck wird nach der Suche gewählt; bei Foto ohne Katalogtreffer startet die Recherche erst nach der Zweckwahl.
