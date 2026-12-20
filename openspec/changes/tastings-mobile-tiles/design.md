## Context

`tastings.ts` rendert jede Kachel als `li.panel.tasting` mit `grid-template-columns: minmax(0,1fr) auto`: links `.main` (Etikett 3×4 rem, Titel, Meta, Rebsorten), rechts `.side` (Sterne, Quelle, Zeitpunkt, Bearbeiten-Knopf), darunter `.note`. Styles sind komponentenlokal; globale Breakpoints in `styles.css` liegen bei 960 px. `.btn-small` hat 2,25 rem Mindesthöhe (zu klein für Touch).

## Goals / Non-Goals

**Goals:** Gut lesbare, kompakte Kachel auf 320–599 px; Touch-taugliche Knöpfe; Desktop unverändert.
**Non-Goals:** Tabellen-/Statistikansicht, Datenmodell, Filter-UI, andere Seiten (Keller, Archiv).

## Decisions

- **Reines CSS per `@media (max-width: 599px)`** in den Komponenten-Styles statt neuem Template: `.tasting` wird einspaltig, `.side` wird zur Flex-Zeile (`flex-wrap`, Sterne links, Zeitpunkt/Quelle rechts), `justify-items` zurückgesetzt. Alternative (separates Mobil-Template mit `@if` auf Viewport-Signal) verworfen: doppelter Code, Hydration-/Resize-Flackern.
- **Bearbeiten-Knopf** mobil `min-height: 2.75rem` und volle Breite in eigener Zeile; Text bleibt, `aria-label` bleibt.
- **Etikett** mobil 4 × 5,25 rem; Titel `overflow-wrap: anywhere`, damit lange Namen nicht überlaufen.
- **Notiz** per `-webkit-line-clamp: 3`.
- Breakpoint 600 px, weil darüber zweispaltig bereits genug Platz hat.

## Risks / Trade-offs

- Kachel wird durch eigene Aktionszeile etwas höher, dafür besser lesbar → akzeptiert.
- Line-clamp schneidet Notizen ab; vollständiger Text steht im Bearbeiten-Formular.
