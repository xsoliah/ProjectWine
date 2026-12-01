# friend-connections Specification

## Purpose

TBD - created by archiving change add-friends-social-feed. Update Purpose after archive.

## Requirements

### Requirement: Freundschaftsanfrage senden
Das System SHALL einem Nutzer erlauben, einem anderen Nutzer eine Freundschaftsanfrage zu senden. Zwischen zwei Nutzern MUST es zu jeder Zeit höchstens eine Beziehung (offene Anfrage oder Freundschaft) geben; ein Nutzer MUST sich nicht selbst anfragen können.

#### Scenario: Anfrage senden
- **WHEN** der Nutzer in der Suche bei „Anna Weiß“ „Anfrage senden“ wählt
- **THEN** besteht eine offene Anfrage von ihm an Anna
- **AND** bei ihm steht „Anfrage gesendet“, bei Anna erscheint die Anfrage unter „Erhaltene Anfragen“

#### Scenario: Doppelte Anfrage
- **GIVEN** eine offene Anfrage an Anna besteht
- **WHEN** der Nutzer erneut eine Anfrage an Anna sendet
- **THEN** lehnt das System dies ab und es bleibt bei einer Anfrage

#### Scenario: Gegenseitige Anfrage
- **GIVEN** Anna hat dem Nutzer eine offene Anfrage gesendet
- **WHEN** der Nutzer Anna ebenfalls eine Anfrage sendet
- **THEN** werden beide automatisch Freunde, ohne dass eine zweite Anfrage entsteht

#### Scenario: Anfrage an sich selbst
- **WHEN** ein Nutzer versucht, sich selbst als Freund hinzuzufügen
- **THEN** lehnt das System dies ab

### Requirement: Anfrage beantworten oder zurückziehen
Das System SHALL dem Empfänger einer offenen Anfrage erlauben, sie anzunehmen oder abzulehnen, und dem Absender, sie zurückzuziehen. Nur der Empfänger MUST annehmen oder ablehnen können, nur der Absender zurückziehen. Abgelehnte und zurückgezogene Anfragen werden gelöscht und lassen später eine neue Anfrage zu.

#### Scenario: Anfrage annehmen
- **WHEN** Anna die Anfrage des Nutzers annimmt
- **THEN** sind beide Freunde und sehen sich gegenseitig in der Freundesliste

#### Scenario: Anfrage ablehnen
- **WHEN** Anna die Anfrage ablehnt
- **THEN** besteht keine Beziehung mehr
- **AND** dem Absender wird die Ablehnung nicht als Ablehnung mitgeteilt; die Suche zeigt ihm wieder „keine Beziehung“

#### Scenario: Anfrage zurückziehen
- **WHEN** der Absender seine offene Anfrage zurückzieht
- **THEN** verschwindet sie bei beiden Nutzern

#### Scenario: Fremde Anfrage bearbeiten
- **WHEN** ein Nutzer eine Anfrage annimmt oder ablehnt, die nicht an ihn gerichtet ist
- **THEN** lehnt das System dies als nicht gefunden ab

### Requirement: Freundesliste und Freund entfernen
Das System SHALL jedem Nutzer seine Freunde alphabetisch nach Anzeigenamen auflisten und erlauben, eine Freundschaft nach Rückfrage zu beenden. Das Beenden wirkt für beide Seiten sofort.

#### Scenario: Freund entfernen
- **GIVEN** der Nutzer und Anna sind befreundet
- **WHEN** der Nutzer die Freundschaft beendet und bestätigt
- **THEN** sehen beide einander nicht mehr in der Freundesliste
- **AND** Annas Aktivitäten erscheinen nicht mehr im Feed des Nutzers und umgekehrt
- **AND** das Profil von Anna zeigt ihm nur noch den Anzeigenamen und „Anfrage senden“

### Requirement: Nutzer löschen
Beim Löschen eines Nutzerkontos MUST das System dessen Freundschaften, Anfragen, Profil und Aktivitäten ebenfalls entfernen.

#### Scenario: Konto gelöscht
- **WHEN** das Konto von Anna gelöscht wird
- **THEN** erscheint Anna bei keinem Nutzer mehr als Freund, Anfrage oder im Feed
