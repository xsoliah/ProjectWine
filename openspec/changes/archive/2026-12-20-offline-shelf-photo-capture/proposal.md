# Proposal

## Why

Beim Einräumen stehe ich im Keller: oft ohne Internet und ohne Zeit, jeden Wein sauber zu erfassen. Die heutige Foto-Erfassung startet sofort eine Online-Recherche und verlangt pro Wein mehrere Schritte. Es fehlt ein schneller Weg, nur Etikettfotos einem Regalfach zuzuordnen und die eigentliche Erfassung später in Ruhe nachzuholen.

## What Changes

- Neuer Modus „Regal fotografieren“ (Schnellerfassung): Regal und Fach wählen, Vorder- und optional Rückenetikett fotografieren, Flaschenanzahl, fertig – nächstes Fach. Kein Formular, keine Recherche.
- Funktioniert vollständig offline: Fotos und Fachzuordnung werden auf dem Gerät gespeichert; die Regale (Aufbau und Belegung) werden bei bestehender Verbindung auf dem Gerät zwischengespeichert, damit Fächer auch offline gewählt werden können.
- Automatisches Hochladen, sobald wieder eine Verbindung besteht: Die Aufnahmen werden als „Regalfotos“ auf dem Server abgelegt, ohne Recherche-Kontingent zu verbrauchen. Nicht hochgeladene Aufnahmen sind sichtbar und bleiben bis zum erfolgreichen Upload erhalten.
- Neue Liste „Regalfotos“ (im Keller bei den Entwürfen): Pro Aufnahme lässt sich später die Recherche starten (Einzeln oder für alle), ein vorhandener Wein zuordnen oder die Aufnahme verwerfen.
- Aus einem Regalfoto entsteht ein normaler Entwurf; beim Übernehmen werden die Flaschen direkt in das bei der Aufnahme gewählte Fach eingelagert (statt des Einlagerungsvorschlags).
- Fächer mit offener Aufnahme werden im Regal als „Foto, noch nicht erfasst“ markiert und für andere Einlagerungen nicht vorgeschlagen.

## Capabilities

### New Capabilities
- `shelf-photo-capture`: Schnelle, offlinefähige Erfassung von Etikettfotos je Regalfach, Hochladen bei Verbindung, spätere Nachbearbeitung zu Entwürfen und Einlagern ins aufgenommene Fach.

### Modified Capabilities
- `rack-placement-suggestion`: Fächer mit offenem Regalfoto gelten für den Einlagerungsvorschlag als belegt.

## Impact

- Frontend (Angular/Capacitor): neue Seite für die Schnellerfassung, lokale Ablage (IndexedDB im Web, Dateisystem/Preferences nativ), Verbindungserkennung und Upload-Warteschlange, Liste „Regalfotos“, Markierung im Regalraster, Einstieg über „Hinzufügen“.
- Backend: neue Entität für Regalfotos (Bilder, Regal/Fach, Anzahl, Aufnahmezeit, Client-ID für idempotenten Upload), Endpunkte zum Hochladen, Auflisten, Verwerfen, Recherche starten und Zuordnen; Verknüpfung Entwurf → Zielfach.
- Datenbank: Migration für die neue Tabelle und das Zielfach am Entwurf.
- Bestehende Foto-Erfassung, Tageslimit und Entwurfsprüfung werden wiederverwendet, nicht verändert.
