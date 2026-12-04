## 1. Backend

- [x] 1.1 `RackType`-Enum in `WineCellar.Domain` anlegen, `Rack.Type` + Setzen in `Set(...)` (Default `Closed`)
- [x] 1.2 EF-Konfiguration und Migration `AddRackType` (int, Default 0)
- [x] 1.3 `SaveRackRequest` und Regal-DTOs (Übersicht, Details) um `type` erweitern; String-Enum, unbekannter Wert → 400 mit verständlicher Meldung
- [x] 1.4 Reqnroll-Szenarien in `Weinregale.feature`: anlegen mit Typ, ohne Typ, unbekannter Typ, Typwechsel behält Belegung, Übersicht zeigt Typ

## 2. Frontend-Daten und Dialog

- [x] 2.1 `RackType` in `core/models.ts`, `RackSummary`/Rack-Details erweitern, `racks.ts` anpassen (+ Spec)
- [x] 2.2 Typauswahl (Segment-Buttons mit Piktogramm) im Regal-Dialog für Anlegen und Bearbeiten, Standard „Geschlossen“
- [x] 2.3 Typ in der Regalübersicht anzeigen

## 3. 3D-Darstellung

- [x] 3.1 Gestellaufbau aus `rack-3d.ts` in `shared/rack-frame.ts` (`buildRackFrame(type, rows, cols)`) auslagern, „Geschlossen“ unverändert
- [x] 3.2 Typ „Offen“: Seitenpfosten, Querleisten je Reihe, keine Rückwand/Trennwände (instanziert)
- [x] 3.3 Typ „Metallgitter“: Metallmaterial, Rahmen und Auflagestreben (instanziert)
- [x] 3.4 `rack-3d.ts` und `cellar-room-3d.ts` nutzen `buildRackFrame`; Neuaufbau bei Typwechsel
- [x] 3.5 Prüfen: Antippen, Reihen-Highlight, Flaschenzoom, Navigation bei allen Typen

## 4. Weinfass

- [x] 4.1 `BarrelSize`-Enum und `BarrelLayout` (Lagen, Plätze je Lage, Zeile → Fach/Lage, Koordinaten) in der Domain mit Unit-Tests für beide Größen
- [x] 4.2 `Rack`: beim Fass Größe Pflicht; Height/Width/Capacity/Contains/Footprint (Tiefe 40 cm) aus dem Layout; Typwechsel von/zu Fass nur bei leerem Regal
- [x] 4.3 Migration um `BarrelSize` ergänzen, DTOs/Request um `barrelSize`
- [x] 4.4 Reqnroll-Szenarien: Fass anlegen, Kapazität klein = 24 (12 + 12), groß > klein, gültiger/ungültiger Platz, Typwechsel mit Flaschen abgelehnt, Fass im Raum
- [x] 4.5 `core/barrel-layout.ts` (gespiegelt, gleiche Testwerte); Platzvorschlag auf gültige Plätze umstellen
- [x] 4.6 Regal-Dialog: bei „Weinfass“ Größe statt Höhe/Breite
- [x] 4.7 Raster-Ansicht: zentrierte Lagen unterschiedlicher Länge mit Fachboden-Trennlinie
- [x] 4.8 3D: Fass (Dauben, Reifen, Fachboden), Flaschen in versetzten Lagen, Hit-Boxen, Lagen-Highlight, Flaschenzoom/Navigation
- [x] 4.9 Kellerraum: Fass mit rundem Querschnitt und 40 cm Tiefe zeichnen und platzieren

## 5. Abnahme

- [x] 5.1 Alle Tests grün (`dotnet test`, `ng test`)
- [x] 5.2 Im Browser: je ein Regal pro Typ (inkl. kleinem und großem Fass) anlegen, in 3D und im Kellerraum ansehen, Typ wechseln mit Flaschen

## 6. Nachbesserungen

- [x] 6.1 Fass bauchiger, herausgezogene Fassflaschen mit mehr Abstand
- [x] 6.2 Fass nur 40 cm tief (vorderer Teil eines Fasses)
- [x] 6.3 Kellerraum: Kamera beim Ausfahren auf Flaschenhöhe, beim Einfahren zurück auf Augenhöhe (`rowViewPose` + Tests)
