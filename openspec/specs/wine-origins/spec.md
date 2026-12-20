# wine-origins Specification

## Purpose

Benutzer pflegen Länder und Regionen als verknüpfte Stammdaten, in denen jede Region zu genau einem Land gehört. So wird die Herkunft eines Weins eindeutig erfasst und lässt sich verlässlich auswerten.

## Requirements

### Requirement: Land anlegen
Das System SHALL einem angemeldeten Benutzer erlauben, ein Land mit einem Namen anzulegen. Ländernamen MUST pro Benutzer eindeutig sein, ohne Beachtung von Groß- und Kleinschreibung und von Leerzeichen am Anfang und Ende.

#### Scenario: Neues Land
- **WHEN** ich das Land „Italien“ anlege
- **THEN** erscheint „Italien“ in meiner Länderliste ohne Regionen

#### Scenario: Doppeltes Land
- **GIVEN** ich habe das Land „Italien“
- **WHEN** ich das Land „italien “ anlege
- **THEN** lehnt das System die Aktion als Konflikt ab

#### Scenario: Leerer Name
- **WHEN** ich ein Land ohne Namen anlege
- **THEN** lehnt das System die Aktion ab

### Requirement: Region einem Land zuordnen
Das System SHALL erlauben, eine Region mit Namen unter einem bestehenden eigenen Land und optional unter einer Elternregion desselben Landes anzulegen. Jede Region MUST genau einem Land angehören. Regionsnamen MUST innerhalb eines Landes eindeutig sein, unabhängig von ihrer Stelle in der Hierarchie und ohne Beachtung von Groß-/Kleinschreibung, Akzenten und Satzzeichen; in verschiedenen Ländern dürfen gleichnamige Regionen existieren.

#### Scenario: Region anlegen
- **GIVEN** ich habe das Land „Italien“
- **WHEN** ich unter „Italien“ die Region „Toskana“ anlege
- **THEN** gehört „Toskana“ zum Land „Italien“

#### Scenario: Doppelte Region im selben Land
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich unter „Italien“ die Region „toskana“ anlege
- **THEN** lehnt das System die Aktion als Konflikt ab

#### Scenario: Akzente zählen nicht
- **GIVEN** „Frankreich“ hat die Region „Médoc“
- **WHEN** ich unter „Frankreich“ die Region „Medoc“ anlege
- **THEN** lehnt das System die Aktion als Konflikt ab

#### Scenario: Gleicher Name in anderem Land
- **GIVEN** „Italien“ hat eine Region „Piemont“
- **WHEN** ich unter „Frankreich“ eine Region „Piemont“ anlege
- **THEN** existieren beide Regionen

### Requirement: Herkunftsliste
Das System SHALL alle Länder des Benutzers alphabetisch sortiert mit ihren Regionen als Baum (je Ebene alphabetisch), den Aliasen und der jeweiligen Anzahl verwendender Weine liefern. Die Anzahl einer Region MUST die Weine ihrer Unterregionen mitzählen und zusätzlich die direkt zugeordneten ausweisen.

#### Scenario: Liste mit Regionen
- **GIVEN** ich habe „Österreich“ mit „Burgenland“ und „Wachau“ sowie „Italien“ mit „Toskana“
- **WHEN** ich die Herkunftsliste abrufe
- **THEN** erhalte ich „Italien“ (Toskana) und „Österreich“ (Burgenland, Wachau) in dieser Reihenfolge

#### Scenario: Baum mit Unterregion
- **GIVEN** „Bolgheri“ liegt in „Toskana“ in „Italien“; 2 Weine verwenden „Bolgheri“, 1 Wein „Toskana“
- **WHEN** ich die Herkunftsliste abrufe
- **THEN** zeigt „Toskana“ 3 Weine (davon 1 direkt) und enthält „Bolgheri“ mit 2 Weinen

### Requirement: Herkunft eines Weins
Beim Anlegen und Bearbeiten eines Weins SHALL der Benutzer optional ein Land und optional eine Region wählen. Eine Region MUST zum gewählten Land gehören; eine Region ohne Land MUST abgelehnt werden.

