## 1. Paletten

- [x] 1.1 In `web/src/app/shared/rack-3d-look.ts` `GLASS_PALETTES` (`green`, `dark`) und `glassColor(type, tint)` anlegen; `dark` = bisherige Werte, `green` mit den Startwerten aus design.md
- [x] 1.2 `rack-3d-look.spec.ts` anpassen: `dark` unverändert, `green` bei Rot/Schaum/Sonstige/Weiß grüner als `dark`, Rosé/Süß/Likör gleich

## 2. Einstellung

- [x] 2.1 `web/src/app/core/glass-tint.ts` mit `GlassTint`, `parseGlassTint` (Fallback `green`) und Speicherschlüssel anlegen
- [x] 2.2 `GlassTintService` (Signal, `init()`, `set()` über `StorageService`) anlegen und in `app.config.ts` beim Start initialisieren
- [x] 2.3 Test für Parser und Dienst (Vorgabe, Speichern, beschädigter Wert)
- [x] 2.4 In `pages/settings` die Auswahl „Flaschenglas“ (Radiogruppe: Grünlich/Dunkel) ergänzen

## 3. 3D-Ansichten

- [x] 3.1 `bottle-3d.ts`: Glasfarbe aus der Palette der Einstellung, bei Wechsel neu setzen
- [x] 3.2 `rack-3d.ts`: Instanzfarben (`bottles` und `clear`) aus der Palette, bei Wechsel neu einfärben
- [x] 3.3 `cellar-room-3d.ts`: Instanzfarben aus der Palette, bei Wechsel neu einfärben

## 4. Prüfen

- [x] 4.1 `npm test` und Build in `web/` laufen grün
- [ ] 4.2 Im Browser Einzel-, Regal- und Raumansicht in beiden Tönungen prüfen, Grünwerte bei Bedarf nachjustieren
