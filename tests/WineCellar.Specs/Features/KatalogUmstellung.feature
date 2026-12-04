# language: de
Funktionalität: Umstellung auf den gemeinsamen Weinkatalog
  Als Betreiber möchte ich, dass die bisher privaten Weine, Länder, Regionen und Rebsorten aller Benutzer
  beim Umstieg verlustfrei zusammengeführt werden.

  Szenario: Zwei Benutzer, ein Wein
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 2 Flaschen
    Und vor der Umstellung liegt Annas "Sassicaia" im Regal "Keller"
    Und vor der Umstellung hat "ben" den Wein "Sassicaia" aus 2021 mit 3 Flaschen
    Wenn die Umstellung läuft
    Dann gibt es im Katalog 1 Wein
    Und hat "anna" 2 Flaschen "Sassicaia"
    Und hat "ben" 3 Flaschen "Sassicaia"
    Und liegt Annas "Sassicaia" weiterhin im Regal "Keller"

  Szenario: Abweichende Stammdaten
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 1 Flasche und dem Trinkfenster 2025 bis 2035, geändert vor 10 Tagen
    Und vor der Umstellung hat "ben" den Wein "Sassicaia" aus 2021 mit 1 Flasche und dem Trinkfenster 2028 bis 2040, geändert vor 2 Tagen
    Wenn die Umstellung läuft
    Dann hat mein Wein "Sassicaia" das Trinkfenster 2028 bis 2040

  Szenario: Gleicher Wein zweimal beim selben Benutzer
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 2 Flaschen
    Und vor der Umstellung hat "anna" den Wein "SASSICAIA" aus 2021 mit 1 Flasche
    Wenn die Umstellung läuft
    Dann hat "anna" 3 Flaschen "Sassicaia"

  Szenario: Zwei Benutzer mit „Italien“
    Angenommen vor der Umstellung hat "anna" das Land "Italien" mit der Region "Toskana"
    Und vor der Umstellung hat "ben" das Land "Italien" mit der Region "Toskana"
    Wenn die Umstellung läuft
    Dann gibt es genau ein Land "Italien" mit genau einer Region "Toskana"

  Szenario: Zwei Benutzer mit „Merlot“
    Angenommen vor der Umstellung hat "anna" die Rebsorte "Merlot" in einer Verkostung "Annas Abend"
    Und vor der Umstellung hat "ben" die Rebsorte "Merlot" in einer Verkostung "Bens Abend"
    Wenn die Umstellung läuft
    Dann gibt es genau eine Rebsorte "Merlot", auf die beide Verkostungen verweisen

  Szenario: Verkostungen verknüpfen
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 1 Flasche
    Und vor der Umstellung hat "ben" eine Verkostung "Sassicaia" aus 2021
    Und vor der Umstellung hat "ben" eine Verkostung "Unbekannter Landwein" aus 2019
    Wenn die Umstellung läuft
    Dann verweist die Verkostung "Sassicaia" auf den Katalogwein "Sassicaia" aus 2021
    Und ist die Verkostung "Unbekannter Landwein" mit keinem Katalogwein verknüpft

  Szenario: Bestes Etikett bleibt
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 1 Flasche
    Und Annas "Sassicaia" hat ein Etikett mit der Note 40
    Und vor der Umstellung hat "ben" den Wein "Sassicaia" aus 2021 mit 1 Flasche
    Und Bens "Sassicaia" hat ein Etikett mit der Note 80
    Wenn die Umstellung läuft
    Dann zeigt der Katalogwein "Sassicaia" Bens Etikett
    Und Annas Etikett ist gelöscht

  Szenario: Zweiter Lauf ändert nichts
    Angenommen vor der Umstellung hat "anna" den Wein "Sassicaia" aus 2021 mit 2 Flaschen
    Und vor der Umstellung hat "ben" den Wein "Sassicaia" aus 2021 mit 3 Flaschen
    Wenn die Umstellung läuft
    Und die Umstellung läuft
    Dann gibt es im Katalog 1 Wein
    Und hat "ben" 3 Flaschen "Sassicaia"