#### Scenario: Land und Region
- **GIVEN** „Toskana“ gehört zu „Italien“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Toskana“ speichere
- **THEN** zeigt der Wein die Herkunft „Toskana, Italien“

#### Scenario: Nur Land
- **WHEN** ich einen Wein nur mit Land „Italien“ speichere
- **THEN** zeigt der Wein die Herkunft „Italien“ ohne Region

#### Scenario: Region passt nicht zum Land
- **GIVEN** „Wachau“ gehört zu „Österreich“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Wachau“ speichere
- **THEN** lehnt das System die Aktion ab

#### Scenario: Region ohne Land
- **WHEN** ich einen Wein mit Region „Toskana“, aber ohne Land speichere
- **THEN** lehnt das System die Aktion ab

### Requirement: Herkunft direkt im Wein-Formular anlegen
Das Wein-Formular SHALL Land und Region als Auswahl aus den eigenen Stammdaten anbieten, wobei die Regionsauswahl nur Regionen des gewählten Landes als Baum zeigt. Eine eingegebene, noch unbekannte Land- oder Regionsangabe MUST das Speichern nicht blockieren: das Formular weist darauf hin, dass der Eintrag neu angelegt wird (bzw. welcher ähnliche Eintrag vorgeschlagen wird), und das System legt ihn beim Speichern automatisch an. Die bereits eingegebenen Formulardaten bleiben dabei erhalten.

#### Scenario: Regionen nach Land gefiltert
- **GIVEN** „Italien“ hat „Toskana“ und „Österreich“ hat „Wachau“
- **WHEN** ich im Formular das Land „Italien“ wähle
- **THEN** bietet die Regionsauswahl nur „Toskana“ an

#### Scenario: Neue Region ohne Vorab-Anlegen
- **GIVEN** „Italien“ hat keine Region „Chianti“
- **WHEN** ich im Formular Land „Italien“ und Region „Chianti“ eingebe und speichere
- **THEN** wird der Wein gespeichert und „Chianti“ angelegt, ohne dass ich es zuvor bestätigen muss
- **AND** das Formular hat vorher den Hinweis „Chianti wird neu angelegt“ gezeigt

#### Scenario: Neues Land aus dem Formular
- **WHEN** ich im Formular ein Land „Portugal“ eingebe, das es noch nicht gibt, und speichere
- **THEN** wird „Portugal“ als Land angelegt und vom Wein verwendet
- **AND** das Formular hat vorher den Hinweis „Portugal wird neu angelegt“ gezeigt
- **AND** die bereits eingegebenen Formulardaten bleiben erhalten

#### Scenario: Treffer im Formular
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich im Formular die Region „Toscana“ eingebe
- **THEN** wird „Toskana“ als Treffer angezeigt und ausgewählt, ohne eine neue Region anzulegen

#### Scenario: Landwechsel entfernt unpassende Region
- **GIVEN** im Formular sind „Italien“ und „Toskana“ gewählt
- **WHEN** ich das Land auf „Österreich“ ändere
- **THEN** ist keine Region mehr ausgewählt

### Requirement: Barcode-Vorbelegung ordnet das Land zu
Liefert die externe Barcode-Datenbank ein Land oder eine Region, SHALL das System sie nach den Regeln der Ähnlichkeitserkennung dem eigenen Land bzw. der eigenen Region zuordnen. Gibt es keine Entsprechung, MUST das Formular den Namen als neu anzulegenden Eintrag anzeigen; angelegt wird er erst beim Speichern des Weins.

#### Scenario: Land vorhanden
- **GIVEN** ich habe das Land „Italy“
- **WHEN** ein Barcode-Scan das Land „Italy“ liefert
- **THEN** ist im Formular das Land „Italy“ ausgewählt

#### Scenario: Land unbekannt
- **GIVEN** ich habe weder „Italy“ noch ein ähnliches Land
- **WHEN** ein Barcode-Scan das Land „Italy“ liefert
- **THEN** zeigt das Formular „Italy“ als neu anzulegendes Land
- **AND** es wird erst beim Speichern des Weins angelegt

