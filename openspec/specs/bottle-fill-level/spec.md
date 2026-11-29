# bottle-fill-level Specification

## Purpose

Zeigt in den 3D-Ansichten von Weinflaschen einen simulierten Weinkörper mit sichtbarem Flüssigkeitsspiegel, damit die Flasche wie gefüllt aussieht. Die Darstellung ist rein visuell und nutzt keine erfasste Mengenangabe.

## Requirements

### Requirement: Flasche zeigt simulierten Wein bis zu einer festen Füllhöhe
Die 3D-Einzelansicht einer Weinflasche SHALL einen Weinkörper im Glas darstellen, der vom Flaschenboden bis zu einer festen Füllhöhe im Schulterbereich reicht. Oberhalb der Füllhöhe SHALL Luft im Glas sichtbar sein. Die Füllhöhe SHALL für alle Flaschen gleich sein und nicht von Daten des Weins abhängen.

#### Scenario: Gefüllte Flasche in der Einzelansicht
- **WHEN** der Nutzer die 3D-Ansicht einer Weinflasche öffnet
- **THEN** ist im unteren Teil des Glases eine Weinfläche sichtbar
- **AND** der obere Teil des Halses bleibt ohne Wein

#### Scenario: Füllhöhe unabhängig vom Wein
- **WHEN** zwei Weine desselben Weintyps mit unterschiedlichen Daten angezeigt werden
- **THEN** haben beide dieselbe Füllhöhe

### Requirement: Sichtbarer Flüssigkeitsspiegel
Der Weinspiegel SHALL als horizontale, flache Oberfläche dargestellt werden, die bei Drehung der Flasche aus einem erhöhten Blickwinkel sichtbar ist.

#### Scenario: Spiegel bei gedrehter Flasche
- **WHEN** der Nutzer die Flasche von oben betrachtet
- **THEN** ist der Weinspiegel als helle oder dunklere Fläche vom Glasrand begrenzt sichtbar

### Requirement: Weinfarbe nach Weintyp
Der simulierte Wein SHALL je Weintyp eine eigene Farbe haben: Rotwein dunkelrubin, Weißwein hellgelb, Roséwein lachsrosa, Schaumwein hellgold. Für alle übrigen Weintypen SHALL eine neutrale Weinfarbe gelten. Die Glasfarbe und Tönung SHALL unverändert bleiben.

#### Scenario: Rotwein
- **WHEN** eine Rotweinflasche angezeigt wird
- **THEN** ist der Wein dunkelrubin gefärbt

#### Scenario: Weißwein
- **WHEN** eine Weißweinflasche angezeigt wird
- **THEN** ist der Wein hellgelb gefärbt und durch das durchscheinende Glas sichtbar

### Requirement: Wein im Glas bleibt bei undurchsichtigem Glas sichtbar
Bei Weintypen mit dunklem, getöntem Glas SHALL der Weinkörper durch das Glas sichtbar bleiben, sodass der Füllstand erkennbar ist.

#### Scenario: Rotwein bleibt erkennbar
- **WHEN** eine Rotweinflasche angezeigt wird
- **THEN** ist der Füllstand durch das Glas erkennbar

### Requirement: Gleiche Füllung im Regal
Die Flaschen im Regal SHALL dieselbe Füllhöhe und Weinfarbe zeigen wie in der Einzelansicht.

#### Scenario: Regalansicht
- **WHEN** der Nutzer das Regal in 3D öffnet
- **THEN** zeigt jede Flasche einen Weinkörper mit derselben Füllhöhe wie in der Einzelansicht

### Requirement: Keine Änderung an Daten und Formen
Die Darstellung des Weinkörpers SHALL keine Daten, Flaschenformen, Etiketten, Kapseln oder Korken verändern.

#### Scenario: Etikett bleibt unverändert
- **WHEN** eine Flasche mit Etikett und Kapsel angezeigt wird
- **THEN** sind Etikett und Kapsel wie vorher sichtbar
