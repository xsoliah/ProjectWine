# language: de
Funktionalität: Regalfotos (Schnellerfassung im Keller)
  Als Weinsammler fotografiere ich im Keller – oft ohne Internet – nur die Etiketten je Regalfach.
  Die Aufnahmen werden später hochgeladen, und ich erfasse die Weine daraus in Ruhe.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Hochladen verbraucht kein Kontingent
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Wenn ich ein Regalfoto für "Keller links" Reihe 2, Spalte 3 hochlade
    Dann habe ich 1 Regalfoto
    Und ich habe heute 0 Recherchen verbraucht

  Szenario: Wiederholter Upload erzeugt kein zweites Regalfoto
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Wenn ich ein Regalfoto mit der Kennung "A" für "Keller links" Reihe 1, Spalte 1 hochlade
    Und ich ein Regalfoto mit der Kennung "A" für "Keller links" Reihe 1, Spalte 1 hochlade
    Dann habe ich 1 Regalfoto

  Szenario: Ohne Foto
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Wenn ich ein Regalfoto ohne Foto für "Keller links" Reihe 1, Spalte 1 hochlade
    Dann wird die Aktion abgelehnt mit "Foto"
    Und ich habe 0 Regalfotos

  Szenario: Fach außerhalb des Regals
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Wenn ich ein Regalfoto für "Keller links" Reihe 5, Spalte 1 hochlade
    Dann wird die Aktion abgelehnt mit "außerhalb"

  Szenario: Regalfotos sind privat
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto für "Keller links" Reihe 1, Spalte 1 hochgeladen
    Wenn ich als "ben" angemeldet bin
    Dann habe ich 0 Regalfotos

  Szenario: Recherche für ein Regalfoto
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto mit 2 Flaschen für "Keller links" Reihe 2, Spalten 3 und 4 hochgeladen
    Wenn ich für alle Regalfotos die Recherche starte
    Dann wurde für 1 Regalfoto die Recherche gestartet
    Und entsteht ein Entwurf mit Status "wartet" und 2 Flaschen
    Und ich habe heute 1 Recherchen verbraucht

  Szenario: Tageslimit reicht nicht für alle
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und das Tageslimit ist 3 und ich habe heute 1 Recherchen gestartet
    Und ich habe 5 Regalfotos in "Keller links" hochgeladen
    Wenn ich für alle Regalfotos die Recherche starte
    Dann wurde für 2 Regalfotos die Recherche gestartet
    Und 3 Regalfotos bleiben offen mit dem Hinweis "Tageslimit"

  Szenario: Entwurf übernehmen lagert ins fotografierte Fach ein
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto für "Keller links" Reihe 2, Spalte 3 hochgeladen
    Und ich habe für alle Regalfotos die Recherche gestartet
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf des Regalfotos als neuen Wein "Barolo" übernehme
    Dann ist "Keller links" Reihe 2, Spalte 3 mit "Barolo" belegt
    Und ich habe 0 Regalfotos

  Szenario: Fach inzwischen belegt
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und mein Keller enthält 1 Flasche "Chianti"
    Und ich habe ein Regalfoto für "Keller links" Reihe 2, Spalte 3 hochgeladen
    Und ich habe für alle Regalfotos die Recherche gestartet
    Und der Agent hat die Recherche abgeschlossen
    Und in "Keller links" Reihe 2, Spalte 3 liegt eine Flasche "Chianti"
    Wenn ich den Entwurf des Regalfotos als neuen Wein "Barolo" übernehme
    Dann meldet die Übernahme 1 nicht eingelagerte Flasche
    Und sind von "Barolo" 0 Flaschen eingelagert und 1 nicht eingelagert

  Szenario: Entwurf verwerfen lässt das Regalfoto offen
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto für "Keller links" Reihe 1, Spalte 1 hochgeladen
    Und ich habe für alle Regalfotos die Recherche gestartet
    Wenn ich den Entwurf des Regalfotos verwerfe
    Dann habe ich 1 Regalfoto
    Und das Regalfoto ist offen

  Szenario: Vorhandenen Wein zuordnen
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und mein Keller enthält 2 Flaschen "Chianti"
    Und ich habe ein Regalfoto für "Keller links" Reihe 3, Spalte 1 hochgeladen
    Wenn ich das Regalfoto dem Wein "Chianti" zuordne
    Dann enthält mein Keller 3 Flaschen "Chianti"
    Und ist "Keller links" Reihe 3, Spalte 1 mit "Chianti" belegt
    Und ich habe 0 Regalfotos
    Und ich habe heute 0 Recherchen verbraucht

  Szenario: Regalfoto verwerfen
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto für "Keller links" Reihe 1, Spalte 1 hochgeladen
    Wenn ich das Regalfoto verwerfe
    Dann habe ich 0 Regalfotos

  Szenario: Einlagerungsvorschlag meidet fotografierte Fächer
    Angenommen ich habe ein Regal "Klein" mit Höhe 1 und Breite 2
    Und mein Keller enthält 1 Flasche "Riesling"
    Und ich habe ein Regalfoto für "Klein" Reihe 1, Spalte 1 hochgeladen
    Wenn ich einen Einlagerungsvorschlag für "Riesling" anfordere
    Dann lautet der Vorschlag "Klein – Reihe 1, Spalte 2"

  Szenario: Nach dem Verwerfen wieder vorschlagbar
    Angenommen ich habe ein Regal "Klein" mit Höhe 1 und Breite 1
    Und mein Keller enthält 1 Flasche "Riesling"
    Und ich habe ein Regalfoto für "Klein" Reihe 1, Spalte 1 hochgeladen
    Und ich habe das Regalfoto verworfen
    Wenn ich einen Einlagerungsvorschlag für "Riesling" anfordere
    Dann lautet der Vorschlag "Klein – Reihe 1, Spalte 1"

  Szenario: Regal löschen behält die Fotos
    Angenommen ich habe ein Regal "Keller links" mit Höhe 3 und Breite 4
    Und ich habe ein Regalfoto für "Keller links" Reihe 1, Spalte 1 hochgeladen
    Wenn ich das Regal "Keller links" lösche
    Dann habe ich 1 Regalfoto
