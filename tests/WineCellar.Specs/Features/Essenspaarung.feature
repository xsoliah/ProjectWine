# language: de
Funktionalität: Essen und Wein zusammenbringen
  Als Weinsammler möchte ich zu einem Wein passende Gerichte vorgeschlagen bekommen
  und zu einem Essen einen passenden Wein aus meinem Keller.

  Grundlage:
    Angenommen ich bin als "anna" angemeldet

  Szenario: Passende Gerichte zu einem Wein
    Angenommen mein Keller enthält folgende Weine:
      | Wein            | Flaschen | Typ      | Land    | Region  | Rebsorten    |
      | Chianti Classico | 3        | Rotwein  | Italien | Toskana | "Sangiovese" |
    Wenn ich passende Gerichte für den Wein "Chianti Classico" vorschlagen lasse
    Dann erhalte ich 2 Gerichte, jeweils mit Begründung

  Szenario: Gerichte nur für eigene Weine
    Angenommen ich bin als "ben" angemeldet
    Und mein Keller enthält folgende Weine:
      | Wein   | Flaschen |
      | Merlot | 2        |
    Und ich bin als "anna" angemeldet
    Wenn ich passende Gerichte für den Wein "Merlot" vorschlagen lasse
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
    Und es wurde keine Anfrage an den KI-Dienst gesendet

  Szenario: Gerichte ohne API-Schlüssel
    Angenommen der KI-Dienst ist nicht eingerichtet
    Und mein Keller enthält folgende Weine:
      | Wein   | Flaschen |
      | Merlot | 2        |
    Wenn ich passende Gerichte für den Wein "Merlot" vorschlagen lasse
    Dann wird die Aktion abgelehnt mit "nicht eingerichtet"
    Und der Status meldet, dass die Funktion nicht verfügbar ist

  Szenario: Der KI-Dienst fällt aus
    Angenommen mein Keller enthält folgende Weine:
      | Wein   | Flaschen |
      | Merlot | 2        |
    Und der KI-Dienst ist nicht erreichbar
    Wenn ich passende Gerichte für den Wein "Merlot" vorschlagen lasse
    Dann wird die Aktion abgelehnt mit "nicht erreichbar"

  Szenario: Passender Wein aus dem Keller
    Angenommen mein Keller enthält folgende Weine:
      | Wein         | Flaschen | Typ      |
      | Barolo 2016  | 1        | Rotwein  |
      | Riesling     | 3        | Weißwein |
    Wenn ich für das Essen "Rinderbraten mit Rotweinsauce" einen Wein vorschlagen lasse
    Dann wird der Wein "Barolo 2016" vorgeschlagen
    Und es wird kein anderer Wein vorgeschlagen

  Szenario: Keine passenden Weine
    Angenommen mein Keller enthält folgende Weine:
      | Wein     | Flaschen | Typ      |
      | Riesling | 3        | Weißwein |
    Wenn ich für das Essen "Rinderbraten mit Rotweinsauce" einen Wein vorschlagen lasse
    Dann wird kein Wein vorgeschlagen
    Und ich sehe den Hinweis "kein gut passender Wein"

  Szenario: Leerer Keller
    Wenn ich für das Essen "Lammkeule" einen Wein vorschlagen lasse
    Dann wird kein Wein vorgeschlagen
    Und ich sehe den Hinweis "Keller ist leer"
    Und es wurde keine Anfrage an den KI-Dienst gesendet

  Szenario: Leere Eingabe
    Angenommen mein Keller enthält folgende Weine:
      | Wein   | Flaschen |
      | Merlot | 2        |
    Wenn ich für das Essen "   " einen Wein vorschlagen lasse
    Dann wird die Aktion abgelehnt mit "Essen eingeben"
    Und es wurde keine Anfrage an den KI-Dienst gesendet

  Szenario: Nur Weine mit Flaschen und nur eigene Weine werden gesendet
    Angenommen mein Keller enthält folgende Weine:
      | Wein         | Flaschen | Typ     |
      | Barolo 2016  | 1        | Rotwein |
      | Ausgetrunken | 0        | Rotwein |
    Und ich bin als "ben" angemeldet
    Und mein Keller enthält folgende Weine:
      | Wein         | Flaschen | Typ     |
      | Fremdwein    | 4        | Rotwein |
    Und ich bin als "anna" angemeldet
    Wenn ich für das Essen "Rotwein-Gulasch" einen Wein vorschlagen lasse
    Dann wurden nur die Weine "Barolo 2016" an den KI-Dienst gesendet

  Szenario: Essen ohne API-Schlüssel
    Angenommen der KI-Dienst ist nicht eingerichtet
    Wenn ich für das Essen "Lammkeule" einen Wein vorschlagen lasse
    Dann wird die Aktion abgelehnt mit "nicht eingerichtet"
