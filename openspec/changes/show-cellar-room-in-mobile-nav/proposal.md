# Proposal

## Why

In der mobilen Ansicht erscheint der Menüpunkt „Kellerraum“ (3D-Kelleransicht) nur, wenn er gerade aktiv ist. Im Web ist er dagegen immer sichtbar, direkt neben „Regale“. Dadurch finden Nutzer auf dem Handy die Kellerraum-Ansicht nicht zuverlässig. Sie soll auf dem Handy genauso erreichbar sein wie auf dem Desktop.

## What Changes

- Der Menüpunkt „Kellerraum“ in der mobilen Navigationsleiste ist immer sichtbar und steht direkt nach „Regale“, wie in der Web-Ansicht.
- Die bisherige Ausblendung (`mobile-hidden`) für „Kellerraum“ entfällt.
- Die Navigationsleiste auf dem Handy enthält damit einen zusätzlichen Eintrag. Die Beschriftung bleibt kurz („Kellerraum“), damit sie in die Leiste passt.
- Der Eintrag „Entwürfe“ bleibt wie bisher nur sichtbar, wenn Entwürfe vorhanden sind.
- Nicht betroffen: Desktop-Navigation, Routen, Inhalt der Kellerraum-Seite.

## Capabilities

### New Capabilities
- `app-navigation`: Hauptnavigation der Anwendung (Seitenleiste auf dem Desktop, untere Leiste auf dem Handy), einschließlich welche Einträge in welcher Ansicht sichtbar sind.

### Modified Capabilities
<!-- Keine: Die bestehende Spezifikation „cellar-statistics“ nennt nur Beispiel-Einträge der Navigation und ändert keine Anforderung. -->

## Impact

- Frontend: `web/src/app/app.html` (Navigationseintrag „Kellerraum“ ohne `mobile-hidden`), ggf. `web/src/app/app.css` (Anpassung der Breite/Schrift der mobilen Leiste bei sieben bis acht Einträgen).
- Keine API-, Daten- oder Backend-Änderungen.
- Annahme: Mit „Kelleransicht“ ist der Menüpunkt „Kellerraum“ gemeint (Route `/cellar-room`). Die Liste „Keller“ ist bereits mobil sichtbar.
