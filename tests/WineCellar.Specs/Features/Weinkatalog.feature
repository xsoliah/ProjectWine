# language: de
Funktionalität: Gemeinsamer Weinkatalog
  Als Weinsammler möchte ich, dass es jeden Wein pro Jahrgang nur einmal gibt,
  damit alle Benutzer dieselben Stammdaten und dasselbe Etikett sehen und ich Weine anderer übernehmen kann.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Zweiter Benutzer erfasst denselben Wein
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Wenn ich den Wein "SASSICAIA" von "tenuta san guido" aus 2021 mit 2 Flaschen anlege
    Dann gibt es im Katalog 1 Wein
    Und enthält mein Keller 2 Flaschen "Sassicaia"

  Szenario: Anderer Jahrgang ist ein eigener Katalogwein
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich den Wein "Sassicaia" von "Tenuta San Guido" aus 2020 mit 1 Flasche anlege
    Dann gibt es im Katalog 2 Weine

  Szenario: Andere Flaschengröße ist ein eigener Katalogwein
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 als Magnum anlege
    Dann gibt es im Katalog 2 Weine

  Szenario: Wein erneut hinzufügen
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 2 Flaschen anlege
    Dann enthält mein Keller 3 Flaschen "Sassicaia"
    Und habe ich 1 Kellereintrag

  Szenario: Stammdaten gelten für alle Besitzer
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Und ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich beim Wein "Sassicaia" das Trinkfenster auf 2028 bis 2040 setze
    Und ich bin als "anna" angemeldet
    Dann hat mein Wein "Sassicaia" das Trinkfenster 2028 bis 2040

  Szenario: Beim Hinzufügen werden Stammdaten nur ergänzt
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Wenn ich den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit dem Trinkfenster 2030 bis 2045 anlege
    Und ich bin als "anna" angemeldet
    Dann hat mein Wein "Sassicaia" das Trinkfenster 2030 bis 2045

  Szenario: Persönliches bleibt privat
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche, Preis 180 und Notiz "Geburtstag" an
    Und ich bin als "ben" angemeldet
    Wenn ich im Katalog "sassicaia" suche
    Dann findet die Katalogsuche "Sassicaia"
    Und zeigt der Katalogtreffer "Sassicaia" keinen eigenen Bestand
    Wenn ich den Katalogwein "Sassicaia" mit 1 Flasche in meinen Keller übernehme
    Dann hat mein Wein "Sassicaia" keinen Preis und keine Notiz

  Szenario: Fremden Wein im Katalog finden
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Wenn ich im Katalog "sasicaia tenuta" suche
    Dann findet die Katalogsuche "Sassicaia"

  Szenario: Eigene Weine zuerst
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2020 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Und ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich im Katalog "sassicaia" suche
    Dann ist der erste Katalogtreffer der Jahrgang 2021

  Szenario: Suche per Barcode
    Angenommen ich lege den Wein "Zweigelt" mit dem Barcode "9001234567896" an
    Und ich bin als "ben" angemeldet
    Wenn ich im Katalog den Barcode "9001234567896" suche
    Dann findet die Katalogsuche "Zweigelt"

  Szenario: Barcode-Scan findet einen Wein aus dem Katalog
    Angenommen ich lege den Wein "Zweigelt" mit dem Barcode "9001234567896" an
    Und ich bin als "ben" angemeldet
    Wenn ich den Barcode "9001234567896" nachschlage
    Dann liefert die Suche den Katalogwein "Zweigelt"

  Szenario: In den Keller übernehmen ohne Foto
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und "Sassicaia" hat ein Etikettenbild
    Und ich bin als "ben" angemeldet
    Wenn ich den Katalogwein "Sassicaia" mit 2 Flaschen in meinen Keller übernehme
    Dann enthält mein Keller 2 Flaschen "Sassicaia"
    Und zeigt mein Wein "Sassicaia" das Etikett des Katalogweins

  Szenario: Rebsorte korrigieren gilt für alle
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Und ich bin als "ben" angemeldet
    Und ich übernehme den Katalogwein "Sassicaia" in meinen Keller
    Wenn ich einem vorhandenen Wein "Sassicaia" die Rebsorte "Cabernet Sauvignon" gebe
    Und ich bin als "anna" angemeldet
    Dann hat mein Wein "Sassicaia" die Rebsorte "Cabernet Sauvignon"

  Szenario: Änderung ergibt Dublette
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2020 mit 1 Flasche an
    Und ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich beim Wein "Sassicaia" aus 2020 den Jahrgang auf 2021 ändere
    Dann wird die Aktion abgelehnt mit "gibt es im Katalog bereits"

  Szenario: Kellereintrag löschen lässt den Katalogwein bestehen
    Angenommen ich lege den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 mit 1 Flasche an
    Wenn ich den Wein "Sassicaia" lösche
    Dann gibt es im Katalog 1 Wein