### Requirement: Land oder Region umbenennen
Das System SHALL das Umbenennen von Ländern und Regionen erlauben. Alle Weine MUST danach den neuen Namen zeigen; die Eindeutigkeitsregeln gelten weiterhin.

#### Scenario: Region umbenennen
- **GIVEN** zwei Weine haben die Region „Toscana“
- **WHEN** ich „Toscana“ in „Toskana“ umbenenne
- **THEN** zeigen beide Weine die Region „Toskana“

### Requirement: Dubletten zusammenführen
Das System SHALL erlauben, ein Land in ein anderes oder eine Region in eine andere Region desselben Landes zusammenzuführen. Dabei MUST jeder Verweis auf den Quelleintrag auf das Ziel umgestellt, der Name der Quelle als Alias des Ziels gespeichert und die Quelle gelöscht werden. Unterregionen der Quellregion MUST unter das Ziel verschoben werden (gleichnamige Unterregionen werden ebenfalls zusammengeführt). Eine Region kann nicht in eine ihrer eigenen Unterregionen zusammengeführt werden. Beim Zusammenführen von Ländern MUST gleichnamige Regionen ebenfalls zusammengeführt und die übrigen unter das Ziel-Land verschoben werden.

#### Scenario: Länder zusammenführen
- **GIVEN** Land „Italy“ mit Region „Tuscany“ und 1 Wein, Land „Italien“ mit Region „Toskana“ und 2 Weinen
- **WHEN** ich „Italy“ in „Italien“ zusammenführe
- **THEN** gibt es kein Land „Italy“ mehr
- **AND** alle 3 Weine haben das Land „Italien“
- **AND** „Italien“ hat die Regionen „Toskana“ und „Tuscany“

#### Scenario: Regionen zusammenführen
- **GIVEN** in „Italien“ haben 1 Wein „Tuscany“ und 2 Weine „Toskana“
- **WHEN** ich „Tuscany“ in „Toskana“ zusammenführe
- **THEN** haben alle 3 Weine die Region „Toskana“
- **AND** „Tuscany“ existiert nicht mehr als Region

#### Scenario: Unterregionen wandern mit
- **GIVEN** „Tuscany“ hat die Unterregion „Bolgheri“ und „Toskana“ hat keine
- **WHEN** ich „Tuscany“ in „Toskana“ zusammenführe
- **THEN** liegt „Bolgheri“ unter „Toskana“

#### Scenario: Region in anderes Land zusammenführen
- **WHEN** ich eine Region aus „Italien“ in eine Region aus „Österreich“ zusammenführe
- **THEN** lehnt das System die Aktion ab

#### Scenario: Region in eigene Unterregion zusammenführen
- **GIVEN** „Bolgheri“ liegt in „Toskana“
- **WHEN** ich „Toskana“ in „Bolgheri“ zusammenführe
- **THEN** lehnt das System die Aktion ab

### Requirement: Land oder Region löschen
Das System SHALL das Löschen eines Landes oder einer Region nur erlauben, wenn kein Wein (auch keiner, der nur noch im Archiv steht) darauf oder auf eine ihrer Unterregionen verweist. Ein Land MUST beim Löschen seine Regionen mitlöschen, eine Region ihre Unterregionen, sofern keine davon verwendet wird.

#### Scenario: Unbenutzte Region löschen
- **GIVEN** die Region „Wachau“ wird von keinem Wein verwendet
- **WHEN** ich „Wachau“ lösche
- **THEN** existiert „Wachau“ nicht mehr

#### Scenario: Region mit verwendeter Unterregion
- **GIVEN** „Bolgheri“ liegt in „Toskana“ und ein Wein verwendet „Bolgheri“
- **WHEN** ich „Toskana“ lösche
- **THEN** lehnt das System die Aktion als Konflikt ab und nennt die Anzahl betroffener Weine

