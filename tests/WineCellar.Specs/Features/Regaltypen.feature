# language: de
Funktionalität: Regaltypen
  Als Kellerbesitzer möchte ich wählen, wie mein Regal gebaut ist – geschlossen, offen, als Metallgitter oder als Weinfass –,
  damit mein Keller in der App so aussieht wie in Wirklichkeit.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Offenes Regal anlegen
    Wenn ich ein Regal "Gewölbe" vom Typ "Offen" mit Höhe 4 und Breite 8 anlege
    Dann hat das Regal "Gewölbe" den Typ "Offen"
    Und existiert das Regal "Gewölbe" mit einer Kapazität von 32 Fächern

  Szenario: Ohne Typangabe ist ein Regal geschlossen
    Wenn ich ein Regal "Keller links" mit Höhe 5 und Breite 6 anlege
    Dann hat das Regal "Keller links" den Typ "Geschlossen"

  Szenario: Typ wechseln behält die Belegung
    Angenommen mein Keller enthält 4 Flaschen "Zweigelt"
    Und ich habe ein Regal "Keller links" mit Höhe 5 und Breite 6
    Und von "Zweigelt" liegen 4 Flaschen in "Keller links"
    Wenn ich den Typ von "Keller links" auf "Metallgitter" ändere
    Dann hat das Regal "Keller links" den Typ "Metallgitter"
    Und hat das Regal "Keller links" 4 belegte und 26 freie Fächer
    Und ist "Keller links" Reihe 1, Spalte 4 mit "Zweigelt" belegt

  Szenario: Kleines Weinfass anlegen
    Wenn ich ein kleines Weinfass "Fass" anlege
    Dann hat das Regal "Fass" den Typ "Weinfass"
    Und existiert das Regal "Fass" mit einer Kapazität von 24 Fächern
    Und hat das Fass "Fass" die Lagen "3, 4, 5 | 5, 4, 3"

  Szenario: Großes Weinfass fasst mehr
    Wenn ich ein großes Weinfass "Großes Fass" anlege
    Dann existiert das Regal "Großes Fass" mit einer Kapazität von 44 Fächern

  Szenario: Weinfass ohne Größe
    Wenn ich ein Weinfass "Fass" ohne Größe anlege
    Dann wird die Aktion abgelehnt mit "Größe"

  Szenario: Flasche ins Fass legen
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Und ich habe ein kleines Weinfass "Fass"
    Wenn ich eine Flasche "Sassicaia" in "Fass" Reihe 6, Spalte 2 lege
    Dann ist "Fass" Reihe 6, Spalte 2 mit "Sassicaia" belegt
    Und hat das Regal "Fass" 1 belegte und 23 freie Fächer

  Szenario: Platz außerhalb des Fasses
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Und ich habe ein kleines Weinfass "Fass"
    Wenn ich eine Flasche "Sassicaia" in "Fass" Reihe 1, Spalte 4 lege
    Dann wird die Aktion abgelehnt mit "gibt es im Weinfass"

  Szenario: Volles Regal kann kein Weinfass werden
    Angenommen mein Keller enthält 1 Flaschen "Zweigelt"
    Und ich habe ein Regal "Keller links" mit Höhe 5 und Breite 6
    Und von "Zweigelt" liegen 1 Flaschen in "Keller links"
    Wenn ich den Typ von "Keller links" auf "Weinfass" ändere
    Dann wird die Aktion abgelehnt mit "leer"
    Und hat das Regal "Keller links" den Typ "Geschlossen"

  Szenario: Leeres Regal wird zum Weinfass
    Angenommen ich habe ein Regal "Keller links" mit Höhe 5 und Breite 6
    Wenn ich den Typ von "Keller links" auf "Weinfass" ändere
    Dann hat das Regal "Keller links" den Typ "Weinfass"
    Und existiert das Regal "Keller links" mit einer Kapazität von 24 Fächern

  Szenario: Weinfass im Kellerraum
    Angenommen ich habe ein kleines Weinfass "Fass"
    Wenn ich das Regal "Fass" an Position 0 / 0 mit Drehung 0 setze
    Dann belegt das Regal "Fass" 65 x 90 cm

  Szenario: Platzvorschlag im Weinfass nur auf gültigen Plätzen
    Angenommen mein Keller enthält 24 Flaschen "Zweigelt"
    Und ich habe ein kleines Weinfass "Fass"
    Dann werden für "Zweigelt" 24 Plätze vorgeschlagen, alle im Fass
