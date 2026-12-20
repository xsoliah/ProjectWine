# shelf-photo-capture Specification

## Purpose

Benutzer halten im Keller – auch ohne Internetverbindung – nur Etikettfotos zu Regalfächern fest und erfassen die Weine später in Ruhe aus diesen Aufnahmen.

## Requirements

### Requirement: Schnellerfassung starten
Das System SHALL unter „Hinzufügen“ den Einstieg „Regal fotografieren“ anbieten. Die Schnellerfassung MUST pro Aufnahme nur Regal, Fach, ein Vorderetikett-Foto, optional ein Rückenetikett-Foto und eine Flaschenanzahl (Standard 1) verlangen. Nach dem Speichern MUST die Maske für die nächste Aufnahme bereitstehen und das nächste freie Fach im selben Regal vorauswählen.

#### Scenario: Mehrere Fächer hintereinander
- **GIVEN** ich habe das Regal „Keller links“ mit freien Fächern
- **WHEN** ich „Regal fotografieren“ öffne, Reihe 2 Spalte 3 wähle, das Etikett fotografiere und speichere
- **THEN** ist die Aufnahme gespeichert
- **AND** die Maske ist leer und Reihe 2 Spalte 4 ist vorausgewählt

#### Scenario: Ohne Rückenetikett
- **WHEN** ich nur das Vorderetikett fotografiere und speichere
- **THEN** wird die Aufnahme ohne Rückenetikett gespeichert

#### Scenario: Kein Foto
- **WHEN** ich ohne Vorderetikett-Foto speichern will
- **THEN** ist Speichern nicht möglich

### Requirement: Offline erfassen
Die Schnellerfassung SHALL ohne Internetverbindung vollständig funktionieren. Aufnahmen MUST auf dem Gerät gespeichert werden und einen Neustart der App überstehen. Die Regale des Benutzers (Aufbau und Belegung) MUST bei bestehender Verbindung auf dem Gerät zwischengespeichert werden, damit Fächer offline gewählt werden können. Die App MUST anzeigen, wann die Regaldaten zuletzt aktualisiert wurden.

#### Scenario: Aufnahme ohne Netz
- **GIVEN** ich habe die App einmal online geöffnet
- **AND** das Gerät hat keine Verbindung
- **WHEN** ich ein Fach wähle, fotografiere und speichere
- **THEN** wird die Aufnahme gespeichert und als „noch nicht hochgeladen“ angezeigt

#### Scenario: App wird geschlossen
- **GIVEN** zwei Aufnahmen sind noch nicht hochgeladen
- **WHEN** ich die App schließe und wieder öffne
- **THEN** sind beide Aufnahmen weiterhin vorhanden

#### Scenario: Noch keine Regaldaten auf dem Gerät
- **GIVEN** die App hatte noch nie eine Verbindung zu meinen Regalen
- **WHEN** ich offline „Regal fotografieren“ öffne
- **THEN** weist die App darauf hin, dass die Regale einmal online geladen werden müssen

### Requirement: Fachwahl berücksichtigt offene Aufnahmen
Bei der Fachwahl SHALL das System belegte Fächer und Fächer mit einer offenen Aufnahme (lokal oder auf dem Server) kennzeichnen. Ein solches Fach MUST trotzdem wählbar sein; die App MUST dann einen Hinweis zeigen. Mit der Flaschenanzahl n MUST die Aufnahme n Fächer belegen: das gewählte und die folgenden freien Fächer derselben Reihe.

#### Scenario: Fach schon fotografiert
- **GIVEN** für Reihe 2 Spalte 3 gibt es bereits eine offene Aufnahme
- **WHEN** ich dieses Fach wähle
- **THEN** sehe ich den Hinweis „Für dieses Fach gibt es schon ein Foto“