#### Scenario: Verwendetes Land löschen
- **GIVEN** ein Wein hat das Land „Italien“
- **WHEN** ich „Italien“ lösche
- **THEN** lehnt das System die Aktion als Konflikt ab und nennt die Anzahl betroffener Weine

### Requirement: Regionen werden automatisch angelegt
Das System SHALL beim Speichern eines Weins ein angegebenes Land bzw. eine angegebene Region, die der Benutzer noch nicht hat, automatisch anlegen, ohne dass der Benutzer sie vorher von Hand anlegen muss. Das gilt auch für Werte aus der Foto-Erfassung, der Recherche und der Barcode-Vorbelegung. Eine neue Region MUST dem Land des Weins angehören; ein neues Land wird nur angelegt, wenn kein ähnliches vorhanden ist.

#### Scenario: Unbekannte Region wird beim Speichern angelegt
- **GIVEN** ich habe das Land „Italien“ ohne Region „Chianti“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Chianti“ speichere
- **THEN** gibt es unter „Italien“ die Region „Chianti“
- **AND** der Wein zeigt die Herkunft „Chianti, Italien“

#### Scenario: Unbekanntes Land mit Region
- **GIVEN** ich habe kein Land „Portugal“
- **WHEN** ich einen Wein mit Land „Portugal“ und Region „Douro“ speichere
- **THEN** gibt es das Land „Portugal“ mit der Region „Douro“

#### Scenario: Erfassung mit unbekannter Region
- **GIVEN** die Recherche eines Entwurfs liefert Land „Italien“ und Region „Barolo“, die ich noch nicht habe
- **WHEN** ich den Entwurf als Wein übernehme
- **THEN** gibt es die Region „Barolo“ unter „Italien“ und der Wein verwendet sie

### Requirement: Ähnliche Regionen erkennen
Das System SHALL vor dem Anlegen prüfen, ob es im selben Land bereits eine Region oder einen Alias gibt, die dasselbe meint. Als gleich MUST gelten: gleicher Name nach Normalisierung (ohne Groß-/Kleinschreibung, Akzente, Satzzeichen und überzählige Leerzeichen), bekannte Sprachvarianten (z. B. „Toscana“, „Toskana“, „Tuscany“; „Venezia“, „Venezien“, „Veneto“) und Namen mit nur geringem Schreibunterschied. Ein sicherer Treffer MUST ohne Rückfrage verwendet werden; ein unsicherer MUST als Vorschlag angeboten und darf nicht stillschweigend verwendet oder zusammengeführt werden. Ohne Treffer wird eine neue Region angelegt. Dasselbe gilt für Länder (z. B. „Italy“ und „Italien“).

#### Scenario: Sprachvariante wird zugeordnet
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Tuscany“ speichere
- **THEN** verwendet der Wein die Region „Toskana“
- **AND** es wird keine Region „Tuscany“ angelegt

#### Scenario: Schreibunterschied wird erkannt
- **GIVEN** „Italien“ hat die Region „Venezien“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Venezia“ speichere
- **THEN** verwendet der Wein die Region „Venezien“

#### Scenario: Unsicherer Treffer wird vorgeschlagen
- **GIVEN** „Frankreich“ hat die Region „Côtes du Rhône“
- **WHEN** ich im Formular die Region „Rhône“ eingebe, die nur ein Teil des vorhandenen Namens ist
- **THEN** schlägt das Formular „Côtes du Rhône“ vor
- **AND** „Rhône“ wird nur dann neu angelegt, wenn ich den Vorschlag nicht übernehme

#### Scenario: Ähnlich klingende, andere Region wird nicht vorgeschlagen
- **GIVEN** „Frankreich“ hat die Region „Côtes du Rhône“
- **WHEN** ich im Formular die Region „Côte Rôtie“ eingebe
- **THEN** wird „Côte Rôtie“ als neue Region angekündigt, ohne Vorschlag

#### Scenario: Unterschiedliche Regionen bleiben getrennt
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Piemont“ speichere
- **THEN** gibt es „Toskana“ und „Piemont“ als getrennte Regionen

