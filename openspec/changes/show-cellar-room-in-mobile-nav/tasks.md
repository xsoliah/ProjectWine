# Tasks

## 1. Navigation anpassen

- [x] 1.1 In `web/src/app/app.html` den Eintrag „Kellerraum“ (`routerLink="/cellar-room"`) ohne `[class.mobile-hidden]` schreiben; Reihenfolge bleibt direkt nach „Regale“.
- [x] 1.2 Prüfen, ob `app.css` für `.nav a.mobile-hidden` weiterhin benötigt wird (Entwürfe nutzt die Klasse noch) und die Regel unverändert lassen.

## 2. Layout auf dem Handy prüfen

- [x] 2.1 Bei 375 px Breite die untere Leiste mit allen Einträgen (inkl. „Entwürfe“ mit Badge) im Browser-Vorschau prüfen: keine horizontale Scrollleiste, keine umbrechende Beschriftung.
- [x] 2.2 Falls „Kellerraum“ umbricht oder abgeschnitten wird: Schriftgröße oder Icon-Abstand im Handy-Breakpoint in `app.css` minimal anpassen und erneut prüfen.
- [x] 2.3 Prüfen, dass die Tipp-Fläche jedes Eintrags mindestens 2,75 rem hoch bleibt.

## 3. Verhalten prüfen

- [ ] 3.1 Auf dem Handy von einer anderen Seite aus „Kellerraum“ antippen und prüfen, dass die Seite öffnet und der Eintrag als aktuelle Seite markiert ist.
- [ ] 3.2 Auf dem Handy auf „Übersicht“ bzw. „Regale“ prüfen, dass „Kellerraum“ sichtbar ist.
- [ ] 3.3 Am Desktop (ab 960 px) prüfen, dass sich die Seitenleiste nicht verändert hat.
- [ ] 3.4 Prüfen, dass „Entwürfe“ weiterhin nur bei vorhandenen Entwürfen erscheint.
