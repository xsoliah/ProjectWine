# Design

## Context

Die Flaschen sind Drehkörper (`LatheGeometry`) aus einem Wandprofil mit 12 bis 13 Punkten (`BOTTLE_FORM_SPECS` in `core/bottle.ts`, gespiegelt in `BottleShape` im Backend). Zwischen den Punkten wird linear interpoliert; beim Champagner liegen zwischen Schulter (Höhe 2,1) und Hals (2,7) nur drei Punkte, deshalb wirkt der Hals wie ein Kegel. Der Flaschentyp (`BottleForm`) ist am Wein optional gespeichert und nur im Formular änderbar. Die Suche nach freien glTF-Modellen ergab keine eindeutig CC0-lizenzierte Flasche (nur kostenpflichtige oder lizenzunklare Angebote).

## Goals / Non-Goals

**Goals:**
- Weich gerundeter Schaumweinhals ohne sichtbare Knicke, auch bei gemessenen Profilen.
- Flaschentyp in der 3D-Ansicht ersetzbar, mit Speichern am Wein.
- Zwei zusätzliche Typen im bestehenden prozeduralen Stil.

**Non-Goals:**
- Import fremder glTF-Modelle, Typerkennung aus dem Foto, Änderung der Regalmaße.

## Decisions

- **Glättung zur Darstellungszeit statt neuer Rohpunkte.** Eine Funktion `smoothWall(wall, samples)` in `core/bottle.ts` legt eine monotone kubische Interpolation (Fritsch-Carlson) der Radien über die Höhe und tastet sie fein ab (ca. 48 Punkte). Sie ist formunabhängig und glättet auch gemessene Profile; die gespeicherten Punkte (Backend, Etikettlage, `radiusAt`) bleiben unverändert. Monotonie zwischen Stützpunkten verhindert Überschwinger an den Wulsten. *Alternative*: mehr Stützpunkte von Hand setzen – aufwendig und beim gemessenen Profil wirkungslos.
- **Champagnerprofil nachjustieren.** Die Stützpunkte des Halses werden so gesetzt, dass die Kurve konkav in den Hals läuft und erst kurz unter dem Wulst wieder aufweitet. Backend und Web erhalten dieselben Zahlen.
- **Rundung in beiden Renderern.** `bottle-3d.ts` und `rack-3d.ts` verwenden `smoothWall`; im Regal bleibt die Segmentzahl moderat (Instancing). Folie und Drahtkorb (`sparkling-bottle.ts`) lesen den Radius weiter über `radiusAt`, sitzen aber knapp über der geglätteten Wand.
- **Auswahl in der Einzelansicht.** `wine-detail` bekommt ein Auswahlfeld neben der 3D-Ansicht. Beim Ändern wird die Form optimistisch gesetzt und über das bestehende Speichern des Weins persistiert; bei Fehler Zurücksetzen und Meldung. Das Formularfeld bleibt.
- **Neue Typen als Enum-Werte.** `Port` und `Bocksbeutel` kommen in `BottleForm` (Backend, `models.ts`, `labels.ts`) und mit Profil in `BOTTLE_FORM_SPECS`/`BottleShape`. Wird das Enum als Text gespeichert, ist keine Migration nötig; sonst prüfen. Der Bocksbeutel ist als Drehkörper nur eine Näherung (rund statt flach).
- **Keine fremden Modelle.** Mangels klar freier Lizenz und wegen Dateigröße, Etikettlage und Instancing im Regal bleibt es bei prozeduralen Formen.

## Risks / Trade-offs

- Glättung kann Profile bei sehr engen Punkten leicht verändern → Test: Radius weicht nur minimal von den Stützpunkten ab.
- Mehr Dreiecke im Regal → Segmentzahl begrenzen, Frame-Zeit im Browser prüfen.
- Bocksbeutel als Drehkörper ist nicht flach → die Spec verlangt nur „flach-bauchig erkennbar“; eine echte Flachform wäre ein eigener Change.
