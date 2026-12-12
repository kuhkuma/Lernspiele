# Barrierefreiheit

Ziel: WCAG 2.2 AA, soweit bei einem Kartenspiel möglich. Keine formale Prüfung durch Fachleute erfolgt.

## Umgesetzt

- **Bedienung**: Touch-first (große Ziele ≥ 44 px), Maus, Tastatur. Alle Karten-Gebiete sind fokussierbar und mit Enter/Leertaste wählbar; Karte per Pfeiltasten verschiebbar, mit +/– zoombar.
- **Ziehen hat immer eine Alternative**: Puzzle, Zuordnen und Sortieren funktionieren auch per Antippen (Teil wählen, dann Ziel).
- **Kleine Gebiete** (Berlin, Bremen, Hamburg, Saarland, Luxemburg, Liechtenstein) haben vergrößerte Trefferflächen.
- **Farbe nie allein**: richtig/falsch zusätzlich mit Symbol, Text und Muster (schraffiert/gepunktet). Einstellung „Farben mit Mustern und Namen": Flaggen bekommen Musterüberlagerung und Farbbeschriftung; das Flaggenlabor benennt alle Farben.
- **Vorlesen** aller Aufgaben und Texte per Knopf (Knöpfe in den Einstellungen ein-/ausblendbar).
- **Große Schrift** als Einstellung; Layout passt sich an (Handy bis Desktop, ohne waagerechtes Scrollen – automatisch getestet).
- **Weniger Bewegung**: folgt der Systemeinstellung und ist zusätzlich in den Einstellungen schaltbar (Zug springt statt zu fahren, keine Animationen).
- **Kein Zeitdruck**: keine Zeitlimits in Aufgaben.
- **Rückmeldungen** in `aria-live`-Bereichen; Knöpfe haben Beschriftungen (`aria-label`, `aria-pressed`).
- **Sprache**: `lang="de"`, einfache Sätze, Du-Ansprache.
- **Kontrast**: dunkles Petrol auf Creme, Text ≥ 4,5:1 (Stichproben).

## Grenzen

- Die Karten sind visuell; per Screenreader sind Gebiete benannt (in Erkundungen) bzw. als „Gebiet ohne Beschriftung" angesagt, wenn der Name die Lösung verraten würde. Für blinde Kinder ist das Kartenspiel nur eingeschränkt sinnvoll.
- Keine Gebärdensprache, keine Untertitel nötig (keine Videos).
- Screenreader-Tests mit NVDA/VoiceOver stehen noch aus (siehe ROADMAP).
