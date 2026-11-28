# Design

## Context

Die Navigation ist in `web/src/app/app.html` definiert. Sie besteht aus einem `<nav>` mit Links; auf dem Handy (unter 960 px) ist sie eine feste untere Leiste mit gleich breiten Spalten (`grid-auto-flow: column`, `minmax(0, 1fr)`), ab 960 px eine Seitenleiste. Der Eintrag „Kellerraum“ hat die Klasse `mobile-hidden`. In `web/src/app/app.css` blendet sie auf dem Handy aus, solange die Route `/cellar-room` nicht aktiv ist (`section() !== 'cellar-room'`). Die Desktop-Ansicht ist davon nicht betroffen. Motivation: siehe proposal.md.

Auf dem Handy sind damit im Normalfall fünf Einträge sichtbar (Übersicht, Keller, Regale, Archiv, Einstellungen), mit „Entwürfe“ sechs. Mit „Kellerraum“ werden es bis zu sieben.

## Goals / Non-Goals

**Goals:**
- „Kellerraum“ ist auf dem Handy immer sichtbar, direkt nach „Regale“.
- Die Leiste bleibt auf einem 375 px breiten Handy lesbar und bedienbar.

**Non-Goals:**
- Keine Umstrukturierung der Navigation (keine Gruppierung, kein „Mehr“-Menü, keine Verschiebung von Einträgen in ein Overflow-Menü).
- Keine Änderung der Routen oder der Seite „Kellerraum“ selbst.
- Keine Änderung am Desktop-Layout.

## Decisions

**1. `mobile-hidden` am Kellerraum-Eintrag entfernen.**
Der Eintrag bekommt keine Ausblendlogik mehr. Die Logik für „Entwürfe“ bleibt unverändert.
- Alternative: Kellerraum in ein „Mehr“-Menü verschieben. Verworfen, weil der Nutzer ausdrücklich dieselbe Anordnung wie im Web will und ein zusätzlicher Tipp den Zugang erschwert.

**2. Keine Änderung am Grid, sondern Prüfung der Breite.**
Die Spalten sind bereits gleich breit (`minmax(0, 1fr)`), daher passt sich die Leiste an sieben Einträge automatisch an. Die Schrift ist auf dem Handy bereits auf 0,6875 rem verkleinert. Ob das bei 375 px ohne Umbruch der Beschriftung funktioniert, wird während der Umsetzung geprüft. Falls „Kellerraum“ umbricht, wird die Schrift im Handy-Breakpoint ggf. minimal verkleinert oder das Icon kompakter dargestellt. Dafür ist keine neue Komponente nötig.

**3. Test im bestehenden Browser-Setup.**
Die Sichtbarkeit wird über das gerenderte DOM bzw. die Browser-Vorschau bei 375 px Breite geprüft, nicht über Unit-Tests, weil die Regel rein im Template und CSS liegt.

## Risks / Trade-offs

- [Zu enge Leiste bei sieben Einträgen] → Bei 375 px Breite mit Browser-Vorschau prüfen; Schriftgröße im Handy-Breakpoint als Fallback anpassen.
- [Mehr Einträge verringern die Tipp-Fläche pro Eintrag] → Jeder Eintrag bleibt bei mindestens 2,75 rem Höhe (siehe Spec „Navigation bleibt auf dem Handy bedienbar“); die Breite sinkt, die Höhe nicht.
- [Entwürfe-Eintrag verschwindet je nach Zustand] → Die Position von „Kellerraum“ ist fest direkt nach „Regale“, unabhängig davon, ob „Entwürfe“ sichtbar ist.

## Migration Plan

Keine Daten- oder Schemaänderung. Deployment wie bei jeder Frontend-Änderung. Rollback durch Wiederherstellen des Attributs `[class.mobile-hidden]` am Eintrag.

## Open Questions

Keine.
