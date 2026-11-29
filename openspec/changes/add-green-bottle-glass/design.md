## Context

Die Glasfarben stehen in `GLASS_BY_TYPE` (`rack-3d-look.ts`) und werden von drei Ansichten genutzt: `bottle-3d.ts` (Material-Farbe), `rack-3d.ts` und `cellar-room-3d.ts` (Instanzfarben per `setColorAt`). Rotwein ist `#101a0c`, Schaumwein `#1f2c17`, Sonstige `#34402f` – zwar grünstichig, aber im Licht praktisch schwarz. Weißwein ist `#d2e6cf` und halbtransparent. Geräteeinstellungen (Theme) laufen über `ThemeService` und `StorageService`.

## Goals / Non-Goals

**Goals:**
- Sichtbar grüneres Glas, ohne dass die Flasche flach oder bunt wirkt.
- Wahlmöglichkeit, die das alte Aussehen exakt erhält.

**Non-Goals:**
- Keine Tönung pro Wein oder pro Flasche, keine freie Farbwahl.
- Keine Änderung von Form, Transparenzwerten, Kapsel- oder Etikettfarben.

## Decisions

- **Zwei feste Paletten statt Farbregler:** `GLASS_PALETTES = { green, dark }`, wobei `dark` die heutige Tabelle ist. Einfach, testbar, „Dunkel“ ist garantiert unverändert. Alternative (Regler/Mischung) verworfen: mehr UI und kaum Mehrwert.
- **Grünlich-Werte (Startwerte, im Browser nachjustieren):** Red `#1f3a1c`, Sparkling `#2c4a22`, Other `#3f5a37`, White `#c4e0bd`; Rose, Dessert, Fortified wie bisher. Das Glas bleibt dunkel genug für Rotwein, zeigt aber im Licht Grün.
- **Dienst `GlassTintService`:** Signal `tint` (`'green' | 'dark'`), `set()` speichert über `StorageService` (Muster `ThemeService`), `parseGlassTint()` fällt bei Unbekanntem auf `green` zurück. Ein Vorab-Skript wie beim Theme ist nicht nötig: 3D-Ansichten rendern ohnehin erst nach dem Start.
- **Neu einfärben bei Wechsel:** Die Ansichten lesen die Palette beim Aufbau; ein `effect` auf das Signal färbt Material bzw. Instanzfarben neu (`instanceColor.needsUpdate`), ohne die Geometrie neu zu bauen.
- **Paletten-Zugriff:** `glassColor(type, tint)` ersetzt direkte Zugriffe auf `GLASS_BY_TYPE`, damit der Fallback auf `Other` an einer Stelle liegt.

## Risks / Trade-offs

- Zu viel Grün lässt Flaschen billig wirken → Werte im Browser an Einzel-, Regal- und Raumansicht prüfen; Paletten sind eine Zeile pro Typ und leicht korrigierbar.
- Grünes Glas mit grüner Kapsel/Etikettenumgebung kann Kontrast verlieren → Kapselfarben bleiben bewusst unverändert; bei Bedarf in der Prüfung nachziehen.
- Die gemergte Änderung `realistic-wine-bottles` berührt dieselben Dateien (`rack-3d-look.spec.ts` prüft Weißglas „hell, wenig gesättigt“) → Test an die neue Weißfarbe anpassen.

## Open Questions

- Vorgabe ist „Grünlich“ angenommen; falls lieber das alte Aussehen Standard bleiben soll, ist nur der Vorgabewert von `parseGlassTint` zu ändern.
