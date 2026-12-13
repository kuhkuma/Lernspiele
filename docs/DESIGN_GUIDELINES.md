# Designvorgaben

Gilt für jede neue oder geänderte Oberfläche. Quelle der Werte: `src/styles/global.css` (`:root`).

## Charakter

Warm, ruhig, abenteuerlich – wie ein gezeichnetes Reisetagebuch. Kein grelles „Spielhallen"-Design, keine Blinkeffekte, keine Hektik. Kinder (7–11) sollen sich ohne Lesen weitgehend zurechtfinden: große Symbole, klare Hauptaktion pro Bildschirm.

## Farben (nur als CSS-Variablen verwenden)

| Rolle | Variable | Wert |
| --- | --- | --- |
| Text | `--c-ink` / `--c-ink-soft` | #1d2b2a / #46595a |
| Hauptfarbe Petrol (Knöpfe, Kopfbereiche) | `--c-teal` / `--c-teal-dark` / `--c-teal-light` | #1f5e5b / #154644 / #d5ebe6 |
| Hintergrund Creme / Papier / Sand | `--c-cream` / `--c-paper` / `--c-sand` | #fbf3e4 / #fffaf1 / #efe2c8 |
| Akzent Senf (Hauptaktion „Weiter", Puzzleteile) | `--c-mustard` / `--c-mustard-dark` | #f2b134 / #b87d0d |
| Koralle (Stempel, Hinweise) | `--c-coral` / `--c-coral-dark` | #e8664a / #b5432b |
| Himmel / Meer | `--c-sky`, `--c-sky-light`, `--c-sea` | #8fc9e8, #e3f2fa, #bfe0ee |
| Land auf Karten | `--c-land` | #f6edd9 |
| Grün (richtig, besucht) | `--c-leaf`, `--c-leaf-dark`, `--c-leaf-light`, `--ok`, `--ok-bg` | |
| Fokusrahmen | `--c-focus` | #0b5fff |

Richtig/Falsch nie nur über Farbe: immer zusätzlich Symbol, Text oder Muster (`pat-correct` schraffiert, `pat-wrong` gepunktet). Textkontrast mindestens 4,5:1.

## Schrift

- Überschriften und Knöpfe: **Fredoka** (`--font-head`), Fließtext: **Nunito** (`--font-body`), beide lokal eingebunden.
- Grundgröße `--fs` 18 px; „Große Schrift" setzt 21 px (Klasse `large-text` am `<html>`).

## Formen, Abstände, Bewegung

- Radien `--radius-s` 10 px, `--radius` 18 px, `--radius-l` 28 px; Knöpfe und Schilder voll gerundet (999 px).
- Mindestgröße für Tippziele `--tap` 52 px (große Schrift: 58 px).
- Abstand `--gap` 16 px; Schatten `--shadow`.
- Alle Animationen werden mit `--anim` multipliziert (0 bei „Weniger Bewegung" oder Systemeinstellung). Neue Animationen müssen das auch tun.

## Bausteine

- Knöpfe: `.btn` (Petrol), `.btn-sun` (Hauptaktion), `.btn-ghost` (Nebenaktion), `.btn-coral`, `.btn-danger`, Größen `.btn-small`, `.btn-big`, `.btn-icon`. Knöpfe haben einen „Druck"-Schatten nach unten.
- Karten `.card`, Schilder `.tag`, Dialoge über `Dialog` (`src/components/TopBar.tsx`).
- Kopfzeile `TopBar` mit Zurück-Knopf links und Avatar rechts auf jeder Seite außer dem Start.
- Karte nur über `MapView` (Zoom, Verschieben, Tastatur, kleine Trefferflächen, Beschriftungen ohne Überlappung).
- Illustrationen nur aus `src/assets/illustrations/Illustration.tsx` (selbst gezeichnete SVGs, flache Flächen, dunkle Kontur #2b3a3a). Neue Illustrationen im gleichen Stil ergänzen und die ID in `ids.ts` eintragen.
- Begleiter **Ole** (Igel-Schaffner, `src/components/Companion.tsx`) mit Stimmungen `happy`, `think`, `cheer`, `calm`. Er spricht in Sprechblasen mit Vorlese-Knopf.
- Avatare: fuchs, eule, katze, baer, hase, pinguin.

## Sprache und Ton

- Du-Ansprache, kurze Sätze, einfache Wörter. Positiv und ermutigend, nie beschämend: „Versuch es noch einmal!", „Fast!".
- Fehler werden erklärt, nicht bestraft. Lob konkret („Bayern sitzt!").
- Elternbereich: Sie-Ansprache, sachlich.
- Keine Ausrufezeichen-Kaskaden, keine Großbuchstaben-Wörter außer dem App-Namen.

## Layout

- Hauptgerät: Tablet quer (1024×768). Muss außerdem auf Tablet hoch, Handy (390 px breit) und Desktop ohne waagerechtes Scrollen funktionieren (automatisch getestet).
- Bei Zieh-Spielen müssen Quelle und Ziel gleichzeitig sichtbar sein (Puzzle: Teile im Querformat als Spalte neben der Karte).
- Druckansicht nur für die Urkunde.
