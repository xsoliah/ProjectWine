# language: de
Funktionalität: Bestes Etikett im Katalog
  Als Weinsammler möchte ich, dass am Katalogwein nur das schönste Etikett gespeichert wird,
  damit alle Besitzer ein scharfes, gut zugeschnittenes Bild sehen.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet
    Und die Etikettenbewertung ist aktiv
    Und mein Keller enthält 1 Flasche "Sassicaia"
    Und "Sassicaia" hat ein Katalogetikett mit der Note 60

  Szenario: Besseres Etikett ersetzt das vorhandene
    Angenommen das nächste Etikett wird mit 80 bewertet
    Wenn ich ein neues Etikett für "Sassicaia" einreiche
    Dann zeigt der Katalogwein "Sassicaia" das neue Etikett mit der Note 80
    Und meldet die Einreichung "wird jetzt verwendet"
    Und das alte Katalogetikett ist gelöscht

  Szenario: Schlechteres Etikett wird verworfen
    Angenommen das nächste Etikett wird mit 40 bewertet
    Wenn ich ein neues Etikett für "Sassicaia" einreiche
    Dann zeigt der Katalogwein "Sassicaia" weiterhin das alte Etikett
    Und meldet die Einreichung "besseres Etikett"

  Szenario: Gleich gutes Etikett wird verworfen
    Angenommen das nächste Etikett wird mit 60 bewertet
    Wenn ich ein neues Etikett für "Sassicaia" einreiche
    Dann zeigt der Katalogwein "Sassicaia" weiterhin das alte Etikett

  Szenario: Bewertung fällt aus
    Angenommen die Etikettenbewertung ist nicht erreichbar
    Wenn ich ein neues Etikett für "Sassicaia" einreiche
    Dann zeigt der Katalogwein "Sassicaia" weiterhin das alte Etikett
    Und meldet die Einreichung "nicht bewertet"

  Szenario: Etikett eines anderen Benutzers gilt auch für mich
    Angenommen das nächste Etikett wird mit 90 bewertet
    Und ich bin als "ben" angemeldet
    Und ich übernehme den Katalogwein "Sassicaia" in meinen Keller
    Wenn ich ein neues Etikett für "Sassicaia" einreiche
    Und ich bin als "anna" angemeldet
    Dann zeigt der Katalogwein "Sassicaia" das neue Etikett mit der Note 90

  Szenario: Rückseite nur bei besserer Note
    Angenommen "Sassicaia" hat eine Katalog-Rückseite mit der Note 70
    Und das nächste Etikett wird mit 50 bewertet
    Wenn ich eine neue Rückseite für "Sassicaia" einreiche
    Dann zeigt der Katalogwein "Sassicaia" weiterhin die alte Rückseite
