# language: de
Funktionalität: Verkostungsbuch
  Als Weinfreund möchte ich auf Verkostungen probierte Weine in der App festhalten,
  damit ich sie wie im Papier-Verkostungsbuch nachschlagen und auswerten kann.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  # ----- Erfassen -----

  Szenario: Eintrag anlegen
    Angenommen ich habe die Rebsorten "Cabernet Sauvignon" und "Cabernet Franc"
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert                                    |
      | Weingut   | Tenuta San Guido                        |
      | Name      | Sassicaia                               |
      | Rebsorten | Cabernet Sauvignon, Cabernet Franc      |
      | Jahrgang  | 2021                                    |
      | Alkohol   | 13,5                                    |
      | Bewertung | Hammer                                  |
    Dann enthält mein Verkostungsbuch 1 Eintrag
    Und der Eintrag "Sassicaia" zeigt die Rebsorten "Cabernet Sauvignon, Cabernet Franc", Jahrgang 2021, Alkohol 13,5 und Bewertung "Hammer"
    Und mein Keller und mein Archiv sind unverändert leer

  Szenario: Nur mit Bezeichnung
    Wenn ich eine Verkostung speichere:
      | Feld | Wert      |
      | Name | Hauswein  |
    Dann enthält mein Verkostungsbuch 1 Eintrag

  Szenario: Weder Weingut noch Bezeichnung
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert |
      | Jahrgang  | 2021 |
    Dann wird die Aktion abgelehnt mit "Weingut oder Weinbezeichnung"
    Und enthält mein Verkostungsbuch 0 Einträge

  Szenario: Ungültiger Alkoholgehalt
    Wenn ich eine Verkostung speichere:
      | Feld    | Wert     |
      | Name    | Sassicaia |
      | Alkohol | 40       |
    Dann wird die Aktion abgelehnt mit "Alkoholgehalt"

  Szenario: Ungültige Bewertung
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert      |
      | Name      | Sassicaia |
      | Bewertung | 5,3       |
    Dann wird die Aktion abgelehnt mit "Bewertung"

  Szenario: Rebsorte eines anderen Nutzers ist nutzbar
    Angenommen ich habe die Rebsorte "Furmint"
    Und ich bin als "ben" angemeldet
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert     |
      | Name      | Tokajer  |
      | Rebsorten | Furmint  |
    Dann zeigt der Eintrag "Tokajer" die Rebsorten "Furmint"

  Szenario: Bewertung Hammer zählt als höchste Stufe
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert      |
      | Name      | Sassicaia |
      | Bewertung | Hammer    |
    Dann hat der Eintrag "Sassicaia" die Bewertung 7

  # ----- Rebsorten mit Anteilen -----

  Szenario: Rebsorten mit Anteilen
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert                                        |
      | Name      | Bela Rex                                    |
      | Rebsorten | Blaufränkisch 60, Zweigelt 25, St. Laurent  |
    Dann der Eintrag "Bela Rex" zeigt die Rebsortenanteile "Blaufränkisch 60 %, Zweigelt 25 %, St. Laurent"

  Szenario: Anteile ergeben zusammen mehr als 100
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert                       |
      | Name      | Bela Rex                   |
      | Rebsorten | Blaufränkisch 70, Zweigelt 40 |
    Dann wird die Aktion abgelehnt mit "höchstens 100"
    Und enthält mein Verkostungsbuch 0 Einträge

  Szenario: Ungültiger Anteil
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert                  |
      | Name      | Bela Rex              |
      | Rebsorten | Blaufränkisch 120     |
    Dann wird die Aktion abgelehnt mit "zwischen 1 und 100"

  Szenario: Rebsorten zusammenführen mit Anteilen
    Angenommen ich habe eine Verkostung:
      | Feld      | Wert                            |
      | Name      | Bela Rex                        |
      | Rebsorten | Blaufränkisch 50, Blaufrankisch 30 |
    Wenn ich die Rebsorte "Blaufrankisch" in "Blaufränkisch" zusammenführe
    Dann der Eintrag "Bela Rex" zeigt die Rebsortenanteile "Blaufränkisch 80 %"

  # ----- Zeitstempel -----

  Szenario: Standardzeitpunkt
    Wenn ich eine Verkostung speichere:
      | Feld | Wert      |
      | Name | Sassicaia |
    Dann trägt der Eintrag "Sassicaia" den Zeitpunkt des Speicherns

  Szenario: Nachtragen
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert           |
      | Name      | Sassicaia      |
      | Zeitpunkt | gestern 19:30  |
    Dann trägt der Eintrag "Sassicaia" den Zeitpunkt "gestern 19:30"

  Szenario: Zeitpunkt in der Zukunft
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert      |
      | Name      | Sassicaia |
      | Zeitpunkt | morgen    |
    Dann wird die Aktion abgelehnt mit "Zukunft"

  Szenario: Neueste zuerst
    Angenommen ich habe eine Verkostung:
      | Feld      | Wert             |
      | Name      | Alt              |
      | Zeitpunkt | gestern 10:00    |
    Und ich habe eine Verkostung:
      | Feld      | Wert             |
      | Name      | Neu              |
      | Zeitpunkt | gestern 20:00    |
    Dann zeigt mein Verkostungsbuch die Reihenfolge "Neu, Alt"

  # ----- Bearbeiten und Löschen -----

  Szenario: Eintrag bearbeiten
    Angenommen ich habe eine Verkostung:
      | Feld      | Wert      |
      | Name      | Sassicaia |
      | Bewertung | 4         |
    Wenn ich die Bewertung des Eintrags "Sassicaia" auf "Top" ändere
    Dann hat der Eintrag "Sassicaia" die Bewertung 6
    Und enthält mein Verkostungsbuch 1 Eintrag

  Szenario: Eintrag löschen
    Angenommen ich habe eine Verkostung:
      | Feld | Wert      |
      | Name | Sassicaia |
    Wenn ich den Eintrag "Sassicaia" lösche
    Dann enthält mein Verkostungsbuch 0 Einträge

  Szenario: Fremder Eintrag
    Angenommen ich habe eine Verkostung:
      | Feld | Wert      |
      | Name | Sassicaia |
    Und ich bin als "ben" angemeldet
    Dann enthält mein Verkostungsbuch 0 Einträge
    Wenn ich den Eintrag "Sassicaia" von Anna ändere oder lösche
    Dann wird die Aktion abgelehnt mit "nicht gefunden"

  Szenario: Verwendete Rebsorte lässt sich nicht löschen
    Angenommen ich habe die Rebsorte "Zweigelt"
    Und ich habe eine Verkostung:
      | Feld      | Wert      |
      | Name      | Zweigelt  |
      | Rebsorten | Zweigelt  |
    Wenn ich die Rebsorte "Zweigelt" lösche
    Dann wird die Aktion als Konflikt abgelehnt

  # ----- Smarte Suche -----

  Szenariogrundriss: Tippfehler und Umlaute
    Angenommen ich habe im Keller "Sassicaia" von "Tenuta San Guido"
    Und ich habe im Keller "Grüner Veltliner Smaragd" von "Weingut Prager"
    Wenn ich nach "<Eingabe>" suche
    Dann wird "<Wein>" vorgeschlagen

    Beispiele:
      | Eingabe           | Wein                     |
      | sasicaia          | Sassicaia                |
      | SASSICAIA         | Sassicaia                |
      | tenuta san guid   | Sassicaia                |
      | smaragd gruner    | Grüner Veltliner Smaragd |
      | prager veltliner  | Grüner Veltliner Smaragd |

  Szenario: Quellen Archiv und frühere Verkostung
    Angenommen ich habe im Keller "Blaufränkisch" von "Moric"
    Und ich habe eine Verkostung:
      | Feld    | Wert       |
      | Weingut | Gesellmann |
      | Name    | Hochberg   |
    Wenn ich 1 Flasche "Blaufränkisch" trinke
    Und ich nach "blaufrankisch" suche
    Dann wird "Blaufränkisch" vorgeschlagen
    Wenn ich nach "hochbeg" suche
    Dann wird "Hochberg" vorgeschlagen

  Szenario: Gleicher Wein nur einmal
    Angenommen ich habe im Keller "Sassicaia" von "Tenuta San Guido" mit Jahrgang 2021
    Und ich habe eine Verkostung:
      | Feld     | Wert             |
      | Weingut  | Tenuta San Guido |
      | Name     | Sassicaia        |
      | Jahrgang | 2021             |
      | Alkohol  | 13,5             |
    Wenn ich nach "sassicaia" suche
    Dann enthalten die Vorschläge genau 1 Treffer
    Und der Vorschlag "Sassicaia" hat den Alkoholgehalt 13,5

  Szenario: Vorschlag übernehmen
    Angenommen ich habe die Rebsorte "Grüner Veltliner"
    Und ich habe eine Verkostung:
      | Feld      | Wert              |
      | Weingut   | Weingut Prager    |
      | Name      | Smaragd           |
      | Rebsorten | Grüner Veltliner 100 |
      | Jahrgang  | 2022              |
      | Alkohol   | 13,5              |
    Wenn ich nach "prager smaragt" suche
    Dann schlägt der Vorschlag "Smaragd" Weingut "Weingut Prager", Jahrgang 2022, Alkohol 13,5 und die Rebsorte "Grüner Veltliner" vor
    Und schlägt der Vorschlag "Smaragd" die Rebsortenanteile "Grüner Veltliner 100 %" vor

  Szenario: Kein Treffer
    Angenommen ich habe im Keller "Sassicaia" von "Tenuta San Guido"
    Wenn ich nach "Zweigelt Rubin Carnuntum" suche
    Dann gibt es keinen Vorschlag

  Szenario: Weine anderer kommen aus dem Katalog, ihre Verkostungen bleiben privat
    Angenommen ich habe im Keller "Sassicaia" von "Tenuta San Guido"
    Und ich habe eine Verkostung:
      | Feld        | Wert          |
      | Name        | Tignanello    |
      | Bewertung   | 4             |
    Und ich bin als "ben" angemeldet
    Wenn ich nach "Sassicaia" suche
    Dann wird "Sassicaia" aus dem Katalog vorgeschlagen
    Wenn ich nach "Tignanello" suche
    Dann gibt es keinen Vorschlag

  Szenario: Verkostung mit Katalogwein verknüpfen
    Angenommen ich habe im Keller "Sassicaia" von "Tenuta San Guido"
    Und "Sassicaia" hat ein Etikettenbild
    Und ich bin als "ben" angemeldet
    Wenn ich nach "Sassicaia" suche
    Und ich den Vorschlag "Sassicaia" als Verkostung mit der Bewertung "5" speichere
    Dann verweist der Eintrag "Sassicaia" auf den Katalogwein und zeigt dessen Etikett

  # ----- Foto -----

  Szenario: Entwurf für eine Verkostung
    Wenn ich ein Foto des Etiketts für eine Verkostung aufnehme
    Dann ist der Entwurf für das Ziel "Verkostung" bestimmt
    Und ich habe heute 1 Recherchen verbraucht
    Und der Hintergrunddienst wurde geweckt

  Szenario: Foto zu Verkostung übernehmen
    Angenommen der Agent erkennt:
      | Feld     | Wert             | Herkunft |
      | Name     | Sassicaia        | Etikett  |
      | Weingut  | Tenuta San Guido | Etikett  |
      | Jahrgang | 2021             | Etikett  |
      | Alkohol  | 13,5             | Etikett  |
    Und ich habe ein Foto des Etiketts für eine Verkostung aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf als Verkostung mit der Bewertung "4,5" speichere
    Dann enthält mein Verkostungsbuch 1 Eintrag
    Und der Eintrag "Sassicaia" hat Jahrgang 2021, Alkohol 13,5 und Bewertung "4,5"
    Und mein Keller und mein Archiv sind unverändert leer
    Und sehe ich keine Entwürfe
    Und es sind keine Bilder mehr gespeichert

  Szenario: Entwurf erst nach Speichern übernommen
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts für eine Verkostung aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf öffne
    Dann hat der Entwurf den Status "fertig"
    Und enthält mein Verkostungsbuch 0 Einträge

  Szenario: Verkostungsentwurf nicht als Wein übernehmbar
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts für eine Verkostung aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich versuche, den Entwurf als Wein zu übernehmen
    Dann wird die Aktion als Konflikt abgelehnt mit "Verkostung"

  Szenario: Keller-Entwurf nicht als Verkostung übernehmbar
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf als Verkostung mit der Bewertung "4" speichere
    Dann wird die Aktion als Konflikt abgelehnt mit "Keller"

  Szenario: Alkoholgehalt vom Etikett
    Angenommen der Agent erkennt:
      | Feld    | Wert | Herkunft |
      | Name    | Wein | Etikett  |
      | Alkohol | 13,5 | Etikett  |
    Und ich habe ein Foto des Etiketts aufgenommen
    Wenn der Agent die Recherche abschließt
    Dann hat der Entwurf den Alkoholgehalt 13,5 vom Etikett

  Szenario: Unplausibler Alkoholgehalt
    Angenommen der Agent erkennt:
      | Feld    | Wert | Herkunft |
      | Name    | Wein | Etikett  |
      | Alkohol | 135  | Etikett  |
    Und ich habe ein Foto des Etiketts aufgenommen
    Wenn der Agent die Recherche abschließt
    Dann hat der Entwurf keinen Alkoholgehalt

  # ----- Mit KI suchen -----

  Szenario: Wein mit KI finden
    Angenommen der Agent erkennt:
      | Feld      | Wert              | Herkunft |
      | Weingut   | Gesellmann        | Web      |
      | Name      | Bela Rex          | Web      |
      | Alkohol   | 14                | Web      |
      | Rebsorten | Blaufränkisch 60, Zweigelt 40 | Web |
    Wenn ich mit KI nach "bela rex gesellman" suche
    Dann erkennt die KI Weingut "Gesellmann", Bezeichnung "Bela Rex" und Alkohol 14
    Und erkennt die KI die Rebsorte "Blaufränkisch"
    Und erkennt die KI die Rebsortenanteile "Blaufränkisch 60 %, Zweigelt 40 %"
    Und die KI wurde ohne Foto mit dem Text "bela rex gesellman" befragt
    Und ich habe heute 1 Recherchen verbraucht
    Und enthält mein Verkostungsbuch 0 Einträge

  Szenario: KI findet keinen Wein
    Angenommen der Agent erkennt keinen Wein
    Wenn ich mit KI nach "asdfgh" suche
    Dann wird die Aktion abgelehnt mit "kein passender Wein"
    Und ich habe heute 1 Recherchen verbraucht

  Szenario: Zu kurzer Suchtext
    Wenn ich mit KI nach "ab" suche
    Dann wird die Aktion abgelehnt mit "drei Zeichen"
    Und die KI wurde nicht befragt
    Und ich habe heute 0 Recherchen verbraucht

  Szenario: Tageslimit erreicht
    Angenommen das Tageslimit ist 2 und ich habe heute 2 Recherchen gestartet
    Wenn ich mit KI nach "bela rex" suche
    Dann wird die Aktion abgelehnt mit "Tageslimit"
    Und die KI wurde nicht befragt

  Szenario: Ohne API-Schlüssel
    Angenommen der Server hat keinen API-Schlüssel für den KI-Dienst
    Wenn ich mit KI nach "bela rex" suche
    Dann wird die Aktion abgelehnt mit "nicht verfügbar"
    Und die KI wurde nicht befragt

  # ----- Getrunkene Kellerflaschen -----

  Szenario: Getrunkene Kellerflasche erscheint im Verkostungsbuch
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 1 Flasche "Blaufränkisch" trinke und mit "Top" bewerte
    Dann enthält mein Verkostungsbuch 1 Eintrag
    Und der Eintrag "Blaufränkisch" stammt aus dem Keller und hat die Bewertung "Top"

  Szenario: Bewertung im Archiv geändert
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 1 Flasche "Blaufränkisch" trinke und mit 4 Sternen bewerte und anmerke "fein"
    Und ich den Archiveintrag für "Blaufränkisch" nachträglich mit "Hammer" bewerte
    Dann der Eintrag "Blaufränkisch" stammt aus dem Keller und hat die Bewertung "Hammer"

  Szenario: Archiveintrag gelöscht
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 1 Flasche "Blaufränkisch" trinke
    Und ich den Archiveintrag für "Blaufränkisch" rückgängig mache
    Dann enthält mein Verkostungsbuch 0 Einträge

  Szenario: Verschenkte und verkaufte Flaschen erscheinen nicht
    Angenommen mein Keller enthält 3 Flaschen "Sekt Rosé"
    Wenn ich 1 Flasche "Sekt Rosé" an "Ben" verschenke
    Und ich 1 Flasche "Sekt Rosé" für 20 € an "Ben" verkaufe
    Dann enthält mein Verkostungsbuch 0 Einträge

  Szenario: Mehrere Flaschen auf einmal ergeben einen Eintrag
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 2 Flaschen "Blaufränkisch" trinke
    Dann enthält mein Verkostungsbuch 1 Eintrag

  Szenario: Kellereinträge lassen sich nicht als Verkostung ändern
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 1 Flasche "Blaufränkisch" trinke
    Und ich den Eintrag "Blaufränkisch" lösche
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
    Und das Archiv enthält 1 Eintrag

  Szenario: Fremde Kellerflaschen erscheinen nicht
    Angenommen mein Keller enthält 3 Flaschen "Blaufränkisch"
    Wenn ich 1 Flasche "Blaufränkisch" trinke
    Und ich bin als "ben" angemeldet
    Dann enthält mein Verkostungsbuch 0 Einträge

  Szenario: Messeverkostung bleibt außerhalb des Archivs
    Wenn ich eine Verkostung speichere:
      | Feld | Wert      |
      | Name | Sassicaia |
    Dann das Archiv enthält 0 Einträge
    Und der Eintrag "Sassicaia" stammt nicht aus dem Keller
