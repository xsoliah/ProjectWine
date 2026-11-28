# Design

## Context

Die 3D-Flaschen entstehen in zwei Ansichten, die dieselben Glasfarben nutzen:

- **Einzelansicht** (`web/src/app/shared/bottle-3d.ts`): ein `LatheGeometry`-Körper mit `MeshStandardMaterial` (`roughness` 0.12), Farbe aus `GLASS_BY_TYPE` in `rack-3d-look.ts`. Das Glas ist undurchsichtig; Weißwein (`#dfe6cf`) wirkt dadurch wie ein weißer Körper.
- **Regal** (`web/src/app/shared/rack-3d.ts`) und **Kellerraum** (`web/src/app/shared/cellar-room-3d.ts`): Flaschen als `InstancedMesh`, ein gemeinsames Glasmaterial, Farbe pro Instanz über `setColorAt`. Pro Instanz lässt sich keine Deckkraft setzen.
- **Standardform:** `BOTTLE_FORM_SPECS` in `core/bottle.ts`; Weißwein ist standardmäßig `Bordeaux` (`resolveForm`). Die Form `Burgundy` existiert bereits als wählbare Form.
- **Champagner:** `sparklingParts` in `shared/sparkling-bottle.ts` baut Folie, Drahtkorb und Korkkopf. Der Korkkopf ist ein Zylinder (`CylinderGeometry`, oben etwas schmaler), ohne ausladenden Kopf.
- **Recherche zu Weißweinflaschen:** Burgunder- und Bordeaux-Flaschen werden für Weißwein beide verwendet; die Mosel-/Elsass-Flute ist typisch für Riesling. Quellen: [Punch – Guide to Wine Bottle Design](https://punchdrink.com/articles/guide-to-wine-bottles-design/), [VinePair – Why wine bottles come in different shapes](https://vinepair.com/wine-blog/why-wine-bottles-come-in-different-shapes), [Good Pair Days – Shapes and colours of wine bottles](https://blog.goodpairdays.com/shapes-and-colours-of-wine-bottles). Die Quellen sind sich bei der Glasfarbe nicht einig (Riesling oft grün, Elsass oft braun/bernstein); für Weißwein allgemein wird helles bis grünliches Flintglas genannt. Deshalb: Flintglas-Grün als Standard, kein Braun.

Siehe proposal.md (Warum) und specs/bottle-appearance/spec.md (Anforderungen).

## Goals / Non-Goals

**Goals:**
- Weißwein-Flasche in der Einzelansicht und im Regal durchscheinend und hell-grünlich.
- Standardschulter des Weißweins auf Burgunderform umstellen.
- Korkkopf der Champagnerflasche in Pilzform.

**Non-Goals:**
- Rotwein, Rosé, Schaumwein, Dessert und Sonstige ändern sich nicht.
- Keine neuen Flaschenformen, keine Änderung an Etikett, Maßen oder Datenmodell.
- Keine Server-Änderung; die Standardform wird nur in der Web-App umgestellt. **Offen:** Der Server kennt die „Standardflasche“ (gleiche Zahlen, siehe Kommentar in `core/bottle.ts`). Ob die Server-Standardform für Weißwein auch wechseln muss, ist zu prüfen (siehe Open Questions).

## Decisions

**1. Transparenz über Deckkraft statt volles Transmission-Material.**
Ein `MeshPhysicalMaterial` mit `transmission` wäre physikalisch genauer, rendert aber einen zusätzlichen Durchlauf und ist für viele Instanzen im Regal zu teuer. Gewählt: `MeshStandardMaterial` mit `transparent: true`, `opacity` ca. 0.35–0.45, `depthWrite: false`, `side: DoubleSide`, `roughness` niedrig und hohe `envMapIntensity`. Die Reflexe der Umgebung (RoomEnvironment) bleiben so sichtbar, und die Flasche wirkt nicht mehr matt. Alternative (verworfen): nur helleres Weiß ohne Transparenz — genau das wirkt heute matt.
Der Wert wird am Bildschirm abgestimmt (Task dazu).

**2. Eigenes Glasmaterial für Weißwein.**
Das Glas für Weißwein bekommt ein eigenes Material neben dem bestehenden undurchsichtigen. So bleiben die anderen Weintypen unverändert. In der Einzelansicht (`Bottle3d`) ist das ein einfacher Materialwechsel je Weintyp.

**3. Regal: weiße Flaschen über eigene InstancedMesh.**
Ein gemeinsames `InstancedMesh` kann nicht gleichzeitig transparente (Weiß) und undurchsichtige (Rot) Instanzen haben. Gewählt: Im Regal werden Weißweinplätze in einem zweiten `InstancedMesh` mit dem transparenten Material geführt (gleiche Geometrie, gleiche Instanzmatrix; Instanzen nur für die Weißwein-Plätze gefüllt). Alternative (verworfen): alle Flaschen im Regal transparent machen — würde Rotwein verfälschen. Hinweis: Die Trefferprüfung (`hits`) und die Auswahl bleiben am bestehenden `InstancedMesh`; die Zuordnung Platz → Instanz muss dafür konsistent bleiben.

**4. Kellerraum bleibt undurchsichtig (vorerst).**
Der Kellerraum (`cellar-room-3d.ts`) zeigt Flaschen nur als Farbpunkte aus der Ferne. Er bekommt die neue, hellere Glasfarbe, aber keine Transparenz. Begründung: Aus der Entfernung nicht erkennbar, und die Ersparnis an Aufwand ist groß. Offen, falls gewünscht.

**5. Standardschulter Weißwein = Burgunderform.**
`resolveForm` liefert für `White` die Form `Burgundy` statt `Bordeaux`. Die Burgunderform ist bereits in `BOTTLE_FORM_SPECS` definiert und wird so ohne neue Zahlen genutzt. Begründung: Weißwein kommt häufig aus Burgund oder Chardonnay-Weinen in dieser Form; die Bordeaux-Form mit hohen Schultern gehört eher zu Rotwein. Riesling-Flute bleibt wählbar und wird nicht Standard (Alternative verworfen, weil viele Weißweine Burgunder- oder Bordeaux-Form haben).

**6. Champagnerkopf als Pilz.**
Der Korkkopf in `sparklingParts` wird als Lathe-Profil gebaut: schmaler Hals unter dem Drahtkorb, nach oben breiter werdender Kopf mit abgerundeter Oberseite. Folie und Drahtkorb bleiben unverändert. Die Höhen `CORK_BOTTOM`/`CORK_TOP` bleiben, damit Plättchen und Drahtkorb passen.

## Risks / Trade-offs

- **Transparentes Glas sortiert schlecht** (Reihenfolge der Flächen, Sichtbarkeit hinter der Flasche) → `depthWrite: false` und `renderOrder` setzen; am Regal mit mehreren Flaschen prüfen. Siehe auch add-cellar-3d-room/design.md zu Transparenz.
- **Mehr Materialien und Meshes im Regal** (zweites InstancedMesh) → Speicher und Draw-Calls moderat erhöhen; Regal bleibt unter ca. 2 Meshes pro Form. Messung im Browser.
- **Konflikt mit laufenden Änderungen** → `rack-3d.ts`, `bottle-3d.ts`, `sparkling-bottle.ts` werden von `add-sparkling-bottle-model`, `refine-sparkling-neck-and-bottle-type-picker`, `add-bottle-forms`, `add-bottle-3d-view`, `retract-selected-row` und `navigate-focused-bottles` berührt. Umsetzung erst nach deren Abschluss oder auf eigenem Branch rebasen.
- **Bestehende Tests** (`rack-3d-look.spec.ts`: „Weißwein hell, wenig gesättigt, grüner als gelb“) → neue Farbe muss diese Prüfung bestehen; Test ggf. ergänzen um Transparenz-Prüfung.
- **Subjektive Optik** → Abstimmung am Bildschirm mit Screenshot; Werte für Deckkraft und Farbe sind Startwerte.

## Migration Plan

Reine Darstellung, keine Daten. Rückbau: Glasmaterial für Weiß wieder undurchsichtig machen und `resolveForm` auf `Bordeaux` zurücksetzen; Korkkopf-Funktion durch Zylinder ersetzen. Kein Datenmigrations-Schritt.

## Open Questions

- Soll die Server-„Standardflasche“ für Weißwein (gleiche Zahlen wie in `core/bottle.ts`) mit auf Burgunderform umgestellt werden? Sonst weicht die gespeicherte Standardflasche von der Anzeige ab. **Vorschlag:** Ja, zusammen mit der Web-Änderung, im Task erst prüfen.
  **Ergebnis (Task 3.1):** Ja – `BottleShape.ResolveForm` im Server (`src/WineCellar.Domain/Bottle.cs`) hatte dieselbe Regel und wurde auf Burgunder für Weißwein umgestellt (Unit-Test in `BottleShapeTests`).
- Kellerraum mit Transparenz? **Vorschlag:** Nein, in dieser Änderung nicht.
- Rosé-Glas ebenfalls transparent? **Vorschlag:** Nein, nur Weißwein wie gewünscht.
