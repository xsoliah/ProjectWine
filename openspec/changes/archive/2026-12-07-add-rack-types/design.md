## Context

`Rack` (Domain) kennt nur Name, Höhe, Breite und Platzierung. Das 3D-Gestell wird in `web/src/app/shared/rack-3d.ts` (`buildFrame`-Bereich, ca. Z. 836 ff.: Böden, Trennwände, Rückwand als `InstancedMesh`) und vereinfacht in `cellar-room-3d.ts` gebaut. Maße: Fach 12 cm, Tiefe 38 cm (`CellarRoom`).

## Goals / Non-Goals

**Goals:** drei Gestell-Typen (geschlossen, offen, Metallgitter) plus Weinfass; gleiche Geometrie der Fächer; bestehende Regale unverändert.
**Non-Goals:** andere Fachgrößen, Rautenregale, Farbwahl, mehrere Flaschen pro Fach.

## Decisions

- **Enum `RackType { Closed = 0, Open = 1, Metal = 2, Barrel = 3 }`** als int-Spalte mit Default 0 → Migration ohne Datenanpassung. API als String (`"closed" | "open" | "metal"`) per JSON-Enum-Konverter; fehlendes Feld = `closed`. Alternative „freie Stilparameter“ verworfen: zu viel UI für wenig Nutzen.
- **Gestell als austauschbarer Baustein**: in `rack-3d.ts` eine Funktion `buildRackFrame(type, rows, cols)` → liefert Meshes + Disposables; Flaschen, Hit-Boxen und Reihen-Highlight bleiben typunabhängig. Dieselbe Funktion (in eigener Datei `rack-frame.ts`) nutzt `cellar-room-3d.ts`, damit Raum und Einzelansicht gleich aussehen.
- **Offen**: zwei Querleisten (vorn/hinten) je Reihenunterkante, Seitenpfosten an den 4 Ecken plus alle ~4 Spalten ein Zwischenpfosten zur Stabilitätsoptik. Flaschen liegen in Mulden → leichte Absenkung nicht nötig, Position bleibt.
- **Metallgitter**: dünne Zylinder/Boxen (Ø ~0,03 Zelle) als Auflagestreben, dunkles Metallmaterial (`MeshStandardMaterial`, metalness 0.7), Rahmen aus vier Eckstäben.
- **Hit-Test** bleibt über die unsichtbaren Fach-Boxen – funktioniert damit ohne Trennwände.
- **Typauswahl**: Segment-Buttons mit kleinem Piktogramm im Regal-Dialog (anlegen/bearbeiten).

- **Weinfass auf das bestehende Fachmodell abbilden** statt eines neuen Datenmodells: `RackSlot.Row/Column` bleiben. Zeile = Lage über beide Fächer von oben nach unten durchnummeriert, Spalte = Position in der Lage. Ein reines Layout-Modul `BarrelLayout` (Domain, gespiegelt in `web/src/app/core/barrel-layout.ts`) liefert für eine Fassgröße: Lagen je Fach, Plätze je Lage, Zuordnung Zeile → (Fach, Lage) und die Koordinaten jedes Platzes. `Rack.Contains`, `Capacity` und `FootprintAt` fragen beim Fass das Layout. Height/Width werden aus dem Layout gesetzt (Anzahl Lagen / breiteste Lage), damit Übersicht und bestehende Abfragen weiter funktionieren.
- **Geometrie**: Flaschen-Ø 8 cm (Platz auch für Burgunderflaschen), Fachboden 2 cm, dicht gepackt (hexagonal): Lagenabstand d·√3/2, jede Lage um d/2 versetzt; gültig sind alle Plätze, deren Flaschenkreis ganz im Innenkreis und ober- bzw. unterhalb des Fachbodens liegt. Pyramiden-Stapel je Fach: jede Lage hat eine Flasche weniger als die darunterliegende (vom Fachboden aus gesehen). Klein: Innen-Ø 50 cm → je Fach 5/4/3 = 12, gesamt 24 (entspricht der Schätzung am realen Fass eines Bekannten: ca. 12 oben + 12 unten). Groß: Innen-Ø ca. 64 cm → je Fach etwa 7/6/5/(3–4) ≈ 20, gesamt ca. 40; der genaue Wert ergibt sich aus der Berechnung und wird im Test festgeschrieben. Grundfläche im Raum: Außen-Ø (Innen-Ø + 2 × 3 cm Dauben) × 40 cm. Tiefe 40 cm (`BarrelDepthCm`).
- **Fassgröße** als Enum `BarrelSize { Small, Large }`, nullable Spalte; nur beim Fass gesetzt und dort Pflicht.
- **Typwechsel von/zu Weinfass nur bei leerem Regal**, weil Platzkoordinaten nicht übertragbar sind; zwischen den Gestell-Typen bleibt der Wechsel frei.
- **3D**: `buildBarrelFrame(size)` – Dauben über Lathe (leicht bauchig, offen, innen sichtbar), 2–4 dunkle Metallreifen, Fachboden als Box; Flaschenpositionen aus dem Layout statt aus Zeile × Spalte. Hit-Boxen je Platz; Reihen-Highlight wird zum Lagen-Highlight (Lage = Zeile).
- **Raster-Ansicht**: Lagen als zentrierte Zeilen unterschiedlicher Länge, Trennlinie für den Fachboden.
- **Platzvorschlag**: nutzt die Liste gültiger Plätze aus dem Layout statt Höhe × Breite.

## Risks / Trade-offs

- Mehr Geometrie bei großen offenen/Metall-Regalen → Instancing für Leisten/Streben verwenden.
- Das Fass greift in viele Stellen ein, die bisher Höhe × Breite annehmen (Kapazität, Platzvorschlag, Raster, 3D, Navigation) → zentral über das Layout-Modul kapseln und mit Tests absichern; bei Bedarf nach den Gestell-Typen als zweiten Schritt umsetzen.
- Ohne Rückwand sieht man im Kellerraum durch das Regal → gewollt, aber Licht/Schatten prüfen.

## Migration Plan

EF-Migration `AddRackType` (`Type` int, not null, default 0; `BarrelSize` int, nullable). Rollback: Spalte entfernen; Frontend behandelt fehlendes Feld als `closed`.

## Umsetzungsnotiz

Die Lagenbreiten sind fest hinterlegt (klein 3/4/5 | 5/4/3 = 24, groß 4/5/6/7 | 7/6/5/4 = 44) statt aus dem Durchmesser berechnet; der Innendurchmesser ergibt sich umgekehrt aus den Flaschenpositionen (klein außen 65 cm, groß 81 cm, inklusive 4 cm Bauch je Seite). Meldungen über automatisch freigegebene Fächer (Entnahme ohne Fachangabe) nennen beim Fass weiterhin „Reihe/Spalte“.
