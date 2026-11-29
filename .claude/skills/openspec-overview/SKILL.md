---
name: openspec-overview
description: Übersicht über alle offenen OpenSpec-Changes mit Kurzbeschreibung, Fortschritt, Aufwandsschätzung und empfohlener Umsetzungsreihenfolge. Use when the user asks what is open, what to do next, for a backlog/Übersicht/Priorisierung of changes, or says "openspec overview", "offene Themen", "openspec status", "was steht an".
allowed-tools: Bash(node:*), Bash(openspec:*), Bash(git:*), Read, Grep, Glob
---

Erzeuge eine kompakte, entscheidungsfähige Übersicht aller offenen OpenSpec-Changes dieses Projekts. Nur lesen, nichts ändern.

## Schritt 1: Rohdaten sammeln

```
node .claude/skills/openspec-overview/collect.mjs --all
```

Liefert JSON für jeden aktiven Change (Changes mit `openCount: 0` sind fertig und warten nur auf Archivierung): Task-Fortschritt, Liste der offenen Tasks samt Abschnitt, Why/What-Changes-Auszug, betroffene Dateien (`impactFiles`), Abhängigkeitshinweise aus dem Proposal, offene Fragen aus dem Design, Datum der letzten Änderung und Git-Status (Branch `spec/<name>`, gemergt, Worktree).

Reicht das für eine Einschätzung nicht, lies `proposal.md`, `design.md` und `tasks.md` des jeweiligen Changes unter `openspec/changes/<name>/`. Bei Zweifeln am Ist-Zustand zusätzlich `openspec list --json`.

## Schritt 2: Jeden Change einordnen

**Art der offenen Arbeit** (nach den offenen Tasks, nicht nach dem Prozentwert):

- **Nur Abnahme**: alle offenen Tasks sind manuelle Prüfungen (Browser/Sichtprüfung, Integrationsprüfung, Live-Test, `dotnet test`/`ng test` laufen lassen, README-Notiz). Der Code ist fertig. Meist 15–60 Min.
- **Teilweise Umsetzung**: einzelne echte Code-Tasks offen.
- **Noch nicht begonnen**: 0 Tasks erledigt, oder große Teile offen.
- **Offene Entscheidung**: Design enthält offene Fragen, die vor der Umsetzung geklärt werden müssen.

**Aufwand** in groben Stufen schätzen, immer mit Begründung in wenigen Worten:

| Stufe | Richtwert | Typisch |
|---|---|---|
| XS | bis 30 Min | nur Abnahme, 1 Prüf-Task |
| S | 0,5–2 Std | wenige Tasks, eine Datei/Komponente |
| M | 2–5 Std | mehrere Tasks, Frontend + Tests |
| L | 0,5–1,5 Tage | Frontend + Backend, mehrere Komponenten |
| XL | mehr als 1,5 Tage | breiter Umbau (z. B. Komponentenaustausch) |

Berücksichtige: Anzahl und Art der offenen Tasks, Zahl der betroffenen Dateien, Backend/Datenbank-Anteil, Tests, Sichtprüfung im Browser, Risiko durch Überschneidung mit anderen Changes. Schätze nur den **verbleibenden** Aufwand.

**Abhängigkeiten und Konflikte**: Hinweise aus `dependencyHints`/Proposal übernehmen. Zusätzlich Changes, die dieselben `impactFiles` anfassen, als Konfliktgruppe markieren (gleiche Datei = nicht parallel in getrennten Worktrees umsetzen, sondern nacheinander).

**Git-Hinweis**: Ist ein Branch `spec/<name>` vorhanden und nicht gemergt, ist der Change in Arbeit; ist er gemergt, fehlt vermutlich nur Abnahme/Archivierung. Gibt es keinen Branch, aber Commits auf `main` zum Namen (`commitsOnMainMentioning`), wurde direkt auf `main` umgesetzt.

## Schritt 3: Reihenfolge empfehlen

Sortiere nach diesen Regeln (in dieser Priorität):

1. **Abhängigkeiten zuerst**: ein Change, auf dem andere aufbauen, kommt vor ihnen.
2. **Quick Wins**: „Nur Abnahme“ und XS/S ganz nach vorn, weil sie Changes schließen und archivierbar machen.
3. **Konfliktgruppen bündeln**: Changes mit gleichen Dateien direkt hintereinander, nicht verteilt.
4. **Nutzen vor Aufwand**: bei Gleichstand der größere sichtbare Nutzen zuerst; große Umbauten (L/XL) zuletzt oder separat einplanen.
5. **Offene Entscheidungen** früh sichtbar machen (der Nutzer muss sie klären), aber nicht vor lieferbaren Quick Wins einreihen.

## Schritt 4: Ausgabe

Antworte auf Deutsch in dieser Struktur, ohne Füllsätze:

1. **Zusammenfassung** in 2–3 Zeilen: Anzahl offener Changes, Summe des geschätzten Restaufwands, wie viele sind nur noch Abnahme.
2. **Tabelle in empfohlener Reihenfolge**: `#` | Change | Kurzbeschreibung (max. ca. 12 Wörter) | Fortschritt (x/y) | Offen (Art) | Aufwand | Hinweis (Abhängigkeit/Konflikt/Entscheidung).
3. **Details nur wo nötig**: kurze Liste der offenen Tasks für Changes mit echter Umsetzung (nicht für reine Abnahmen), plus offene Fragen.
4. **Konfliktgruppen und Abhängigkeiten**: welche Changes dieselben Dateien anfassen.
5. **Empfehlung**: „Als Nächstes“ mit dem konkreten Vorschlag, ggf. eine sinnvolle Tagesplanung (z. B. alle Abnahmen am Stück).
6. **Aufräumen**: Changes mit `complete` (alle Tasks erledigt) separat nennen, sie warten nur auf Archivierung (`openspec-archive-change`).

Schätzungen sind Näherungen; weise darauf in einem Halbsatz hin, nicht mehr. Kennzeichne Aussagen, die du nicht aus den Dateien belegen konntest, als Annahme.

## Folgeschritte anbieten

Frage am Ende kurz, ob ein Change umgesetzt werden soll (`openspec-apply-change`, gemäß Projekt-Workflow auf eigenem Branch im eigenen Worktree) oder ob fertige Changes archiviert werden sollen (`openspec-archive-change`).
