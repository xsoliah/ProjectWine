## Why

Es gibt bisher nur einen Regaltyp: ein geschlossenes Holzregal mit Rückwand, Böden und Trennwänden, in dem jede Flasche in einem eigenen Kasten liegt. Dieses Regal bleibt, wie es ist. Viele Kellerbesitzer haben aber andere Regale, z. B. offene Leistenregale ohne Rückwand und Trennwände oder Metallgitterregale. Damit sich auch diese Keller in der 3D-Ansicht wiedererkennen, soll man beim Regal einen Typ wählen können.

## What Changes

- Jedes Regal bekommt einen **Regaltyp**. Zur Auswahl stehen zunächst:
  - **Geschlossen** (bisheriges Regal: Rückwand, Böden, Trennwände) – Standard
  - **Offen** (nur Querleisten unter jeder Reihe und Seitenpfosten, keine Rückwand, keine Trennwände; Flaschen liegen frei nebeneinander)
  - **Metallgitter** (dünne Metallstreben als Flaschenauflagen, schmaler Metallrahmen, keine Rückwand)
  - **Weinfass** (liegendes Holzfass mit offener Vorderseite und einem Fachboden etwa in der Mitte; die Flaschen liegen oben und unten aufeinandergestapelt)
- Typ beim Anlegen wählbar und später änderbar; Belegung bleibt beim Wechsel unverändert.
- 3D-Regalansicht und 3D-Kellerraum zeichnen jedes Regal entsprechend seinem Typ.
- Bestehende Regale werden zu „Geschlossen“ migriert – keine sichtbare Änderung.
- Für die Gestell-Typen (geschlossen, offen, Metallgitter) bleiben Raster, Kapazität, Platzierung und Maße im Raum gleich.
- Das **Weinfass** hat eine eigene Form: Die Flaschen liegen in versetzten Lagen (jede Flasche ruht in der Mulde zwischen zwei Flaschen darunter), die Breite jeder Lage folgt dem runden Fassquerschnitt. Man wählt die Fassgröße (kleines Fass ≈ Barrique 225 l, großes Fass ≈ 500 l), daraus ergeben sich Lagen, Plätze und Kapazität. Im Kellerraum hat das Fass seinen runden Querschnitt und eine Tiefe von rund 40 cm (so tief, dass eine Flasche hineinpasst).

## Capabilities

### New Capabilities
- `rack-types`: Auswahl, Speicherung und Darstellung von Regaltypen (geschlossen, offen, Metallgitter, Weinfass) einschließlich der Platzaufteilung im Fass.

### Modified Capabilities
- `wine-racks`: Anlegen/Ändern eines Regals umfasst den Typ; Regalübersicht liefert ihn; die 3D-Ansicht hängt vom Typ ab.

## Impact

- Domain/DB: neue Felder `Rack.Type` (Enum) und Fassgröße + Migration mit Standard „Geschlossen“; Fachprüfung, Kapazität und Grundfläche werden typabhängig.
- Platzvorschlag (`rack-placement-suggestion`) und Raster-Ansicht müssen die ungleich breiten Fasslagen berücksichtigen.
- API: `SaveRackRequest` und Regalantworten um `type` erweitert (fehlender Typ = Geschlossen, abwärtskompatibel).
- Frontend: Typauswahl im Regal-Dialog, `rack-3d.ts` und `cellar-room-3d.ts` bauen das Gestell je Typ.
- Tests: Reqnroll-Feature `Weinregale`, Frontend-Specs.

## Nicht im Umfang

- Weitere freie Formen (Rauten-/Kreuzregale, stehende Fässer, Weinkühlschränke, Kistenstapel), abweichende Fächergrößen oder Flaschenanzahl pro Fach.
- Farb-/Holzartwahl.
