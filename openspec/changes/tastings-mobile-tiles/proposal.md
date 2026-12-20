## Why

Die Kachelansicht im Verkostungsbuch ("Proben") ist für Desktop gebaut: Jede Kachel ist ein zweispaltiges Raster aus Titel/Etikett links und einer Seitenspalte rechts (Sterne, Quelle, Zeitpunkt, Bearbeiten-Knopf). Auf einem Handy (~360 px) bleibt für den Weinnamen wenig Platz, er bricht stark um, und die Seitenspalte macht jede Kachel hoch. Die Liste ist dadurch auf dem Smartphone mühsam zu überblicken.

## What Changes

- Auf schmalen Bildschirmen wird die Kachel einspaltig umgebaut: Etikett und Titel/Meta oben über die volle Breite, darunter eine Zeile mit Bewertung, Zeitpunkt und Quelle, ganz unten der Bearbeiten-Knopf.
- Der Bearbeiten-Knopf wird mobil zu einem ausreichend großen Tippziel (mind. 44 px) über die volle Kartenbreite bzw. als Icon-Knopf mit zugänglichem Namen.
- Etikettenbild wird mobil etwas größer, Notiz auf höchstens drei Zeilen gekürzt.
- Desktop/Laptop-Darstellung (ab 960 px) bleibt unverändert.
- Keine Änderungen an Daten, API oder Filter-/Tabellen-/Statistikansicht.

## Capabilities

### New Capabilities

(keine)

### Modified Capabilities

- `tasting-book`: Neue Anforderung an die mobile Darstellung der Kachelansicht.

## Impact

- `web/src/app/pages/tastings/tastings.ts` (Komponenten-Styles und ggf. Template-Struktur der Kachel).
- Ggf. Tests/Playwright-Check mit Mobil-Viewport; kein Backend, keine Migration.
