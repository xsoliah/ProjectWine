## 1. Backend

- [ ] 1.1 `RackType`-Enum in `WineCellar.Domain` anlegen, `Rack.Type` + Setzen in `Set(...)` (Default `Closed`)
- [ ] 1.2 EF-Konfiguration und Migration `AddRackType` (int, Default 0)
- [ ] 1.3 `SaveRackRequest` und Regal-DTOs (Übersicht, Details) um `type` erweitern; String-Enum, unbekannter Wert → 400 mit verständlicher Meldung
- [ ] 1.4 Reqnroll-Szenarien in `Weinregale.feature`: anlegen mit Typ, ohne Typ, unbekannter Typ, Typwechsel behält Belegung, Übersicht zeigt Typ

## 2. Frontend-Daten und Dialog

- [ ] 2.1 `RackType` in `core/models.ts`, `RackSummary`/Rack-Details erweitern, `racks.ts` anpassen (+ Spec)
- [ ] 2.2 Typauswahl (Segment-Buttons mit Piktogramm) im Regal-Dialog für Anlegen und Bearbeiten, Standard „Geschlossen“
- [ ] 2.3 Typ in der Regalübersicht anzeigen

## 3. 3D-Darstellung

- [ ] 3.1 Gestellaufbau aus `rack-3d.ts` in `shared/rack-frame.ts` (`buildRackFrame(type, rows, cols)`) auslagern, „Geschlossen“ unverändert
- [ ] 3.2 Typ „Offen“: Seitenpfosten, Querleisten je Reihe, keine Rückwand/Trennwände (instanziert)
- [ ] 3.3 Typ „Metallgitter“: Metallmaterial, Rahmen und Auflagestreben (instanziert)
- [ ] 3.4 `rack-3d.ts` und `cellar-room-3d.ts` nutzen `buildRackFrame`; Neuaufbau bei Typwechsel
- [ ] 3.5 Prüfen: Antippen, Reihen-Highlight, Flaschenzoom, Navigation bei allen Typen

## 4. Weinfass

- [ ] 4.1 `BarrelSize`-Enum und `BarrelLayout` (Lagen, Plätze je Lage, Zeile → Fach/Lage, Koordinaten) in der Domain mit Unit-Tests für beide Größen
- [ ] 4.2 `Rack`: beim Fass Größe Pflicht; Height/Width/Capacity/Contains/Footprint (Tiefe 90 cm) aus dem Layout; Typwechsel von/zu Fass nur bei leerem Regal
- [ ] 4.3 Migration um `BarrelSize` ergänzen, DTOs/Request um `barrelSize`
- [ ] 4.4 Reqnroll-Szenarien: Fass anlegen, Kapazität klein = 24 (12 + 12), groß > klein, gültiger/ungültiger Platz, Typwechsel mit Flaschen abgelehnt, Fass im Raum
- [ ] 4.5 `core/barrel-layout.ts` (gespiegelt, gleiche Testwerte); Platzvorschlag auf gültige Plätze umstellen
- [ ] 4.6 Regal-Dialog: bei „Weinfass“ Größe statt Höhe/Breite
- [ ] 4.7 Raster-Ansicht: zentrierte Lagen unterschiedlicher Länge mit Fachboden-Trennlinie
- [ ] 4.8 3D: Fass (Dauben, Reifen, Fachboden), Flaschen in versetzten Lagen, Hit-Boxen, Lagen-Highlight, Flaschenzoom/Navigation
- [ ] 4.9 Kellerraum: Fass mit rundem Querschnitt und 90 cm Tiefe zeichnen und platzieren

## 5. Abnahme

- [ ] 5.1 Alle Tests grün (`dotnet test`, `ng test`)
- [ ] 5.2 Im Browser: je ein Regal pro Typ (inkl. kleinem und großem Fass) anlegen, in 3D und im Kellerraum ansehen, Typ wechseln mit Flaschen
