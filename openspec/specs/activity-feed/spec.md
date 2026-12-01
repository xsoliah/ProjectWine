# activity-feed Specification

## Purpose

TBD - created by archiving change add-friends-social-feed. Update Purpose after archive.

## Requirements

### Requirement: Aktivitäten entstehen automatisch
Das System SHALL für einen Nutzer eine Aktivität erzeugen, wenn er (a) einen neuen Wein anlegt (manuell, per Barcode-Scan oder per Foto-Erfassung), (b) einem vorhandenen Wein Flaschen hinzufügt oder per Erfassung zuordnet, (c) Flaschen trinkt, (d) verschenkt, (e) verkauft oder (f) im Verkostungsbuch einen Wein verkostet (siehe `tasting-book`). Jede Aktivität MUST Art (eingelagert, getrunken, verschenkt, verkauft, verkostet), Zeitpunkt, Anzahl der Flaschen und eine Momentaufnahme des Weins (Name, Erzeuger, Jahrgang, Weintyp, Herkunft, Etikettenbild) enthalten, sodass sie auch lesbar bleibt, wenn der Wein später geändert oder gelöscht wird. Eine Aktivität „getrunken“ oder „verkostet“ MUST die vergebene Bewertung enthalten, sofern eine vergeben wurde. Ob Freunde sie sehen, entscheidet die Einstellung „Aktivitäten teilen“ zum Zeitpunkt des Abrufs.

#### Scenario: Wein per Scan eingelagert
- **WHEN** der Nutzer einen neuen Wein „Barolo 2016“ mit 3 Flaschen per Erfassung anlegt
- **THEN** entsteht die Aktivität „eingelagert“ mit 3 Flaschen und der Momentaufnahme des Weins

#### Scenario: Flaschen nachgelegt
- **WHEN** der Nutzer 2 Flaschen zu einem bestehenden Wein hinzufügt
- **THEN** entsteht die Aktivität „eingelagert“ mit 2 Flaschen

#### Scenario: Wein getrunken mit Bewertung
- **WHEN** der Nutzer 1 Flasche trinkt und mit 4,5 Sternen bewertet
- **THEN** entsteht die Aktivität „getrunken“ mit 1 Flasche und der Bewertung 4,5

#### Scenario: Verschenkt oder verkauft
- **WHEN** der Nutzer 1 Flasche verschenkt oder verkauft
- **THEN** entsteht die Aktivität „verschenkt“ bzw. „verkauft“
- **AND** weder Beschenkter, Käufer noch Preis sind Teil der Aktivität

#### Scenario: Wein verkostet
- **WHEN** der Nutzer im Verkostungsbuch „Sassicaia 2021“ von „Tenuta San Guido“ mit „Hammer“ speichert
- **THEN** entsteht die Aktivität „verkostet“ mit der Bewertung „Hammer“, dem Zeitpunkt der Verkostung und der Momentaufnahme (Weingut, Bezeichnung, Jahrgang, Weinart)
- **AND** Notiz, Alkoholgehalt und Rebsorten sind nicht Teil der Aktivität, und der Keller des Nutzers ist unverändert

#### Scenario: Reine Korrekturen erzeugen nichts
- **WHEN** der Nutzer Weindaten bearbeitet, die Bestandszahl korrigiert, Flaschen im Regal verschiebt oder einen Archiveintrag bearbeitet
- **THEN** entsteht keine neue Aktivität

### Requirement: Rückgängig machen entfernt Aktivität
Das System SHALL die Aktivität eines Verbrauchs entfernen, wenn der zugehörige Archiveintrag rückgängig gemacht wird.

#### Scenario: Archiveintrag rückgängig
- **GIVEN** der Nutzer hat eine Flasche getrunken und dazu erscheint eine Aktivität
- **WHEN** er den Archiveintrag rückgängig macht
- **THEN** verschwindet die Aktivität aus den Feeds seiner Freunde