#### Scenario: Drei gleiche Flaschen
- **WHEN** ich eine Aufnahme mit 3 Flaschen ab Reihe 1 Spalte 1 speichere und die Spalten 1 bis 3 frei sind
- **THEN** belegt die Aufnahme die Spalten 1, 2 und 3

### Requirement: Hochladen bei Verbindung
Sobald eine Verbindung besteht, SHALL die App offene Aufnahmen automatisch im Hintergrund hochladen. Ein Upload MUST idempotent sein: eine wiederholt gesendete Aufnahme erzeugt kein zweites Regalfoto. Eine Aufnahme MUST erst nach bestätigtem Upload vom Gerät entfernt werden. Das Hochladen MUST kein Recherche-Kontingent verbrauchen. Fehlgeschlagene Uploads MUST später erneut versucht werden und einzeln manuell anstoßbar sein.

#### Scenario: Verbindung kommt zurück
- **GIVEN** drei Aufnahmen sind noch nicht hochgeladen
- **WHEN** das Gerät wieder online ist
- **THEN** werden alle drei hochgeladen und erscheinen in der Liste „Regalfotos“
- **AND** mein Recherche-Kontingent ist unverändert

#### Scenario: Verbindungsabbruch während des Uploads
- **WHEN** die Verbindung während des Uploads einer Aufnahme abbricht
- **THEN** bleibt die Aufnahme auf dem Gerät und wird später erneut gesendet
- **AND** auf dem Server entsteht höchstens ein Regalfoto dafür

#### Scenario: Gerät war im Standby
- **GIVEN** Aufnahmen sind noch nicht hochgeladen und das Gerät war im Standby
- **WHEN** die App wieder in den Vordergrund kommt und eine Verbindung besteht
- **THEN** werden die Aufnahmen automatisch hochgeladen, auch wenn der Browser die Verbindung zum Gerätespeicher zwischenzeitlich geschlossen hat
- **AND** „Jetzt hochladen“ funktioniert ohne Neuladen der Seite

#### Scenario: Bilder auf dem Gerät dauerhaft lesbar
- **WHEN** eine Aufnahme auf dem Gerät gespeichert wird
- **THEN** werden die Bilder als Rohdaten abgelegt, damit der Browser sie nach einer Pause nicht verliert
- **AND** bereits früher gespeicherte Aufnahmen bleiben nach einem App-Update erhalten und werden beim ersten Lesen in dieses Format übernommen

#### Scenario: Bild gerade nicht lesbar
- **WHEN** ein Bild einer Aufnahme beim Hochladen nicht gelesen werden kann
- **THEN** bleibt die Aufnahme gespeichert und wird später erneut versucht
- **AND** die Aufnahme zeigt diesen Grund statt „Keine Verbindung“

### Requirement: Regalfotos ansehen
Das System SHALL eine Liste „Regalfotos“ anbieten, erreichbar im Keller neben den Entwürfen und mit Anzahl der offenen Einträge. Jeder Eintrag MUST das Vorderetikett, Regal und Fach(er), Flaschenanzahl, Aufnahmezeit und den Status zeigen (noch nicht hochgeladen, offen, Recherche läuft, Entwurf bereit, fehlgeschlagen). Regalfotos MUST privat sein.

#### Scenario: Liste nach dem Kellerbesuch
- **GIVEN** ich habe 5 Aufnahmen gemacht, 4 sind hochgeladen
- **WHEN** ich „Regalfotos“ öffne
- **THEN** sehe ich 5 Einträge, einer davon als „noch nicht hochgeladen“

#### Scenario: Fremde Regalfotos
- **WHEN** ein anderer Benutzer seine Regalfotos öffnet
- **THEN** sieht er meine nicht

### Requirement: Wein aus Regalfoto erfassen
Für ein hochgeladenes Regalfoto SHALL der Benutzer die Recherche starten können, einzeln oder für mehrere ausgewählte Einträge. Daraus MUST ein normaler Erfassungsentwurf mit den Fotos und der Flaschenanzahl entstehen, für den Tageslimit, Barcode-Erkennung, Erkennung vorhandener Weine und Entwurfsprüfung wie bei der Foto-Erfassung gelten. Reicht das Tageslimit nicht für alle ausgewählten Einträge, MUST das System so viele starten wie möglich und die übrigen offen lassen.

