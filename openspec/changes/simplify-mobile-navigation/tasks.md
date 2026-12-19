## 1. Navigationsleiste

- [x] 1.1 `app.html`: Links in gemeinsame, `desktop-only`- und `mobile-only`-Gruppen aufteilen; mobil genau „Keller“, „Proben“, „Hinzufügen“ (runder Knopf), „Feed“, „Mehr“; Abzeichen für fertige Entwürfe auf „Keller“
- [x] 1.2 `app.ts`: `mobileTab()` ergänzen (Reihenfolge der Präfixe beachten), `section()` für den Desktop unverändert lassen
- [x] 1.3 `app.css`: alte Mobil-Sonderregeln (`mobile-hidden`, `also-active`, `label-short`, Schriftverkleinerung) entfernen, `mobile-only` ab 960 px ausblenden, Tab-Schrift lesbar halten (mind. 2,75 rem hoch)

## 2. Umschalter und Mehr-Seite

- [x] 2.1 Komponente `app-section-switch` (zwei bis vier Einträge, Segmented Control, markierter Eintrag, ab 960 px ausgeblendet) anlegen
- [x] 2.2 Umschalter „Übersicht | Weine | Regale | Raum“, „Verkostungen | Essen“ und „Feed | Freunde“ einbinden; `app-social-tabs` entfernen; Kellerraum-Knopf auf Regale mobil ausblenden
- [x] 2.3 Seite `pages/more` mit Gruppen Keller (Archiv) und App (Einstellungen), je mit Beschreibung; Entwürfe-Karte mit Zähler auf der Übersicht (nur mobil) anlegen; Route `more` unter `authGuard` in `app.routes.ts`

## 3. Prüfung

- [x] 3.1 Frontend-Build und vorhandene Tests grün (`ng build`, ggf. `ng test`)
- [x] 3.2 Im Browser bei 375 px: genau fünf Tabs ohne Scrollen, jeder ≥ 2,75 rem hoch; Umschalter Übersicht↔Weine↔Regale↔Raum, Verkostungen↔Essen und Feed↔Freunde; „Mehr“ mit Archiv, Einstellungen; Abzeichen am Tab „Keller“ und Entwürfe-Karte bei Entwürfen; aktiver Tab auf allen zugeordneten Seiten richtig (auch „Proben“ auf „Verkostung per Foto“)
- [x] 3.3 Im Browser bei 1440 px: Seitenleiste unverändert, kein „Mehr“-Tab, keine Umschalter
