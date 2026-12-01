# friend-cellar-view Specification

## Purpose

TBD - created by archiving change add-friends-social-feed. Update Purpose after archive.

## Requirements

### Requirement: Profil eines Nutzers öffnen
Das System SHALL erlauben, das Profil eines anderen Nutzers aus Suche, Freundesliste oder Feed zu öffnen. Ein Nicht-Freund MUST nur den Anzeigenamen und seinen Beziehungsstatus mit den passenden Aktionen (Anfrage senden, zurückziehen, annehmen/ablehnen) sehen. Ein Freund sieht zusätzlich Mitglied-seit-Datum, Anzahl eingelagerter Flaschen und Weine sowie – soweit freigegeben – Keller und Weine.

#### Scenario: Profil eines Nicht-Freundes
- **WHEN** der Nutzer das Profil von Carla öffnet, mit der er nicht befreundet ist
- **THEN** sieht er nur ihren Anzeigenamen und „Anfrage senden“
- **AND** weder Keller, Regale, Weine noch Statistiken

#### Scenario: Profil eines Freundes
- **WHEN** der Nutzer das Profil von Anna öffnet, mit der er befreundet ist und die ihren Keller freigegeben hat
- **THEN** sieht er ihren Anzeigenamen, Mitglied-seit-Datum, Flaschen- und Weinzahl sowie ihren Keller, ihre Regale und ihre Weine

#### Scenario: Eigenes Profil
- **WHEN** der Nutzer sein eigenes Profil öffnet
- **THEN** sieht er die Ansicht, die seine Freunde sehen würden, mit Link zu den Profil-Einstellungen

### Requirement: Keller und Regale des Freundes ansehen
Das System SHALL einem Freund den Kellerraum in der gleichen 3D-Darstellung wie dem Besitzer zeigen, wenn der Besitzer einen Kellerraum mit platzierten Regalen eingerichtet hat. Hat der Besitzer keinen Kellerraum bzw. keine platzierten Regale, MUST stattdessen die Liste seiner Regale gezeigt werden, die sich einzeln als Regalgitter öffnen lassen; hat er auch keine Regale, werden seine Weine als Liste gezeigt. Alle Ansichten sind schreibgeschützt: Es gibt kein Verschieben, Bearbeiten, Verbrauchen oder Anlegen.

#### Scenario: Freund mit Kellerraum
- **GIVEN** Anna hat einen Kellerraum mit zwei platzierten Regalen
- **WHEN** der Nutzer Annas Profil öffnet
- **THEN** sieht er ihren Kellerraum in 3D mit den Regalen und den eingelagerten Flaschen
- **AND** er kann ein Regal antippen und dessen Fächer ansehen

#### Scenario: Freund ohne Kellerraum, aber mit Regalen
- **GIVEN** Ben hat Regale, aber keinen Kellerraum eingerichtet
- **WHEN** der Nutzer Bens Profil öffnet
- **THEN** sieht er Bens Regale mit Name, Größe und Belegung
- **AND** kann ein Regal als Gitter mit den Weinen in den Fächern öffnen

#### Scenario: Freund ohne Regale
- **GIVEN** Carla hat Weine, aber weder Kellerraum noch Regale
- **WHEN** der Nutzer Carlas Profil öffnet
- **THEN** sieht er die Liste ihrer Weine

#### Scenario: Keine Bearbeitung möglich
- **WHEN** der Nutzer Keller, Regal oder Wein eines Freundes ansieht
- **THEN** werden keine Bearbeiten-, Verschieben-, Verbrauchen- oder Löschen-Aktionen angeboten
- **AND** entsprechende Schreibzugriffe auf Daten des Freundes werden vom System abgelehnt

### Requirement: Weine des Freundes ansehen
Das System SHALL die Weine eines Freundes mit Name, Erzeuger, Jahrgang, Typ, Herkunft, Rebsorten, Trinkfenster, Flaschenzahl und Etikettenbild (und 3D-Flasche) lesbar anzeigen und ein Wein-Detail öffnen können. Das Wein-Detail MUST ohne Einkaufspreis, Notizen und Archiv-/Verbrauchshistorie auskommen. Nur Weine mit mindestens einer Flasche im Bestand werden gezeigt.

#### Scenario: Wein-Detail eines Freundes
- **WHEN** der Nutzer in Annas Keller einen Wein antippt
- **THEN** sieht er die Stammdaten, das Etikett und die Flaschenzahl
- **AND** keinen Einkaufspreis, keine Notizen und keine Verkostungsnotizen

#### Scenario: Leerer Bestand ausgeblendet
- **GIVEN** Anna hat von einem Wein die letzte Flasche getrunken
- **WHEN** der Nutzer ihre Weine ansieht
- **THEN** erscheint dieser Wein nicht mehr

### Requirement: Zugriffsschutz auf Freundesdaten
Das System MUST jeden Zugriff auf Daten eines anderen Nutzers (Profil-Details, Keller, Regale, Weine, Bilder, Aktivitäten) auf bestätigte Freundschaft und die Freigabe-Einstellung prüfen und andernfalls mit „nicht gefunden“ ablehnen, ohne die Existenz der Daten zu verraten. Bilder fremder Nutzer MUST nur über Weine ausgeliefert werden, die der Freund selbst sehen darf.

#### Scenario: Direkter Aufruf ohne Freundschaft
- **WHEN** ein Nutzer die Adresse von Annas Keller, eines ihrer Weine oder eines ihrer Etikettenbilder aufruft, ohne mit ihr befreundet zu sein
- **THEN** antwortet das System mit „nicht gefunden“

#### Scenario: Freundschaft beendet
- **GIVEN** der Nutzer hat Annas Keller offen
- **WHEN** Anna die Freundschaft beendet und der Nutzer neu lädt
- **THEN** sieht er Annas Keller nicht mehr
