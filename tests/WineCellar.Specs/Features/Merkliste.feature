# language: de
Funktionalität: Merkliste
  Als Weinfreund möchte ich Weine, die ich gescannt oder gefunden habe, einfach merken,
  ohne sie einzulagern oder zu verkosten.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Wein aus dem Katalog merken
    Angenommen "ben" hat den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 im Keller
    Wenn ich den Katalogwein "Sassicaia" merke
    Dann steht "Sassicaia" auf meiner Merkliste
    Und mein Keller und mein Archiv sind unverändert leer

  Szenario: Wein schon gemerkt
    Angenommen "ben" hat den Wein "Sassicaia" von "Tenuta San Guido" aus 2021 im Keller
    Und ich habe den Katalogwein "Sassicaia" gemerkt
    Wenn ich den Katalogwein "Sassicaia" merke
    Dann wird die Aktion abgelehnt mit "schon auf deiner Merkliste"
    Und enthält meine Merkliste 1 Eintrag

  Szenario: Unbekannten Wein von Hand merken
    Wenn ich den neuen Wein "Hauswein" von "Weingut Muster" aus 2022 merke
    Dann steht "Hauswein" auf meiner Merkliste
    Und gibt es im Katalog 1 Wein
    Und mein Keller und mein Archiv sind unverändert leer

  Szenario: Notiz und Entfernen
    Angenommen ich habe den neuen Wein "Hauswein" von "Weingut Muster" aus 2022 gemerkt
    Wenn ich beim gemerkten Wein "Hauswein" die Notiz "beim Händler um die Ecke" speichere
    Dann hat der gemerkte Wein "Hauswein" die Notiz "beim Händler um die Ecke"
    Wenn ich den gemerkten Wein "Hauswein" entferne
    Dann enthält meine Merkliste 0 Einträge
    Und gibt es im Katalog 1 Wein

  Szenario: Neueste zuerst
    Angenommen ich habe den neuen Wein "Erster" von "Weingut Muster" aus 2020 gemerkt
    Und ich habe den neuen Wein "Zweiter" von "Weingut Muster" aus 2020 gemerkt
    Dann zeigt meine Merkliste zuerst "Zweiter"

  Szenario: Merkliste ist privat
    Angenommen ich habe den neuen Wein "Hauswein" von "Weingut Muster" aus 2022 gemerkt
    Wenn ich als "ben" angemeldet bin
    Dann enthält meine Merkliste 0 Einträge
    Wenn ich Annas gemerkten Wein "Hauswein" entferne
    Dann wird die Aktion abgelehnt mit "nicht gefunden"

  Szenario: Gemerkten Wein einlagern
    Angenommen ich habe den neuen Wein "Hauswein" von "Weingut Muster" aus 2022 gemerkt
    Wenn ich den Katalogwein "Hauswein" mit 2 Flaschen in meinen Keller übernehme
    Dann hat "anna" 2 Flaschen "Hauswein"
    Und steht "Hauswein" auf meiner Merkliste

  Szenario: Kontolöschung entfernt die Merkliste
    Angenommen ich habe den neuen Wein "Hauswein" von "Weingut Muster" aus 2022 gemerkt
    Wenn das Konto von "anna" gelöscht wird
    Dann gibt es keine Einträge auf Merklisten mehr

  Szenario: Doppelte Katalogweine werden zusammengeführt
    Angenommen vor der Umstellung hat "anna" den Wein "Barolo" aus 2019 mit 1 Flasche
    Und vor der Umstellung hat "ben" den Wein "Barolo" aus 2019 mit 1 Flasche
    Und "anna" hat jeden Katalogwein "Barolo" gemerkt
    Wenn die Umstellung läuft
    Dann gibt es im Katalog 1 Wein
    Und hat "anna" genau einen gemerkten Wein "Barolo"

  # ----- Foto-Entwurf mit Ziel Merkliste -----

  Szenario: Foto für die Merkliste aufnehmen und übernehmen
    Angenommen der Agent erkennt:
      | Feld     | Wert             | Herkunft |
      | Name     | Sassicaia        | Etikett  |
      | Weingut  | Tenuta San Guido | Etikett  |
      | Jahrgang | 2021             | Etikett  |
    Wenn ich ein Foto des Etiketts für die Merkliste aufnehme
    Dann ist der Entwurf für das Ziel "Merkliste" bestimmt
    Und ich habe heute 1 Recherchen verbraucht
    Wenn der Agent die Recherche abschließt
    Und ich den Entwurf auf die Merkliste übernehme
    Dann steht "Sassicaia" auf meiner Merkliste
    Und sehe ich keine Entwürfe
    Und mein Keller und mein Archiv sind unverändert leer

  Szenario: Merkliste-Entwurf nicht als Wein übernehmen
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts für die Merkliste aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf in den Keller übernehmen will
    Dann wird die Aktion abgelehnt mit "Merkliste"