#### Scenario: Recherche für ein Regalfoto
- **GIVEN** ein Regalfoto ist offen und mein Tageslimit ist nicht erreicht
- **WHEN** ich „Recherche starten“ wähle
- **THEN** entsteht ein Entwurf mit den Fotos und der Flaschenanzahl, und die Recherche läuft im Hintergrund

#### Scenario: Tageslimit reicht nicht
- **GIVEN** ich kann heute noch 2 Recherchen starten
- **WHEN** ich für 5 Regalfotos „Recherche starten“ wähle
- **THEN** werden 2 gestartet, und 3 bleiben offen mit einem Hinweis auf das Tageslimit

### Requirement: Vorhandenen Wein zuordnen
Der Benutzer SHALL ein Regalfoto ohne Recherche einem Wein aus dem eigenen Keller oder dem Katalog zuordnen können. Dabei MUST die Flaschenanzahl hinzugefügt bzw. ein Kellereintrag angelegt und die Flaschen in die Fächer der Aufnahme eingelagert werden, ohne Recherche-Kontingent zu verbrauchen.

#### Scenario: Nachkauf eines bekannten Weins
- **GIVEN** ich besitze „Chianti“ mit 2 Flaschen
- **WHEN** ich ein Regalfoto mit 1 Flasche in Reihe 3 Spalte 1 dem „Chianti“ zuordne
- **THEN** hat „Chianti“ 3 Flaschen und eine davon liegt in Reihe 3 Spalte 1
- **AND** das Regalfoto ist erledigt

### Requirement: Einlagern ins aufgenommene Fach
Beim Übernehmen eines Entwurfs aus einem Regalfoto SHALL das System die Flaschen direkt in die Fächer der Aufnahme einlagern, statt den Einlagerungsvorschlag zu zeigen. Ist ein Fach inzwischen belegt, MUST die App das melden und für die betroffenen Flaschen den Schritt „Einlagern“ mit Vorschlag anbieten.

#### Scenario: Fach ist frei
- **GIVEN** ein Entwurf stammt aus einem Regalfoto für Reihe 2 Spalte 3
- **WHEN** ich den Entwurf übernehme
- **THEN** liegt die Flasche in Reihe 2 Spalte 3, ohne Schritt „Einlagern“

#### Scenario: Fach inzwischen belegt
- **GIVEN** Reihe 2 Spalte 3 wurde inzwischen mit einem anderen Wein belegt
- **WHEN** ich den Entwurf übernehme
- **THEN** meldet die App, dass das Fach belegt ist, und bietet „Einlagern“ mit Vorschlag an

### Requirement: Regalfoto verwerfen
Der Benutzer SHALL ein Regalfoto – auch ein noch nicht hochgeladenes – nach Rückfrage verwerfen können. Dabei MUST es mit seinen Bildern entfernt und seine Fächer freigegeben werden.

#### Scenario: Fehlaufnahme löschen
- **WHEN** ich ein Regalfoto verwerfe und bestätige
- **THEN** verschwindet es aus der Liste, und seine Fächer gelten wieder als frei

### Requirement: Regalfotos im Regal sichtbar
Das Regalraster SHALL Fächer mit einem offenen Regalfoto als „Foto, noch nicht erfasst“ kennzeichnen. Antippen MUST das Etikettfoto zeigen und zum Eintrag in „Regalfotos“ führen.

#### Scenario: Fach mit Foto antippen
- **GIVEN** Reihe 2 Spalte 3 hat ein offenes Regalfoto
- **WHEN** ich im Regal dieses Fach antippe
- **THEN** sehe ich das Etikettfoto und kann den Eintrag öffnen
