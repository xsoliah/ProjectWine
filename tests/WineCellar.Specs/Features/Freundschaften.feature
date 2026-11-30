# language: de
Funktionalität: Freundschaften
  Als Weinfreund möchte ich anderen Nutzern Freundschaftsanfragen senden und Anfragen beantworten,
  damit ich mit Freunden teilen kann, was in meinem Keller passiert.

  Grundlage:
    Angenommen "anna" hat den Anzeigenamen "Anna Weiß"
    Und ich bin als "nutzer" angemeldet

  # ----- Anfrage senden -----

  Szenario: Anfrage senden
    Wenn ich "anna" eine Freundschaftsanfrage sende
    Dann besteht eine offene Anfrage von mir an "Anna Weiß"
    Und bei mir steht bei "Anna Weiß" "Anfrage gesendet"
    Wenn ich als "anna" angemeldet bin
    Dann steht unter den erhaltenen Anfragen "nutzer"

  Szenario: Doppelte Anfrage
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Wenn ich "anna" eine Freundschaftsanfrage sende
    Dann wird die Aktion als Konflikt abgelehnt
    Und habe ich genau 1 gesendete Anfrage

  Szenario: Gegenseitige Anfrage
    Angenommen "anna" hat "nutzer" eine Freundschaftsanfrage gesendet
    Wenn ich "anna" eine Freundschaftsanfrage sende
    Dann sind "nutzer" und "anna" Freunde
    Und es gibt zwischen "nutzer" und "anna" genau 1 Beziehung

  Szenario: Anfrage an sich selbst
    Wenn ich mich selbst als Freund hinzufüge
    Dann wird die Aktion abgelehnt mit "selbst"
    Und habe ich keine gesendeten Anfragen

  Szenario: Anfrage an Freund
    Angenommen "nutzer" und "anna" sind befreundet
    Wenn ich "anna" eine Freundschaftsanfrage sende
    Dann wird die Aktion als Konflikt abgelehnt

  Szenario: Anfrage an unbekannten Nutzer
    Wenn ich "gibtesnicht" eine Freundschaftsanfrage sende
    Dann wird die Aktion abgelehnt mit "nicht gefunden"

  # ----- Antworten und zurückziehen -----

  Szenario: Anfrage annehmen
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Und ich bin als "anna" angemeldet
    Wenn ich die Anfrage von "nutzer" annehme
    Dann sind "nutzer" und "anna" Freunde
    Und steht in meiner Freundesliste "nutzer"

  Szenario: Anfrage ablehnen
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Und ich bin als "anna" angemeldet
    Wenn ich die Anfrage von "nutzer" ablehne
    Dann besteht zwischen "nutzer" und "anna" keine Beziehung
    Wenn ich als "nutzer" angemeldet bin
    Dann habe ich keine gesendeten Anfragen
    Und zeigt die Suche nach "Anna" bei "Anna Weiß" "keine Beziehung"

  Szenario: Anfrage zurückziehen
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Wenn ich meine Anfrage an "anna" zurückziehe
    Dann besteht zwischen "nutzer" und "anna" keine Beziehung
    Wenn ich als "anna" angemeldet bin
    Dann habe ich keine erhaltenen Anfragen

  Szenario: Nach Ablehnung ist eine neue Anfrage möglich
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Und "anna" lehnt die Anfrage von "nutzer" ab
    Wenn ich "anna" eine Freundschaftsanfrage sende
    Dann habe ich genau 1 gesendete Anfrage

  Szenario: Fremde Anfrage bearbeiten
    Angenommen "ben" hat den Anzeigenamen "Benno"
    Und "ben" hat "anna" eine Freundschaftsanfrage gesendet
    Wenn ich die Anfrage von "ben" an "anna" annehme
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
    Wenn ich die Anfrage von "ben" an "anna" ablehne
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
    Wenn ich die Anfrage von "ben" an "anna" zurückziehe
    Dann wird die Aktion abgelehnt mit "nicht gefunden"
    Und besteht zwischen "ben" und "anna" weiterhin eine offene Anfrage

  Szenario: Der Absender kann die eigene Anfrage nicht annehmen
    Angenommen "nutzer" hat "anna" eine Freundschaftsanfrage gesendet
    Wenn ich die Anfrage von "nutzer" an "anna" annehme
    Dann wird die Aktion abgelehnt mit "nicht gefunden"

  # ----- Freundesliste -----

  Szenario: Freunde alphabetisch
    Angenommen "ben" hat den Anzeigenamen "Zora"
    Und "carla" hat den Anzeigenamen "Berta"
    Und "nutzer" und "ben" sind befreundet
    Und "nutzer" und "carla" sind befreundet
    Und "nutzer" und "anna" sind befreundet
    Wenn ich meine Freundesliste abrufe
    Dann lautet die Reihenfolge "Anna Weiß, Berta, Zora"

  Szenario: Freund entfernen
    Angenommen "nutzer" und "anna" sind befreundet
    Wenn ich die Freundschaft mit "anna" beende
    Dann besteht zwischen "nutzer" und "anna" keine Beziehung
    Und zeigt mir das Profil von "anna" nur den Anzeigenamen "Anna Weiß" und die Beziehung "keine Beziehung"
    Wenn ich als "anna" angemeldet bin
    Dann ist meine Freundesliste leer

  # ----- Konto löschen -----

  Szenario: Konto gelöscht
    Angenommen "nutzer" und "anna" sind befreundet
    Und "ben" hat den Anzeigenamen "Benno"
    Und "ben" hat "anna" eine Freundschaftsanfrage gesendet
    Und "anna" hat Wein "Barolo" eingelagert
    Wenn das Konto von "anna" gelöscht wird
    Dann ist meine Freundesliste leer
    Und zeigt mein Feed keine Aktivitäten
    Und ist von "anna" nichts mehr gespeichert
    Wenn ich als "ben" angemeldet bin
    Dann habe ich keine gesendeten Anfragen
