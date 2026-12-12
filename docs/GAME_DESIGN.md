# Spieldesign

## Grundidee

Das Kind ist **Entdeckerin oder Entdecker** und reist mit **Ole, dem Igel-Schaffner**, durch Lernwelten. Jede Lernwelt besteht aus Kapiteln (Stationen auf einem Weg), jedes Kapitel aus kurzen Abenteuern (3–8 Minuten). Fortschritt wird sichtbar als Stempel im **Entdeckerpass**, Sammelstücke in der **Entdeckerhütte**, Abzeichen und eine **Urkunde** am Ende.

Ton: freundlich, ruhig, ermutigend. Fehler sind normal („Versuch es noch einmal!"), nie Strafe.

## Lernwelt 1: Die große Deutschlandreise

| Kapitel | Abenteuer (Spielart) |
| --- | --- |
| Willkommen an Bord | Deutschland erkunden (explore), Erste Fragen (multiple-choice) |
| Der Entdeckerzug | Die große Zugreise (journey, 16 Stationen mit Stempel) |
| Puzzle und Karte | Deutschlandpuzzle (map-puzzle), Wo liegt das? (map-find) |
| Hauptstadt-Express | Zuordnen (matching), Quiz, Memory, Schreiben (text-input), Nord–Süd (ordering) |
| Postbote Deutschland | Post ausliefern (mission) |
| Die Nachbarländer | Nachbar-Reise (journey), Erkunden, Finden, Hauptstädte, Himmelsrichtungen (categorize), Grenzt an? (Ja/Nein), Wissenskarten |
| Das Flaggenlabor | Flaggen-Memory, Flaggen bauen (flag-builder), Flaggen-Quiz, Flaggen auf der Karte |
| Der Geografie-Detektiv | Detektiv-Fälle (riddle, eindeutige Hinweise, maschinell geprüft) |
| Die große Abschlussreise | Abschlussmission mit Urkunde |
| Zusatzwissen (freiwillig) | Flüsse, Gebirge, Meere – erkunden, finden, Quiz, Wissenskarten |

Ein Kapitel wird frei, sobald im vorigen Kapitel mindestens die Hälfte der Abenteuer geschafft ist. Zusatzwissen ist freiwillig und zählt nicht zum Abschluss.

## Spielarten (14)

explore, knowledge-cards, multiple-choice, map-find, text-input, map-puzzle, matching, memory, ordering, categorize, riddle, mission, journey, flag-builder. Beschreibung und Konfiguration: `src/games/definitions.ts`; im Lernstudio zeigt die Vorschau, welche Spielarten ein Modul nutzt.

Jede Zieh-Mechanik hat eine Alternative per Antippen (erst Teil antippen, dann Ziel).

## Belohnungen – ohne Manipulation

- Sterne (1–3) je Abenteuer nach Anteil selbstständig gelöster Aufgaben; nie 0 Sterne, jedes Durchspielen zählt.
- Stempel im Pass (Bundesländer, Nachbarländer) durch die Zugreisen.
- Sammelstücke (30) für die Hütte; das Kind kann sie frei auf 12 Plätze stellen.
- Abzeichen (3) für Kapitelziele, Urkunde (druckbar) für den Abschluss der Lernwelt.

Bewusst **nicht** enthalten: Zeitlimits, Glücksräder, Lootboxen, Serien-Zwang („Streak verloren!"), Ranglisten, Käufe, Werbung, Benachrichtigungen.

## Tagesmission und Lernzeit

- „Heute üben": kurze gemischte Runde aus fälligen und schwachen Lernzielen.
- „Wiederholen": nur fällige Lernziele.
- Eltern legen eine empfohlene Tageszeit fest (Standard 20 Min.). Danach erscheint zwischen zwei Abenteuern ein freundlicher Pausenhinweis – nie mitten in einer Aufgabe, das Kind wird nie ausgesperrt.
- Eltern können Übungsaufträge (z. B. „Landeshauptstädte") anlegen, die auf dem Startbildschirm erscheinen.

## Sprache und Klang

- Vorlesen (Web Speech API, deutsche Stimme des Geräts) per Lautsprecher-Knopf.
- Dezente Klänge (im Browser erzeugt), optional leise Hintergrundmusik – startet nur, wenn sie in den Einstellungen eingeschaltet wird, nie automatisch.
