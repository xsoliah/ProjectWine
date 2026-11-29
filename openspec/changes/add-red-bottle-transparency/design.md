# Design

## Context

Heute ist die Glasdarstellung in `web/src/app/shared/rack-3d-look.ts` nur für Weißwein durchscheinend: `isClearGlass(type)` liefert nur für `White` true, und `CLEAR_GLASS` (Deckkraft 0.4) gilt genau für diesen Typ. In `bottle-3d.ts` (Einzelansicht) wird je nach `isClearGlass` ein eigenes transparentes oder das undurchsichtige Material gewählt. In `rack-3d.ts` gibt es dafür zwei `InstancedMesh`-Gruppen je Flaschenform (`bottles` und `clear`); Instanzen werden je Platz nur in eine der beiden geschrieben (`placeSlot`). Die Glasfarbe kommt aus `glassColor(type, tint)` und bleibt unverändert. Siehe proposal.md - Why.

## Goals / Non-Goals

**Goals:**
- Rotweinglas leicht durchscheinend, in Einzelansicht und Regal gleich.
- Rotwein deutlich weniger transparent als Weißwein, damit er dunkel bleibt.
- Weißwein, Rosé, Schaumwein und übrige Typen unverändert.

**Non-Goals:**
- Kellerraum (`cellar-room-3d.ts`): bleibt bei undurchsichtigen Farbpunkten, wie bei Weißwein in der Änderung realistic-wine-bottles.
- Keine Änderung an Glasfarben, Tönungs-Einstellung, Flaschenform oder Kapsel.
- Kein `MeshPhysicalMaterial` mit `transmission` (zu teuer für viele Regalinstanzen, siehe realistic-wine-bottles/design.md).

## Decisions

**1. Eigene Deckkraft für Rotwein statt der Weiß-Konstante.**
Rotweinglas bekommt eine eigene Konstante `RED_GLASS_OPACITY = 0.75` neben `CLEAR_GLASS`. Begründung: Mit 0.4 wäre das dunkle Glas zu hell und die Flasche verlöre ihren Charakter. Der Wert 0.75 ist ein Startpunkt und im Browser abzustimmen.
- Alternative (verworfen): gleiche Deckkraft wie Weiß (0.4) - macht Rotwein zu hell und widerspricht „leicht“.
- Alternative (verworfen): Rotwein mit `transparent: false` und nur hellerer Farbe - das ist der heutige matte Look.

**2. Materialwahl über Typ-Tabelle statt Ja/Nein.**
`rack-3d-look.ts` erhält eine Zuordnung je Weintyp zu einem Glasmaterial: `clear` (Weiß), `translucent` (Rotwein), sonst `opaque`. `isClearGlass` bleibt für Weiß bestehen, damit bestehende Aufrufer und Tests unverändert gültig sind; neu kommt z. B. `glassOpacity(type)` bzw. `isTranslucentGlass(type)` dazu.
- Alternative (verworfen): `isClearGlass` für Rotwein mit true erweitern - würde beide Materialien vermischen und die Deckkraft nicht trennen.

**3. Regal: dritte Instanzgruppe pro Flaschenform.**
Instanced meshes teilen sich ein Material. Weiß (0.4) und Rot (0.75) brauchen unterschiedliche Deckkraft, deshalb wird im Regal je Form eine weitere Gruppe `translucent` angelegt, die nur Rotweinplätze füllt (gleiche Geometrie und Instanzmatrix wie `clear`). `placeSlot` setzt pro Platz genau eine der drei Gruppen, die übrigen auf die Nullmatrix. Die Trefferprüfung (`hits`) und die Auswahl bleiben an der bestehenden `bottles`-Gruppe, wie in realistic-wine-bottles/design.md beschrieben.
- Alternative (verworfen): Rotwein in die bestehende `clear`-Gruppe mit Pro-Instanz-Farbe/Deckkraft - Three.js unterstützt keine Deckkraft pro Instanz ohne eigenen Shader.

**4. Einzelansicht: zweites transparentes Material.**
`bottle-3d.ts` hält neben `clearGlass` ein `translucentGlass`-Material (gleiche Einstellungen wie `clearGlass`, Deckkraft aus `RED_GLASS_OPACITY`). `build()` wählt es für Rotwein. Beide Materialien erhalten die Glasfarbe aus `glassColor(type, tint)` wie bisher.

**5. Rendering-Reihenfolge.**
Transparente Flächen mit `depthWrite: false` und `renderOrder = 1` wie bei Weiß, damit die Flasche hinter dem Glas und der Rotweinflasche in derselben Reihe konsistent sortiert.

## Risks / Trade-offs

- **Sortierung transparenter Flaschen im Regal** (mehrere Rotweine hintereinander) → Mit `depthWrite: false` und `renderOrder` prüfen; ggf. Deckkraft senken.
- **Zu geringe oder zu starke Wirkung** bei 0.75 → Startwert im Browser am Regal und an der Einzelansicht prüfen und nachjustieren; das ist Geschmackssache wie die Tönung.
- **Konflikt mit der offenen Änderung realistic-wine-bottles** → Deren Anforderung „Andere Weintypen bleiben undurchsichtig“ nennt Rotwein. [Konflikt] → Vor dem Archivieren die Anforderung so anpassen, dass Rotwein im neuen Delta liegt (Reihenfolge: realistic-wine-bottles zuerst archivieren, dann dieses Delta anwenden), oder beide Deltas gemeinsam abstimmen.
- **Mehr InstancedMesh-Gruppen je Form** → Eine zusätzliche Gruppe pro Form ist bei der begrenzten Flaschenzahl im Regal unkritisch; Speicher und Draw-Calls nur geringfügig höher.

## Migration Plan

Reine Darstellung, keine Daten. Rückbau: `RED_GLASS_OPACITY` entfernen bzw. Rotwein wieder in die undurchsichtige Gruppe einordnen. Kein Datenmigrationsschritt.

## Open Questions

- Startwert der Deckkraft 0.75: wird nach Sicht im Browser festgelegt (keine Änderung der Specs nötig, wenn der Wert im Bereich „leicht“ bleibt).
