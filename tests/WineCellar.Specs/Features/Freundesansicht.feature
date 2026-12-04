# language: de
Funktionalität: Profil und Keller eines Freundes
  Als Weinfreund möchte ich den Keller meiner Freunde ansehen, ohne etwas ändern zu können,
  und Fremde sollen nichts von meinem Keller sehen.

  Grundlage:
    Angenommen "anna" hat den Anzeigenamen "Anna Weiß"
    Und "nutzer" und "anna" sind befreundet
    Und ich bin als "anna" angemeldet

  # ----- Profil -----

  Szenario: Profil eines Nicht-Freundes
    Angenommen "carla" hat den Anzeigenamen "Carla"
    Und "carla" hat Wein "Barolo" eingelagert
    Und ich bin als "nutzer" angemeldet
    Wenn ich das Profil von "carla" öffne
    Dann sehe ich nur den Anzeigenamen "Carla" und die Beziehung "keine Beziehung"
    Und das Abrufen von Keller, Weinen und Aktivitäten von "carla" wird mit "nicht gefunden" abgelehnt

  Szenario: Profil eines Freundes
    Angenommen mein Keller enthält 3 Flaschen "Sassicaia"
    Und mein Keller enthält 2 Flaschen "Barolo"
    Und ich bin als "nutzer" angemeldet
    Wenn ich das Profil von "anna" öffne
    Dann sehe ich den Anzeigenamen "Anna Weiß", ein Mitglied-seit-Datum, 5 Flaschen und 2 Weine

  Szenario: Eigenes Profil
    Wenn ich das Profil von "anna" öffne
    Dann sehe ich mein eigenes Profil als Ansicht, die Freunde sehen würden

  # ----- Keller und Regale -----

  Szenario: Freund mit Kellerraum
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Und ich habe ein Regal "Links" mit Höhe 2 und Breite 3
    Und ich habe ein Regal "Rechts" mit Höhe 2 und Breite 3
    Und in "Links" Reihe 1, Spalte 1 liegt eine Flasche "Sassicaia"
    Und ich setze das Regal "Links" an Position 20 / 20 mit Drehung 0
    Und ich setze das Regal "Rechts" an Position 200 / 20 mit Drehung 0
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Keller von "anna" abrufe
    Dann sehe ich den Kellerraum mit den Regalen "Links, Rechts"
    Und ich kann das Regal "Links" von "anna" öffnen und sehe in Reihe 1, Spalte 1 den Wein "Sassicaia"

  Szenario: Freund ohne Kellerraum, aber mit Regalen
    Angenommen ich habe ein Regal "Weinregal" mit Höhe 3 und Breite 4
    Und mein Keller enthält 1 Flasche "Sassicaia"
    Und in "Weinregal" Reihe 1, Spalte 2 liegt eine Flasche "Sassicaia"
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Keller von "anna" abrufe
    Dann sehe ich keinen Kellerraum, aber das Regal "Weinregal" mit 12 Fächern und 1 belegtem Fach

  Szenario: Freund ohne Regale
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Keller von "anna" abrufe
    Dann sehe ich weder Kellerraum noch Regale
    Und die Weine von "anna" lauten "Sassicaia"

  # ----- Weine -----

  Szenario: Wein-Detail ohne private Angaben
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Und der Wein "Sassicaia" ist mit Einkaufspreis und Notizen versehen
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Wein "Sassicaia" von "anna" öffne
    Dann sehe ich Stammdaten und 2 Flaschen
    Und das Wein-Detail enthält weder Preis noch Notizen

  Szenario: Leerer Bestand ausgeblendet
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Und mein Keller enthält 1 Flasche "Barolo"
    Wenn ich 1 Flasche "Sassicaia" trinke
    Und ich bin als "nutzer" angemeldet
    Dann die Weine von "anna" lauten "Barolo"
    Und das Öffnen des Weins "Sassicaia" von "anna" wird mit "nicht gefunden" abgelehnt

  Szenario: Keller verborgen
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Und "anna" hat "Keller für Freunde sichtbar" ausgeschaltet
    Und ich bin als "nutzer" angemeldet
    Dann wird das Abrufen von Keller, Weinen und Regalen von "anna" mit "nicht gefunden" abgelehnt

  # ----- Zugriffsschutz -----

  Szenario: Direkter Aufruf ohne Freundschaft
    Angenommen "anna" hat Etiketten- und Rückseitenbild für "Sassicaia"
    Und ich bin als "ben" angemeldet
    Dann wird jeder Zugriff von "ben" auf Annas Keller, Regal, Weine, Wein "Sassicaia" und Bilder mit "nicht gefunden" abgelehnt

  Szenario: Offene Anfrage genügt nicht
    Angenommen "ben" hat den Anzeigenamen "Benno"
    Und "ben" hat "anna" eine Freundschaftsanfrage gesendet
    Und mein Keller enthält 1 Flasche "Sassicaia"
    Und ich bin als "ben" angemeldet
    Dann wird jeder Zugriff von "ben" auf Annas Keller, Regal, Weine, Wein "Sassicaia" und Bilder mit "nicht gefunden" abgelehnt

  Szenario: Freundschaft beendet
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Keller von "anna" abrufe
    Und ich die Freundschaft mit "anna" beende
    Dann wird jeder Zugriff von "nutzer" auf Annas Keller, Regal, Weine, Wein "Sassicaia" und Bilder mit "nicht gefunden" abgelehnt

  Szenario: Bilder von Freunden nur über dessen Weine
    Angenommen "anna" hat Etiketten- und Rückseitenbild für "Sassicaia"
    Und ich bin als "nutzer" angemeldet
    Dann kann "nutzer" das Etikett von Annas Wein "Sassicaia" abrufen
    Und der bestehende Bildabruf von "nutzer" liefert Annas Originalfoto nicht

  Szenario: Falsche Besitzer-ID in der Adresse
    Angenommen "ben" hat den Anzeigenamen "Benno"
    Und "nutzer" und "ben" sind befreundet
    Und mein Keller enthält 1 Flasche "Sassicaia"
    Und ich bin als "nutzer" angemeldet
    Dann liefert der Weg über "ben" für Annas Wein "Sassicaia" "nicht gefunden"

  Szenario: Es gibt nur lesende Zugriffe
    Dann bieten die Freundes-Dienste keine schreibenden Methoden an
