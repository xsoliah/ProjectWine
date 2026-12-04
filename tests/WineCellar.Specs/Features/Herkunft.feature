# language: de
Funktionalität: Herkunft der Weine (Länder und Regionen)
  Als Weinsammler möchte ich Länder und Regionen als verknüpfte Liste pflegen,
  damit die Herkunft meiner Weine eindeutig ist und sich auswerten lässt.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Neues Land
    Wenn ich das Land "Italien" anlege
    Dann zeigt meine Herkunftsliste "Italien"

  Szenario: Doppeltes Land
    Angenommen ich habe das Land "Italien"
    Wenn ich das Land "italien " anlege
    Dann wird die Aktion als Konflikt abgelehnt

  Szenario: Leerer Name
    Wenn ich das Land "  " anlege
    Dann wird die Aktion abgelehnt mit "leer"

  Szenario: Region anlegen
    Angenommen ich habe das Land "Italien"
    Wenn ich unter "Italien" die Region "Toskana" anlege
    Dann zeigt meine Herkunftsliste "Italien (Toskana)"

  Szenario: Doppelte Region im selben Land
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich unter "Italien" die Region "toskana" anlege
    Dann wird die Aktion als Konflikt abgelehnt

  Szenario: Gleicher Regionsname in anderem Land
    Angenommen "Italien" hat die Region "Piemont"
    Und ich habe das Land "Frankreich"
    Wenn ich unter "Frankreich" die Region "Piemont" anlege
    Dann zeigt meine Herkunftsliste "Frankreich (Piemont); Italien (Piemont)"

  Szenario: Länder anderer Nutzer sind gemeinsam nutzbar
    Angenommen ich habe das Land "Spanien"
    Und ich bin als "ben" angemeldet
    Dann enthält meine Länderliste "Spanien"
    Wenn ich einem Wein "Rioja" das Land "Spanien" zuweise
    Dann hat mein Wein "Rioja" das Land "Spanien"

  Szenario: Kein zweites gleiches Land
    Angenommen ich habe das Land "Österreich"
    Und ich bin als "ben" angemeldet
    Wenn ich einen Wein "Zweigelt" nur mit dem Landesnamen "österreich" speichere
    Dann enthält meine Länderliste genau einmal "Österreich"

  Szenario: Herkunftsliste sortiert mit Regionen
    Angenommen "Österreich" hat die Regionen "Wachau" und "Burgenland"
    Und "Italien" hat die Region "Toskana"
    Dann zeigt meine Herkunftsliste "Italien (Toskana); Österreich (Burgenland, Wachau)"

  Szenario: Wein mit Land und Region
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich einen Wein "Sassicaia" mit dem Land "Italien" und der Region "Toskana" speichere
    Dann zeigt der Wein "Sassicaia" die Herkunft "Toskana, Italien"

  Szenario: Wein nur mit Land
    Angenommen ich habe das Land "Italien"
    Wenn ich einen Wein "Chianti" nur mit dem Land "Italien" speichere
    Dann zeigt der Wein "Chianti" die Herkunft "Italien"

  Szenario: Region passt nicht zum Land
    Angenommen "Österreich" hat die Region "Wachau"
    Und ich habe das Land "Italien"
    Wenn ich einen Wein "Grüner Veltliner" mit dem Land "Italien" und der Region "Wachau" speichere
    Dann wird die Aktion abgelehnt mit "gehört nicht"

  Szenario: Region ohne Land
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich einen Wein "Chianti" mit der Region "Toskana", aber ohne Land speichere
    Dann wird die Aktion abgelehnt mit "Land"

  Szenario: Barcode-Vorschlag mit vorhandenem Land
    Angenommen ich habe das Land "Italy"
    Und die externe Datenbank kennt den Barcode "8001234567890" als "Chianti Classico" aus "Italy"
    Wenn ich den Barcode "8001234567890" nachschlage
    Dann ist im Vorschlag das Land "Italy" ausgewählt

  Szenario: Barcode-Vorschlag mit unbekanntem Land
    Angenommen die externe Datenbank kennt den Barcode "8001234567890" als "Chianti Classico" aus "Italy"
    Wenn ich den Barcode "8001234567890" nachschlage
    Dann schlägt der Vorschlag das neue Land "Italy" vor

  Szenario: Region umbenennen
    Angenommen mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region  |
      | Wein1 | 1        | Italien | Toscana |
      | Wein2 | 1        | Italien | Toscana |
    Wenn ich die Region "Toscana" in "Toskana" umbenenne
    Dann hat der Wein "Wein1" die Herkunft "Toskana, Italien"
    Und hat der Wein "Wein2" die Herkunft "Toskana, Italien"

  Szenario: Länder zusammenführen
    Angenommen mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region  |
      | Wein1 | 1        | Italy   | Tuscany |
      | Wein2 | 1        | Italien | Toskana |
      | Wein3 | 1        | Italien | Toskana |
    Wenn ich das Land "Italy" in "Italien" zusammenführe
    Dann gibt es kein Land "Italy"
    Und hat der Wein "Wein1" die Herkunft "Tuscany, Italien"
    Und hat der Wein "Wein2" die Herkunft "Toskana, Italien"
    Und zeigt meine Herkunftsliste "Italien (Toskana, Tuscany)"

  Szenario: Länder mit gleichnamiger Region zusammenführen
    Angenommen mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region  |
      | Wein1 | 1        | Italy   | Toskana |
      | Wein2 | 1        | Italien | Toskana |
    Wenn ich das Land "Italy" in "Italien" zusammenführe
    Dann zeigt meine Herkunftsliste "Italien (Toskana)"
    Und hat der Wein "Wein1" die Herkunft "Toskana, Italien"

  Szenario: Regionen zusammenführen
    Angenommen mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region  |
      | Wein1 | 1        | Italien | Tuscany |
      | Wein2 | 1        | Italien | Toskana |
      | Wein3 | 1        | Italien | Toskana |
    Wenn ich die Region "Tuscany" in "Toskana" zusammenführe
    Dann gibt es keine Region "Tuscany"
    Und hat der Wein "Wein1" die Herkunft "Toskana, Italien"

  Szenario: Region in ein anderes Land zusammenführen
    Angenommen "Italien" hat die Region "Toskana"
    Und "Österreich" hat die Region "Wachau"
    Wenn ich die Region "Toskana" in "Wachau" zusammenführe
    Dann wird die Aktion abgelehnt mit "desselben Landes"

  Szenario: Unbenutzte Region löschen
    Angenommen "Österreich" hat die Region "Wachau"
    Wenn ich die Region "Wachau" lösche
    Dann gibt es keine Region "Wachau"

  Szenario: Verwendetes Land löschen
    Angenommen mein Keller enthält folgende Weine:
      | Wein    | Flaschen | Land    |
      | Chianti | 1        | Italien |
    Wenn ich das Land "Italien" lösche
    Dann wird die Aktion als Konflikt abgelehnt mit "1 Wein"

  Szenario: Land, dessen Wein nur noch im Archiv steht, kann nicht gelöscht werden
    Angenommen mein Keller enthält folgende Weine:
      | Wein    | Flaschen | Land    |
      | Chianti | 1        | Italien |
    Wenn ich 1 Flasche "Chianti" trinke
    Und ich das Land "Italien" lösche
    Dann wird die Aktion als Konflikt abgelehnt

  # ----- Automatisch anlegen, Ähnlichkeit, Hierarchie, Aliase -----

  Szenario: Unbekannte Region wird beim Speichern angelegt
    Angenommen ich habe das Land "Italien"
    Wenn ich den Wein "Chianti" mit Land "Italien" und Region "Chianti" als Text speichere
    Dann hat "Italien" die Unterregion "Chianti" auf oberster Ebene
    Und zeigt der Wein "Chianti" die Herkunft "Chianti, Italien"

  Szenario: Unbekanntes Land mit Region wird angelegt
    Wenn ich den Wein "Douro Rot" mit Land "Portugal" und Region "Douro" als Text speichere
    Dann zeigt meine Herkunftsliste "Portugal (Douro)"

  Szenario: Formular weist auf neue Region hin
    Angenommen ich habe das Land "Italien"
    Wenn ich im Formular Land "Italien" und Region "Chianti" prüfe
    Dann kündigt das Formular die neue Region "Chianti" an
    Und es wurde noch nichts angelegt: keine Region "Chianti"

  Szenario: Sprachvariante wird zugeordnet
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich den Wein "Sassicaia" mit Land "Italien" und Region "Tuscany" als Text speichere
    Dann zeigt der Wein "Sassicaia" die Herkunft "Toskana, Italien"
    Und gibt es keine Region "Tuscany"

  Szenario: Schreibunterschied wird erkannt
    Angenommen "Italien" hat die Region "Venezien"
    Wenn ich den Wein "Prosecco" mit Land "Italien" und Region "Venezia" als Text speichere
    Dann zeigt der Wein "Prosecco" die Herkunft "Venezien, Italien"
    Und gibt es keine Region "Venezia"

  Szenario: Unsicherer Treffer wird nur vorgeschlagen
    Angenommen "Frankreich" hat die Region "Côtes du Rhône"
    Wenn ich im Formular Land "Frankreich" und Region "Rhône" prüfe
    Dann schlägt das Formular die Region "Côtes du Rhône" vor
    Und kündigt das Formular die neue Region "Rhône" an

  Szenario: Unterschiedliche Regionen bleiben getrennt
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich den Wein "Barolo" mit Land "Italien" und Region "Piemont" als Text speichere
    Dann zeigt meine Herkunftsliste "Italien (Piemont, Toskana)"

  Szenario: Land in anderer Sprache
    Angenommen ich habe das Land "Italien"
    Und die externe Datenbank kennt den Barcode "8001234567890" als "Chianti Classico" aus "Italy"
    Wenn ich den Barcode "8001234567890" nachschlage
    Dann ist im Vorschlag das Land "Italien" ausgewählt

  Szenario: Land in anderer Sprache beim Speichern
    Angenommen ich habe das Land "Italien"
    Wenn ich den Wein "Chianti" mit Land "Italy" und Region "Chianti" als Text speichere
    Dann zeigt meine Herkunftsliste "Italien (Chianti)"

  Szenario: Akzente zählen bei der Eindeutigkeit nicht
    Angenommen "Frankreich" hat die Region "Médoc"
    Wenn ich unter "Frankreich" die Region "Medoc" anlege
    Dann wird die Aktion als Konflikt abgelehnt

  Szenario: Unterregion anlegen
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich unter "Toskana" die Unterregion "Bolgheri" anlege
    Dann hat "Bolgheri" die Elternregion "Toskana"

  Szenario: Herkunft zeigt die Kette
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Wenn ich den Wein "Sassicaia" mit Land "Italien" und Region "Bolgheri" als Text speichere
    Dann zeigt der Wein "Sassicaia" die Herkunft "Bolgheri, Toskana, Italien"

  Szenario: Zyklus wird abgelehnt
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Wenn ich "Toskana" unter "Bolgheri" einordne
    Dann wird die Aktion abgelehnt mit "Unterregion"

  Szenario: Elternregion in anderem Land
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Und "Österreich" hat die Region "Wachau"
    Wenn ich "Bolgheri" unter "Wachau" einordne
    Dann wird die Aktion abgelehnt mit "selben Land"

  Szenario: Eindeutigkeit gilt im ganzen Land
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Und "Italien" hat die Region "Piemont"
    Wenn ich unter "Piemont" die Unterregion "bolgheri" anlege
    Dann wird die Aktion als Konflikt abgelehnt

  Szenario: Zerlegung mit vorhandener Elternregion
    Angenommen "Italien" hat die Region "Toskana"
    Wenn ich den Wein "Sassicaia" mit Land "Italien" und Region "Bolgheri (Tuscany)" als Text speichere
    Dann hat "Bolgheri" die Elternregion "Toskana"
    Und zeigt der Wein "Sassicaia" die Herkunft "Bolgheri, Toskana, Italien"
    Und gibt es keine Region "Bolgheri (Tuscany)"
    Und gibt es keine Region "Tuscany"

  Szenario: Zerlegung mit neuer Elternregion
    Angenommen ich habe das Land "Italien"
    Wenn ich den Wein "Collio Bianco" mit Land "Italien" und Region "Collio (Friaul)" als Text speichere
    Dann hat "Collio" die Elternregion "Friaul"

  Szenario: Unterregion existiert schon
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Wenn ich den Wein "Sassicaia" mit Land "Italien" und Region "Bolgheri (Toskana)" als Text speichere
    Dann zeigt meine Herkunftsliste "Italien (Bolgheri, Toskana)"

  Szenario: Zusatz ohne Ortsnamen wird nicht zerlegt
    Angenommen ich habe das Land "Italien"
    Wenn ich den Wein "Rosso" mit Land "Italien" und Region "Rosso (trocken)" als Text speichere
    Dann zeigt meine Herkunftsliste "Italien (Rosso (trocken))"

  Szenario: Baum der Herkunftsliste zählt Unterregionen mit
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Und mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region   |
      | Wein1 | 1        | Italien | Bolgheri |
      | Wein2 | 1        | Italien | Bolgheri |
      | Wein3 | 1        | Italien | Toskana  |
    Dann zeigt die Region "Toskana" 3 Weine, davon 1 direkt
    Und zeigt die Region "Bolgheri" 2 Weine, davon 2 direkt

  Szenario: Zusammenführen merkt den alten Namen
    Angenommen "Italien" hat die Regionen "Tuscany" und "Toskana"
    Wenn ich die Region "Tuscany" in "Toskana" zusammenführe
    Dann ist "Tuscany" ein Alias der Region "Toskana"
    Wenn ich den Wein "Sassicaia" mit Land "Italien" und Region "Tuscany" als Text speichere
    Dann zeigt der Wein "Sassicaia" die Herkunft "Toskana, Italien"

  Szenario: Alias hinzufügen
    Angenommen "Frankreich" hat die Region "Côtes du Rhône"
    Wenn ich der Region "Côtes du Rhône" den Alias "Rhone-Tal" hinzufüge
    Und ich den Wein "Syrah" mit Land "Frankreich" und Region "Rhone-Tal" als Text speichere
    Dann zeigt der Wein "Syrah" die Herkunft "Côtes du Rhône, Frankreich"

  Szenario: Unterregionen wandern beim Zusammenführen mit
    Angenommen "Bolgheri" liegt in "Tuscany" in "Italien"
    Und "Italien" hat die Region "Toskana"
    Wenn ich die Region "Tuscany" in "Toskana" zusammenführe
    Dann hat "Bolgheri" die Elternregion "Toskana"

  Szenario: Region in eigene Unterregion zusammenführen
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Wenn ich die Region "Toskana" in "Bolgheri" zusammenführe
    Dann wird die Aktion abgelehnt mit "Unterregionen"

  Szenario: Region mit verwendeter Unterregion löschen
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Und mein Keller enthält folgende Weine:
      | Wein  | Flaschen | Land    | Region   |
      | Wein1 | 1        | Italien | Bolgheri |
    Wenn ich die Region "Toskana" lösche
    Dann wird die Aktion als Konflikt abgelehnt mit "1 Wein"

  Szenario: Unbenutzte Region mit Unterregion löschen
    Angenommen "Bolgheri" liegt in "Toskana" in "Italien"
    Wenn ich die Region "Toskana" lösche
    Dann gibt es keine Region "Toskana"
    Und gibt es keine Region "Bolgheri"

  Szenario: Ähnlich klingende andere Region wird nicht vorgeschlagen
    Angenommen "Frankreich" hat die Region "Côtes du Rhône"
    Wenn ich im Formular Land "Frankreich" und Region "Côte Rôtie" prüfe
    Dann kündigt das Formular die neue Region "Côte Rôtie" an
    Und schlägt das Formular keine Region vor