#### Scenario: Land in anderer Sprache
- **GIVEN** ich habe das Land „Italien“
- **WHEN** ein Barcode-Scan das Land „Italy“ liefert
- **THEN** ist im Formular das Land „Italien“ ausgewählt

### Requirement: Regionen verschachteln
Das System SHALL erlauben, dass eine Region eine übergeordnete Region im selben Land hat (z. B. Italien › Toskana › Bolgheri). Eine Region MUST höchstens eine Elternregion haben, nie ihre eigene Nachfahrin sein und nur unter Regionen desselben Landes hängen. Ein Wein verweist auf genau eine, möglichst genaue Region; übergeordnete Regionen ergeben sich aus der Hierarchie. Die Herkunft eines Weins zeigt die Kette vom Genauesten zum Land.

#### Scenario: Unterregion anlegen
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich unter „Toskana“ die Unterregion „Bolgheri“ anlege
- **THEN** hat „Bolgheri“ die Elternregion „Toskana“

#### Scenario: Herkunft zeigt die Kette
- **GIVEN** „Bolgheri“ liegt in „Toskana“ in „Italien“
- **WHEN** ich einen Wein mit Region „Bolgheri“ speichere
- **THEN** zeigt der Wein die Herkunft „Bolgheri, Toskana, Italien“

#### Scenario: Zyklus wird abgelehnt
- **GIVEN** „Bolgheri“ liegt in „Toskana“
- **WHEN** ich „Toskana“ unter „Bolgheri“ einordne
- **THEN** lehnt das System die Aktion ab

#### Scenario: Elternregion in anderem Land
- **WHEN** ich „Bolgheri“ (Italien) unter eine Region aus „Österreich“ einordne
- **THEN** lehnt das System die Aktion ab

#### Scenario: Eindeutigkeit gilt im ganzen Land
- **GIVEN** „Italien“ hat „Toskana“ mit der Unterregion „Bolgheri“ sowie „Piemont“
- **WHEN** ich unter „Piemont“ eine Region „bolgheri“ anlege
- **THEN** lehnt das System die Aktion als Konflikt ab

### Requirement: Klammerangaben ergeben die Hierarchie
Enthält ein Regionsname einen Zusatz in Klammern oder nach Komma bzw. Bindestrich (z. B. „Bolgheri (Toskana)“, „Bolgheri, Toskana“), SHALL das System ihn in Unterregion und Elternregion zerlegen. Die Elternregion wird nach den Regeln der Ähnlichkeitserkennung gesucht oder angelegt, die Unterregion darunter; der Zusatz darf nie Teil des Regionsnamens werden.

#### Scenario: Zerlegung mit vorhandener Elternregion
- **GIVEN** „Italien“ hat die Region „Toskana“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Bolgheri (Tuscany)“ speichere
- **THEN** gibt es „Bolgheri“ unter „Toskana“
- **AND** der Wein verwendet „Bolgheri“
- **AND** es gibt keine Region „Bolgheri (Tuscany)“

#### Scenario: Zerlegung mit neuer Elternregion
- **GIVEN** „Italien“ hat keine Region „Friaul“
- **WHEN** ich einen Wein mit Land „Italien“ und Region „Collio (Friaul)“ speichere
- **THEN** gibt es „Friaul“ und darunter „Collio“

#### Scenario: Unterregion existiert schon
- **GIVEN** „Bolgheri“ liegt in „Toskana“
- **WHEN** ich einen Wein mit Region „Bolgheri (Toskana)“ speichere
- **THEN** verwendet der Wein die vorhandene Region „Bolgheri“ und es entsteht nichts Neues

### Requirement: Aliase für Herkunftsnamen
Das System SHALL zu Ländern und Regionen alternative Namen (Aliase) führen. Beim Zusammenführen MUST der Name der Quelle als Alias des Ziels gespeichert werden; übernimmt der Benutzer einen Vorschlag der Ähnlichkeitserkennung, MUST der eingegebene Name als Alias der gewählten Region gespeichert werden. Ein Alias MUST bei der Ähnlichkeitserkennung wie ein Name wirken, im selben Land (bzw. bei Ländern pro Benutzer) eindeutig sein und darf nicht gleich dem Namen eines anderen Eintrags sein.

