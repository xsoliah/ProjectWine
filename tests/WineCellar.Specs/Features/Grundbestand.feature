# language: de
Funktionalität: Grundbestand an Weinen, Herkunft und Rebsorten
  Als Weinsammler möchte ich, dass bekannte Weine, Regionen und Rebsorten schon vorhanden sind,
  damit ich Weine finde statt sie neu zu erfassen.

  Grundlage:
    Angenommen der Grundbestand ist noch nicht eingespielt

  Szenario: Erster Start nach dem Update
    Wenn der Grundbestand eingespielt wird
    Dann hat der Katalogwein "Sassicaia" die Herkunft "Italien > Toskana > Bolgheri"
    Und der Katalogwein "Sassicaia" hat die Rebsorten "Cabernet Sauvignon, Cabernet Franc"
    Und der Katalogwein "Sassicaia" hat das Trinkfenster 2025 bis 2050
    Und die Version 1 des Grundbestands ist vermerkt
    Und die Rebsorte "Sangiovese" ist vorhanden
    Und kein Benutzer hat Flaschen im Keller

  Szenario: Weiterer Start ändert nichts
    Angenommen der Grundbestand ist eingespielt
    Und ich merke mir den Datenbestand
    Wenn der Grundbestand erneut eingespielt wird
    Dann ist der Datenbestand unverändert

  Szenario: Neuer Benutzer findet den Wein
    Angenommen der Grundbestand ist eingespielt
    Und ich bin als "carla" angemeldet
    Wenn ich im Katalog "sassicaia" suche
    Dann findet die Katalogsuche "Sassicaia"

  Szenario: Grundbestandswein ins eigene Kellerbuch übernehmen
    Angenommen der Grundbestand ist eingespielt
    Und ich bin als "anna" angemeldet
    Wenn ich den Katalogwein "Sassicaia" mit 2 Flaschen in meinen Keller übernehme
    Dann habe ich 1 Kellereintrag
    Und gibt es im Katalog 2 Weine

  Szenario: Wein mit Etikett
    Wenn der Grundbestand eingespielt wird
    Dann hat der Katalogwein "Sassicaia" ein Etikett mit der Wertung 40

  Szenario: Wein ohne verwendbares Bild
    Wenn der Grundbestand eingespielt wird
    Dann hat der Katalogwein "Tignanello" kein Etikett
    Und der Katalogwein "Tignanello" ist angelegt

  Szenario: Besseres Benutzeretikett ersetzt das Etikett aus dem Grundbestand
    Angenommen der Grundbestand ist eingespielt
    Dann ersetzt ein Etikett mit der Wertung 60 das Etikett von "Sassicaia"
    Und ein Etikett mit der Wertung 40 ersetzt das Etikett von "Sassicaia" nicht

  Szenario: Wein existiert schon
    Angenommen es gibt den Katalogwein "Tenuta San Guido" "Sassicaia" 2019 mit eigenem Etikett und dem Trinkfenster 2030 bis 2040
    Wenn der Grundbestand eingespielt wird
    Dann gibt es den Katalogwein "Sassicaia" genau einmal
    Und der Katalogwein "Sassicaia" hat das Trinkfenster 2030 bis 2040
    Und der Katalogwein "Sassicaia" hat weiterhin das eigene Etikett

  Szenario: Vorhandener Wein ohne Etikett
    Angenommen es gibt den Katalogwein "Tenuta San Guido" "Sassicaia" 2019 ohne Etikett
    Wenn der Grundbestand eingespielt wird
    Dann hat der Katalogwein "Sassicaia" ein Etikett mit der Wertung 40
    Und gibt es den Katalogwein "Sassicaia" genau einmal

  Szenario: Land mit anderer Schreibung
    Angenommen es gibt das Land "Italy"
    Wenn der Grundbestand eingespielt wird
    Dann gibt es genau ein Land mit Italien-Bezug
    Und der Katalogwein "Sassicaia" hat das Land "Italy"

  Szenario: Umbenannte Region
    Angenommen es gibt in Italien die Region "Toscana"
    Wenn der Grundbestand eingespielt wird
    Dann gibt es genau eine Region "Toscana" in Italien
    Und der Katalogwein "Tignanello" hat die Region "Toscana"

  Szenario: Vorhandene Rebsorte wird nicht doppelt angelegt
    Angenommen es gibt die Rebsorte "sangiovese"
    Wenn der Grundbestand eingespielt wird
    Dann gibt es genau eine Rebsorte "Sangiovese"

  Szenario: Abbruch mitten im Import
    Angenommen der Grundbestand enthält am Ende einen fehlerhaften Wein
    Wenn der Grundbestand eingespielt wird
    Dann ist der Import fehlgeschlagen
    Und es gibt keine Katalogweine, Länder, Regionen und Rebsorten
    Und keine Version des Grundbestands ist vermerkt
    Wenn der Grundbestand korrigiert und erneut eingespielt wird
    Dann hat der Katalogwein "Sassicaia" die Herkunft "Italien > Toskana > Bolgheri"
    Und die Version 1 des Grundbestands ist vermerkt
