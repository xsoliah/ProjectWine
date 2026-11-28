# language: de
Funktionalität: Flaschenform eines Weins
  Als Weinsammler möchte ich die Flaschenform meines Weins wählen können, damit Schaumwein, Burgunder und andere
  Flaschen in 3D passend aussehen.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Form wählen und behalten
    Angenommen mein Keller enthält 1 Flasche "Spätburgunder"
    Wenn ich die Flaschenform von "Spätburgunder" auf "Burgundy" setze
    Dann hat "Spätburgunder" die Flaschenform "Burgundy"

  Szenario: Zurück auf automatisch
    Angenommen mein Keller enthält 1 Flasche "Crémant"
    Und ich setze die Flaschenform von "Crémant" auf "Burgundy"
    Wenn ich die Flaschenform von "Crémant" auf automatisch setze
    Dann hat "Crémant" keine gewählte Flaschenform

  Szenario: Wein ohne Angabe hat keine gewählte Form
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Dann hat "Sassicaia" keine gewählte Flaschenform

  Szenario: Ungültige Form
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Wenn ich die Flaschenform von "Sassicaia" auf einen ungültigen Wert setze
    Dann wird die Aktion abgelehnt

  Szenario: Port und Bocksbeutel wählen
    Angenommen mein Keller enthält 1 Flasche "Vin Santo"
    Wenn ich die Flaschenform von "Vin Santo" auf "Port" setze
    Dann hat "Vin Santo" die Flaschenform "Port"
    Wenn ich die Flaschenform von "Vin Santo" auf "Bocksbeutel" setze
    Dann hat "Vin Santo" die Flaschenform "Bocksbeutel"

  Szenario: Flaschentyp in der 3D-Ansicht ersetzen
    Angenommen mein Keller enthält 1 Flasche "Crémant"
    Wenn ich den Flaschentyp von "Crémant" in der Ansicht auf "Burgundy" stelle
    Dann hat "Crémant" die Flaschenform "Burgundy"

  Szenario: Flaschentyp in der 3D-Ansicht zurück auf automatisch
    Angenommen mein Keller enthält 1 Flasche "Crémant"
    Und ich setze die Flaschenform von "Crémant" auf "Burgundy"
    Wenn ich den Flaschentyp von "Crémant" in der Ansicht auf automatisch stelle
    Dann hat "Crémant" keine gewählte Flaschenform

  Szenario: Ungültiger Flaschentyp in der 3D-Ansicht
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Wenn ich den Flaschentyp von "Sassicaia" in der Ansicht auf einen ungültigen Wert stelle
    Dann wird die Aktion abgelehnt
