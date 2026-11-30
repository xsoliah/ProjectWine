# language: de
Funktionalität: Soziales Profil und Nutzersuche
  Als Weinfreund möchte ich unter einem Anzeigenamen auffindbar sein und selbst bestimmen, was Freunde sehen,
  damit meine E-Mail-Adresse und meine Daten privat bleiben.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  # ----- Anzeigename -----

  Szenario: Erster Aufruf ohne Anzeigenamen
    Wenn ich mein Profil abrufe
    Dann habe ich den Anzeigenamen "anna"
    Und die Datenschutz-Einstellungen "Aktivitäten teilen" und "Keller für Freunde sichtbar" sind eingeschaltet

  Szenario: Automatischer Name bei Kollision
    Angenommen "ben" hat den Anzeigenamen "Weinfreund"
    Wenn für einen neuen Nutzer ein Profil aus der Adresse "weinfreund@example.com" angelegt wird
    Dann heißt der neue Nutzer "weinfreund 2"
    Und die Adresse "weinfreund@example.com" wird niemandem angezeigt

  Szenario: Anzeigename ändern
    Wenn ich meinen Anzeigenamen auf "Weinfreund Max" ändere
    Dann habe ich den Anzeigenamen "Weinfreund Max"

  Szenario: Anzeigename bereits vergeben
    Angenommen "ben" hat den Anzeigenamen "weinfreund max"
    Wenn ich meinen Anzeigenamen auf "Weinfreund Max" ändere
    Dann wird die Aktion als Konflikt abgelehnt
    Und wird die Aktion abgelehnt mit "vergeben"
    Und habe ich den Anzeigenamen "anna"

  Szenariogrundriss: Ungültiger Anzeigename
    Wenn ich meinen Anzeigenamen auf "<Name>" ändere
    Dann wird die Aktion abgelehnt mit "Anzeigename"
    Und habe ich den Anzeigenamen "anna"

    Beispiele:
      | Name                              |
      | ab                                |
      | abcdefghijklmnopqrstuvwxyz0123456 |
      | Wein<script>                      |
      | Max@Mustermann                    |

  Szenario: Eigener Name darf mit anderer Schreibweise erhalten bleiben
    Wenn ich meinen Anzeigenamen auf "ANNA" ändere
    Dann habe ich den Anzeigenamen "ANNA"

  # ----- Nutzersuche -----

  Szenario: Treffer mit Beziehungsstatus
    Angenommen "ben" hat den Anzeigenamen "Anna Weiß"
    Und "carla" hat den Anzeigenamen "Annika"
    Und "anna" und "ben" sind befreundet
    Wenn ich nach Nutzern mit "ann" suche
    Dann enthält das Suchergebnis "Anna Weiß" mit Status "befreundet"
    Und enthält das Suchergebnis "Annika" mit Status "keine Beziehung"
    Und enthält das Suchergebnis nicht "anna"

  Szenario: Beziehungsstatus Anfrage gesendet und erhalten
    Angenommen "ben" hat den Anzeigenamen "Benno"
    Und "carla" hat den Anzeigenamen "Carlonna"
    Und "anna" hat "ben" eine Freundschaftsanfrage gesendet
    Und "carla" hat "anna" eine Freundschaftsanfrage gesendet
    Wenn ich nach Nutzern mit "nn" suche
    Dann enthält das Suchergebnis "Benno" mit Status "Anfrage gesendet"
    Und enthält das Suchergebnis "Carlonna" mit Status "Anfrage erhalten"

  Szenario: Suchbegriff zu kurz
    Angenommen "ben" hat den Anzeigenamen "Anna Weiß"
    Wenn ich nach Nutzern mit "a" suche
    Dann liefert die Suche keine Treffer
    Und die Suche verlangt mindestens 2 Zeichen

  Szenario: Keine E-Mail-Suche
    Angenommen "ben" hat den Anzeigenamen "Benno" und die E-Mail-Adresse "ben.geheim@example.com"
    Wenn ich nach Nutzern mit "geheim@example.com" suche
    Dann liefert die Suche keine Treffer
    Und die Suche nach "ben.geheim" liefert ebenfalls keine Treffer

  Szenario: Höchstens 20 Treffer
    Angenommen es gibt 25 Nutzer mit dem Anzeigenamen "Weinfreund Nr"
    Wenn ich nach Nutzern mit "weinfreund" suche
    Dann liefert die Suche genau 20 Treffer

  # ----- Datenschutz-Einstellungen -----

  Szenario: Keller verbergen
    Angenommen "ben" hat den Anzeigenamen "Benno"
    Und "anna" und "ben" sind befreundet
    Und "ben" hat "Keller für Freunde sichtbar" ausgeschaltet
    Wenn ich das Profil von "ben" öffne
    Dann sehe ich den Anzeigenamen "Benno" und den Hinweis, dass der Keller nicht freigegeben ist
    Und sehe ich keine Flaschen- oder Weinzahl

  Szenario: Einstellungen ändern und behalten
    Wenn ich "Aktivitäten teilen" ausschalte
    Und ich mein Profil abrufe
    Dann ist "Aktivitäten teilen" ausgeschaltet
    Und ist "Keller für Freunde sichtbar" eingeschaltet