#### Scenario: Zusammenführen merkt den alten Namen
- **GIVEN** in „Italien“ gibt es „Tuscany“ und „Toskana“
- **WHEN** ich „Tuscany“ in „Toskana“ zusammenführe
- **THEN** ist „Tuscany“ ein Alias von „Toskana“
- **AND** ein neuer Wein mit Region „Tuscany“ verwendet „Toskana“

#### Scenario: Vorschlag übernehmen
- **GIVEN** „Frankreich“ hat „Côtes du Rhône“
- **WHEN** ich im Formular „Rhône“ eingebe und den Vorschlag „Côtes du Rhône“ übernehme
- **THEN** ist „Rhône“ ein Alias von „Côtes du Rhône“

#### Scenario: Alias von Hand hinzufügen
- **GIVEN** „Frankreich“ hat „Côtes du Rhône“
- **WHEN** ich „Rhone-Tal“ als Alias von „Côtes du Rhône“ hinzufüge
- **THEN** verwendet ein Wein mit Region „Rhone-Tal“ die Region „Côtes du Rhône“

### Requirement: Herkunft ist gemeinsam
Länder und Regionen SHALL eine gemeinsame Liste aller Benutzer sein. Jeder angemeldete Benutzer MUST alle Länder und Regionen sehen, Weinen zuweisen, anlegen, umbenennen, zusammenführen und löschen können.

#### Scenario: Land eines anderen Benutzers verwenden
- **GIVEN** Benutzerin „anna“ hat das Land „Spanien“ angelegt
- **WHEN** Benutzer „ben“ die Länder auflistet und einem Wein „Spanien“ zuweist
- **THEN** erscheint „Spanien“ in seiner Liste und die Zuweisung gelingt

#### Scenario: Kein zweites gleiches Land
- **GIVEN** es gibt das Land „Österreich“
- **WHEN** ein anderer Benutzer „österreich“ anlegen will
- **THEN** wird das vorhandene Land verwendet und kein zweites angelegt

### Requirement: Private Herkunftslisten zusammenführen
Bei der Umstellung SHALL das System gleichnamige Länder (und je Land gleichnamige Regionen am selben Platz der Hierarchie) aller Benutzer zu je einem Eintrag zusammenführen. Aliase MUST erhalten bleiben, und jeder Wein MUST danach auf den zusammengeführten Eintrag verweisen.

#### Scenario: Zwei Benutzer mit „Italien“
- **GIVEN** „anna“ und „ben“ haben je ein Land „Italien“ mit der Region „Toskana“
- **WHEN** die Umstellung läuft
- **THEN** gibt es ein Land „Italien“ mit einer Region „Toskana“, und alle Weine beider verweisen darauf

### Requirement: Grundbestand an Herkunftsdaten
Das System SHALL mit einem Grundbestand bekannter Weinländer und -regionen ausgeliefert werden, in dem Regionen unter Ländern und bei Bedarf unter Elternregionen stehen (z. B. Italien › Toskana › Bolgheri) und gängige Fremdschreibungen als Aliase hinterlegt sind (z. B. „Italy“, „Tuscany“). Die Daten des Grundbestands MUST sich wie selbst angelegte verhalten, also umbenennbar und zusammenführbar sein.

#### Scenario: Region sofort wählbar
- **GIVEN** ich habe noch nie eine Region angelegt
- **WHEN** ich im Wein-Formular Land „Frankreich“ wähle
- **THEN** bietet die Regionsauswahl „Bordeaux“ mit „Médoc“ als Unterregion an

#### Scenario: Alias trifft
- **WHEN** ich im Formular die Region „Tuscany“ eingebe
- **THEN** wird „Toskana“ als Treffer ausgewählt und keine neue Region angelegt