### Requirement: Verkostung ändern oder löschen
Das System SHALL beim Ändern einer Verkostung (Bezeichnung, Weingut, Jahrgang, Weinart, Bewertung, Zeitpunkt) die zugehörige Aktivität „verkostet“ angleichen und beim Löschen der Verkostung entfernen. Eine bearbeitete Verkostung MUST keine zweite Aktivität erzeugen.

#### Scenario: Bewertung nachträglich geändert
- **GIVEN** zu einer Verkostung mit 4 Sternen existiert eine Aktivität
- **WHEN** der Nutzer die Bewertung auf „Top“ ändert
- **THEN** zeigt die Aktivität „Top“ und es gibt weiterhin nur eine Aktivität

#### Scenario: Verkostung gelöscht
- **WHEN** der Nutzer die Verkostung löscht
- **THEN** verschwindet die Aktivität aus den Feeds seiner Freunde

### Requirement: Newsfeed der Freunde
Das System SHALL jedem Nutzer einen Feed mit den Aktivitäten seiner bestätigten Freunde liefern, neueste zuerst. Der Feed MUST seitenweise (je 20 Einträge) nachladbar sein, MUST nur Aktivitäten von Freunden mit eingeschaltetem „Aktivitäten teilen“ enthalten und MUST keine eigenen Aktivitäten des Nutzers enthalten. Jeder Eintrag zeigt Anzeigenamen des Freundes, Art, Wein, Flaschenzahl, Zeitpunkt (relativ, z. B. „vor 2 Stunden“) und ggf. Bewertung; ein Tipp auf den Freund öffnet dessen Profil.

#### Scenario: Feed mit mehreren Freunden
- **GIVEN** Anna hat gestern einen Wein getrunken und Ben heute einen eingelagert
- **WHEN** der Nutzer den Feed öffnet
- **THEN** steht Bens Aktivität vor Annas

#### Scenario: Kein Feed ohne Freunde
- **GIVEN** der Nutzer hat keine Freunde
- **WHEN** er den Feed öffnet
- **THEN** sieht er einen Hinweis, Freunde zu suchen, mit Link zur Freundessuche

#### Scenario: Nachladen
- **GIVEN** die Freunde haben insgesamt 45 Aktivitäten
- **WHEN** der Nutzer den Feed öffnet und „Mehr laden“ wählt
- **THEN** erscheinen zuerst 20, dann weitere 20 und schließlich die restlichen 5 Einträge ohne Wiederholungen

#### Scenario: Nur Freunde
- **GIVEN** Carla ist nicht mit dem Nutzer befreundet oder hat nur eine offene Anfrage
- **WHEN** Carla Wein einlagert
- **THEN** erscheint nichts davon im Feed des Nutzers

#### Scenario: Aktivitäten teilen ausgeschaltet
- **GIVEN** Anna hat „Aktivitäten teilen“ ausgeschaltet
- **WHEN** der Nutzer seinen Feed öffnet
- **THEN** erscheinen keine Aktivitäten von Anna, auch keine früheren

#### Scenario: Frühere Aktivitäten werden sichtbar
- **GIVEN** Anna hat vor der Freundschaft Wein eingelagert
- **WHEN** der Nutzer und Anna Freunde werden
- **THEN** erscheinen Annas bereits vorhandene Aktivitäten im Feed des Nutzers

### Requirement: Datenschutz der Aktivitäten
Aktivitäten MUST ausschließlich für bestätigte Freunde des Urhebers abrufbar sein. Das System SHALL in Aktivitäten keine Preise, Käufer, Beschenkte, Notizen zu Getrunkenem oder Verkostetem, privaten Notizen oder Lagerorte preisgeben.

#### Scenario: Zugriff durch Fremden
- **WHEN** ein Nutzer, der nicht mit Anna befreundet ist, Annas Aktivitäten abzurufen versucht
- **THEN** erhält er keine Daten
