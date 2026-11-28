# Tasks

## 1. Matcher und Normalisierung

- [x] 1.1 `OriginMatcher` (Application): `Fold` (Akzente, Satzzeichen, ß), Synonymgruppen für Länder und Regionen, Levenshtein-Ähnlichkeit mit sicher/unsicher, Klammer-/Komma-Zerlegung. `OriginName.Normalize` auf `Fold` umstellen (ein Weg, keine zweite Variante). Prüfen: Unit-Tests für Toscana/Toskana/Tuscany, Venezia/Venezien, Italy/Italien, Médoc/Medoc, „Bolgheri (Toskana)“, „Barolo DOCG“ (nicht zerlegen) sind grün.

## 2. Daten und Hierarchie

- [x] 2.1 `Region.ParentRegionId` (selbstreferenzierend, `Restrict`), Domänenprüfung (gleiches Land, keine Zyklen), neue Entität `OriginAlias` samt EF-Konfiguration und Indizes. Prüfen: `dotnet build` ohne Fehler.
- [x] 2.2 Migration `AddRegionHierarchy`: Spalte und Tabelle anlegen, `NormalizedName` aller Länder/Regionen mit `Fold` neu berechnen, exakte Kollisionen pro Land zusammenführen (Weine umhängen, Alias anlegen). Prüfen: Migration läuft auf einer Kopie der Entwicklungsdatenbank, Bestand mit „Médoc“/„Medoc“ wird zusammengeführt.

## 3. Service

- [x] 3.1 `OriginResolver`: `ResolveAsync(country, region, create)` mit Land-/Regelsuche (Name, Alias, Synonym, Ähnlichkeit), Zerlegung, Anlegen von unten nach oben und Ergebnis mit Vorschlägen. Prüfen: Reqnroll-Szenarien zu automatischem Anlegen, Sprachvarianten, Zerlegung und unsicherem Vorschlag in `Herkunft.feature` sind grün.
- [x] 3.2 `OriginService`: Liste als Baum mit Aliasen und Weinzahlen (gesamt/direkt), `CreateRegionAsync` mit Elternregion, `SetParentAsync`, Zusammenführen und Löschen mit Unterregionen, Alias beim Zusammenführen speichern. Prüfen: Szenarien zu Baumliste, Zyklus, Elternregion in anderem Land, Unterregionen wandern mit, Löschen mit verwendeter Unterregion sind grün.
- [x] 3.3 `WineService.ApplyOriginAsync` und `SaveWineRequest` (`CountryName`, `RegionName`, optional `AddAlias`): IDs behalten ihr Verhalten, Namen werden aufgelöst und beim Speichern angelegt; `Mapping` liefert die Herkunftskette. Prüfen: Szenarien „Herkunft eines Weins“ (inkl. „Bolgheri, Toskana, Italien“) und bestehende Herkunfts-Szenarien weiter grün.
- [x] 3.4 `CaptureService.GetAsync` nutzt `OriginResolver` mit `create=false` (Zuordnung inkl. Ähnlichkeit, Rest als „neu“ markiert); Übernehmen als Wein legt an. Prüfen: Szenario „Erfassung mit unbekannter Region“ in `FotoErfassung.feature`/`Herkunft.feature` grün.

## 4. API

- [x] 4.1 `POST /api/origins/resolve`, `PUT /api/origins/regions/{id}/parent`, `POST …/regions` um `parentRegionId` erweitern; `GET /api/origins` liefert Baum und Aliase. Prüfen: Aufruf über die Specs bzw. Swagger, Besitzerprüfung wirkt (fremde IDs → „nicht gefunden“).

## 5. Frontend

- [ ] 5.1 `models.ts`, `origins.ts`, `ApiService`: Baum, Aliase, `resolveOrigin`, `setRegionParent`, Namen im Speichern-Request. Prüfen: `ng build` ohne Fehler.
- [ ] 5.2 `wine-form`: Blockieren und „anlegen“-Buttons entfernen, Hinweis „wird neu angelegt“, Vorschlagschip „Meinten Sie …?“ (Übernehmen speichert Alias), Regionsauswahl als Baum, Landwechsel leert Region. Prüfen: Komponententests für Hinweis, Vorschlag und Speichern mit unbekannter Region; Sichtprüfung im Browser inkl. schmaler Breite.
- [ ] 5.3 Herkunftsverwaltung (Einstellungen): Baumansicht, Unterregion anlegen, Verschieben, Aliasliste je Eintrag, Zusammenführen mit Hinweis auf den entstehenden Alias. Prüfen: Sichtprüfung im Browser, `ng test` grün.

## 6. Abschluss

- [ ] 6.1 Integrationsprüfung: Wein per Foto-Erfassung mit „Bolgheri (Tuscany)“ übernehmen, Wein im Formular mit „Venezia“ neben vorhandenem „Venezien“ speichern, Zusammenführen mit Alias; `dotnet test` und `ng test` grün; `wine-origins`-Spec stimmt mit dem Verhalten überein.
