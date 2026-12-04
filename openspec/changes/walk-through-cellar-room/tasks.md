# Tasks

## 1. Gemeinsame Bausteine herauslösen

- [x] 1.1 Bauen, Synchronisieren, Ausfahren (`applyPull`/`placeSlot`) und Flaschentreffer aus `rack-3d.ts` in eine Klasse `RackModel` (`shared/rack-model.ts`) ohne eigene Kamera und ohne Renderer verschieben; `Rack3d` nutzt sie. Prüfen: `npm test` grün, im Browser Regal-Einzelansicht unverändert (Reihe ausfahren, Flasche zoomen, blättern, Etiketten, Formen)
- [x] 1.2 Weinbeschreibungsleiste aus `pages/rack-detail/` als `shared/bottle-sheet` herauslösen (Inputs `slot`, `wine`, `position`, `readonly`; Outputs für Vorherige/Nächste, Fach-Aktionen, Zum Wein, Schließen); `rack-detail` nutzt sie. Prüfen: vorhandene Tests grün, im Browser Leiste in der Regalansicht unverändert, auch per Tastatur

## 2. Gehen im Raum

- [x] 2.1 `shared/cellar-room-walk.ts` mit reinen Funktionen anlegen: Hindernisse aus Raummaßen und Regalplatzierungen (inkl. Drehung, 25 cm Abstand), `resolveWalk` mit Gleiten nach Achsen, letzter freier Punkt für Tipp-Ziele, Startpunkt nahe der Raummitte mit Blick zum nächsten Regal. Prüfen: Unit-Tests für Wand, Regal, gedrehtes Regal, Ecke, Tür und Raum ohne Regale
- [x] 2.2 `WalkController` in `cellar-room-3d.ts`: Position, Yaw/Pitch (Pitch begrenzt), W/A/S/D und Pfeiltasten am Canvas-Container, Ziehen zum Umsehen, bildratenunabhängige Bewegung (~1,2 m/s, ~150 ms Beschleunigung), Augenhöhe 1,60 m, Umschalten zwischen `OrbitControls` und `WalkController` mit `flyTo`. Prüfen: im Browser gehen, umsehen und Kollision an Wand und Regal; Tasten im Eingabefeld bewegen nichts
- [x] 2.3 Tipp auf den Boden: weich zum Ziel gehen (bzw. bis zum letzten freien Punkt), jede andere Bewegungseingabe bricht ab, „Bewegung reduzieren“ springt direkt hin. Prüfen: im Browser einschließlich Abbruch und reduzierter Bewegung
- [x] 2.4 Touch-Joystick als DOM-Overlay (nur `pointer: coarse`, `touch-action: none`, eigene Pointer-ID), Geschwindigkeit nach Auslenkung, gleichzeitiges Wischen zum Umsehen; der Joystick verdeckt die Leiste nicht. Prüfen: im Browser mit Mobil-Emulation (375 × 812) gehen und gleichzeitig wischen

## 3. Seite „Kellerraum“

- [x] 3.1 Umschalter „Übersicht“/„Begehen“ auf der 3D-Fläche (Tastatur, `aria-pressed`); „Ansicht zurücksetzen“ und „Anordnen“ führen zur Übersicht; Regal in der Übersicht antippen fährt vor das Regal in „Begehen“, die Infoleiste bleibt. Prüfen: Unit-Test des Ansichtszustands, im Browser alle Wechsel
- [x] 3.2 Detailstufen: volles `Rack` je Regal bei Annäherung (≤ 3 m, zurück ab 3,5 m) oder ausgefahrener Reihe nachladen und zwischenspeichern, `RackModel` an die Platzierung setzen, höchstens 4 gleichzeitig, sonst `InstancedMesh`-Böden; neutrales Etikett bei Ladefehler. Prüfen: im Browser Annäherung an zwei Regale, kein Flackern an der Grenze, Übersicht bleibt einfach

## 4. Regale im Raum bedienen

- [x] 4.1 Reihe im Raum ausfahren: Tipp auf Flasche oder Fach eines nahen Regals wählt die Reihe (höchstens eine im Raum), fernes Regal führt nur davor; „Reihe einfahren“, Escape und Tipp ins Leere fahren ein. Prüfen: im Browser Reihenwechsel zwischen zwei Regalen
- [x] 4.2 Flasche im Raum zoomen mit `bottle-sheet`: Kamerafahrt auf die Flasche, Standort merken, „Zurück zur Reihe“ und Escape zurück zum Standort, „Vorherige“/„Nächste“/Pfeiltasten/Wischen über die vorhandene Nachbarlogik, Fach-Aktionen und „Zum Wein“; nach Fach-Aktionen Raum und `Rack` neu laden. Prüfen: Unit-Test für Zoom und Rückkehr, im Browser Trinken aus dem Raum leert das Fach
- [ ] 4.3 Freundes-Keller (`user-profile`): Begehen, Ausfahren, Zoom und Blättern verfügbar, ohne Fach-Aktionen und ohne „Anordnen“; Rack-Daten über den Freundes-Endpunkt. Prüfen: im Browser mit einem befreundeten Testkonto
- [x] 4.4 Barrierefreiheit und README: `aria-live` bei Moduswechsel und Flaschenwechsel, alle neuen Knöpfe mit Bezeichnung; Abschnitt zum Kellerraum in der README um „Begehen“ und die Steuerung ergänzen. Prüfen: Bedienung nur per Tastatur, README-Text gegen das Verhalten gelesen

## 5. Abschluss

- [ ] 5.1 Gesamtprüfung auf Laptop- und Handybreite: Raum mit mindestens drei Regalen begehen, an Wänden und Tür entlang, Reihen in zwei Regalen ausfahren, Flasche zoomen, blättern, trinken, zurück zur Übersicht, Anordnen; keine Konsolenfehler, flüssige Bildrate; `npm test` und `openspec validate walk-through-cellar-room` laufen durch
