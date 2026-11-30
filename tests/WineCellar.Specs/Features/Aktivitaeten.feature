# language: de
Funktionalität: Aktivitäten der Freunde (Feed)
  Als Weinfreund möchte ich sehen, was meine Freunde einlagern, trinken, verschenken, verkaufen und verkosten,
  damit ich Anregungen aus ihren Kellern bekomme - ohne dass private Angaben preisgegeben werden.

  Grundlage:
    Angenommen "anna" hat den Anzeigenamen "Anna Weiß"
    Und "ben" hat den Anzeigenamen "Ben"
    Und "nutzer" und "anna" sind befreundet
    Und ich bin als "anna" angemeldet

  # ----- Entstehen -----

  Szenario: Wein per Erfassung eingelagert
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Barolo    | Etikett  |
    Und der Agent erkennt die Ecken des Etiketts
    Und ich habe ein Foto des Etiketts aufgenommen und 3 Flaschen angegeben
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf als neuen Wein speichere
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art        | Wein   | Flaschen |
      | eingelagert | Barolo | 3        |
    Und die Aktivität "Barolo" hat ein Etikettenbild

  Szenario: Wein von Hand angelegt
    Wenn ich den Wein "Barolo 2016" mit dem Barcode "4006381333931" und 3 Flaschen anlege
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art         | Wein         | Flaschen |
      | eingelagert | Barolo 2016  | 3        |

  Szenario: Flaschen nachgelegt
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Wenn ich 2 Flaschen zum Wein "Sassicaia" hinzufüge
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art         | Wein      | Flaschen |
      | eingelagert | Sassicaia | 1        |
      | eingelagert | Sassicaia | 2        |

  Szenario: Flaschen per Erfassung zu vorhandenem Wein
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Und der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts aufgenommen und 2 Flaschen angegeben
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf öffne
    Und ich die Flaschen zum vorhandenen Wein hinzufüge
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art         | Wein      | Flaschen |
      | eingelagert | Sassicaia | 1        |
      | eingelagert | Sassicaia | 2        |

  Szenario: Wein getrunken mit Bewertung
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Wenn ich 1 Flasche "Sassicaia" trinke und mit 4,5 Sternen bewerte und anmerke "Wunderbar"
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein      | Flaschen | Bewertung |
      | getrunken | Sassicaia | 1        | 4,5       |

  Szenario: Wein getrunken ohne Bewertung
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Wenn ich 1 Flasche "Sassicaia" trinke
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein      | Flaschen |
      | getrunken | Sassicaia | 1        |

  Szenario: Verschenkt und verkauft ohne Gegenpartei und Preis
    Angenommen mein Keller enthält 3 Flaschen "Sassicaia"
    Wenn ich 1 Flasche "Sassicaia" an "Tante Erna" verschenke
    Und ich 1 Flasche "Sassicaia" für 120 € an "Herrn Müller" verkaufe
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art        | Wein      | Flaschen |
      | verschenkt | Sassicaia | 1        |
      | verkauft   | Sassicaia | 1        |
    Und keine Aktivität von "anna" enthält "Erna", "Müller" oder "120"

  Szenario: Verbrauch aus dem Regal
    Angenommen mein Keller enthält 1 Flasche "Sassicaia"
    Und ich habe ein Regal "Links" mit Höhe 2 und Breite 2
    Und in "Links" Reihe 1, Spalte 1 liegt eine Flasche "Sassicaia"
    Wenn ich die Flasche aus "Links" Reihe 1, Spalte 1 trinke
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein      | Flaschen |
      | getrunken | Sassicaia | 1        |

  Szenario: Wein verkostet
    Wenn ich eine Verkostung speichere:
      | Feld      | Wert             |
      | Weingut   | Tenuta San Guido |
      | Name      | Sassicaia        |
      | Jahrgang  | 2021             |
      | Alkohol   | 13,5             |
      | Notiz     | Geheimer Tipp    |
      | Bewertung | Hammer           |
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein      | Flaschen | Bewertung |
      | verkostet | Sassicaia | 1        | Hammer    |
    Und die Aktivität "Sassicaia" zeigt Weingut "Tenuta San Guido" und Jahrgang 2021
    Und keine Aktivität von "anna" enthält "Geheimer Tipp" oder "13.5"
    Und mein Keller und mein Archiv sind unverändert leer

  Szenario: Verkostung ohne Bewertung
    Wenn ich eine Verkostung speichere:
      | Feld    | Wert     |
      | Name    | Hauswein |
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein     | Flaschen |
      | verkostet | Hauswein | 1        |

  Szenario: Verkostung nur mit Weingut
    Wenn ich eine Verkostung speichere:
      | Feld    | Wert       |
      | Weingut | Weingut X  |
    Dann enthalten die Aktivitäten von "anna" einen Eintrag:
      | Art       | Wein      | Flaschen |
      | verkostet | Weingut X | 1        |

  Szenario: Verkostung aus Foto-Entwurf
    Angenommen der Agent erkennt:
      | Feld | Wert      | Herkunft |
      | Name | Sassicaia | Etikett  |
    Und ich habe ein Foto des Etiketts für eine Verkostung aufgenommen
    Und der Agent hat die Recherche abgeschlossen
    Wenn ich den Entwurf als Verkostung mit der Bewertung "4,5" speichere
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art       | Wein      | Flaschen | Bewertung |
      | verkostet | Sassicaia | 1        | 4,5       |

  Szenario: Bewertung nachträglich geändert
    Angenommen ich habe eine Verkostung:
      | Feld      | Wert      |
      | Name      | Sassicaia |
      | Bewertung | 4         |
    Wenn ich die Bewertung des Eintrags "Sassicaia" auf "Top" ändere
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art       | Wein      | Flaschen | Bewertung |
      | verkostet | Sassicaia | 1        | Top       |

  Szenario: Verkostung gelöscht
    Angenommen ich habe eine Verkostung:
      | Feld      | Wert      |
      | Name      | Sassicaia |
    Wenn ich den Eintrag "Sassicaia" lösche
    Dann gibt es keine Aktivitäten von "anna"

  Szenario: Reine Korrekturen erzeugen nichts
    Angenommen mein Keller enthält 3 Flaschen "Sassicaia"
    Und ich habe ein Regal "Links" mit Höhe 2 und Breite 2
    Und in "Links" Reihe 1, Spalte 1 liegt eine Flasche "Sassicaia"
    Wenn ich 1 Flasche "Sassicaia" trinke
    Und ich die Flaschenanzahl von "Sassicaia" auf 5 ändere
    Und ich die Flasche aus "Links" Reihe 1, Spalte 1 nach "Links" Reihe 2, Spalte 2 verschiebe
    Und ich den Archiveintrag für "Sassicaia" nachträglich mit 5 Sternen bewerte
    Dann gibt es genau 2 Aktivitäten von "anna"

  Szenario: Archiveintrag rückgängig
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Wenn ich 1 Flasche "Sassicaia" trinke
    Und ich den Archiveintrag für "Sassicaia" rückgängig mache
    Dann gibt es keine Aktivität "getrunken" von "anna"
    Und gibt es genau 1 Aktivität von "anna"

  Szenario: Momentaufnahme bleibt, wenn der Wein gelöscht wird
    Angenommen mein Keller enthält 2 Flaschen "Sassicaia"
    Wenn ich den Wein "Sassicaia" lösche
    Dann gibt es genau diese Aktivitäten von "anna":
      | Art         | Wein      | Flaschen |
      | eingelagert | Sassicaia | 2        |

  # ----- Feed -----

  Szenario: Feed mit mehreren Freunden
    Angenommen "nutzer" und "ben" sind befreundet
    Und "anna" hat gestern Wein "Chianti" getrunken
    Und "ben" hat heute Wein "Rioja" eingelagert
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed in dieser Reihenfolge:
      | Freund    | Art         | Wein    |
      | Ben       | eingelagert | Rioja   |
      | Anna Weiß | getrunken   | Chianti |

  Szenario: Kein Feed ohne Freunde
    Angenommen ich bin als "ben" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten
    Und ich habe keine Freunde

  Szenario: Nachladen
    Angenommen "anna" hat 45 Aktivitäten
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne und dreimal "Mehr laden" wähle
    Dann erhalte ich Seiten mit 20, 20 und 5 Einträgen
    Und keine Aktivität wiederholt sich

  Szenario: Nur Freunde
    Angenommen "ben" hat "nutzer" eine Freundschaftsanfrage gesendet
    Und "carla" hat den Anzeigenamen "Carla"
    Und "carla" hat Wein "Barolo" eingelagert
    Und "ben" hat Wein "Rioja" eingelagert
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten von "Carla" und "Ben"

  Szenario: Eigene Aktivitäten nicht im eigenen Feed
    Angenommen ich habe Wein "Barolo" eingelagert
    Wenn ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten von "Anna Weiß"

  Szenario: Aktivitäten teilen ausgeschaltet
    Angenommen "anna" hat Wein "Barolo" eingelagert
    Und "anna" hat "Aktivitäten teilen" ausgeschaltet
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten von "Anna Weiß"

  Szenario: Aktivitäten teilen wieder eingeschaltet
    Angenommen "anna" hat Wein "Barolo" eingelagert
    Und "anna" hat "Aktivitäten teilen" ausgeschaltet
    Und "anna" hat "Aktivitäten teilen" eingeschaltet
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed in dieser Reihenfolge:
      | Freund    | Art         | Wein   |
      | Anna Weiß | eingelagert | Barolo |

  Szenario: Frühere Aktivitäten werden sichtbar
    Angenommen "ben" hat Wein "Rioja" eingelagert
    Und ich bin als "nutzer" angemeldet
    Wenn ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten von "Ben"
    Wenn "nutzer" und "ben" Freunde werden
    Und ich den Feed öffne
    Dann zeigt der Feed in dieser Reihenfolge:
      | Freund | Art         | Wein  |
      | Ben    | eingelagert | Rioja |

  Szenario: Freundschaft beendet
    Angenommen "anna" hat Wein "Barolo" eingelagert
    Und ich bin als "nutzer" angemeldet
    Wenn ich die Freundschaft mit "anna" beende
    Und ich den Feed öffne
    Dann zeigt der Feed keine Aktivitäten

  # ----- Datenschutz -----

  Szenario: Zugriff auf Aktivitätsbild durch Fremden
    Angenommen "anna" hat Wein "Barolo" eingelagert
    Und ich bin als "ben" angemeldet
    Wenn ich das Bild einer Aktivität von "anna" abrufe
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
