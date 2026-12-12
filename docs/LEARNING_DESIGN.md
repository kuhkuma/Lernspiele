# Lerndesign

## Lernziele

Jedes Modul definiert Lernziel-Gruppen (z. B. „Bundesländer auf der Karte", „Landeshauptstädte") und Lernziel-Vorlagen, die für jedes passende Objekt ein konkretes Lernziel erzeugen: `hauptstadt:DE-BY` = „Hauptstadt von Bayern". Alle Aufgaben sind einem Lernziel zugeordnet.

## Lernstand pro Lernziel (`src/engine/adaptive/mastery.ts`)

Leitner-System mit Boxen 0–5 und Wiederholungsabständen **0 / 1 / 3 / 7 / 14 / 30 Tage**.

| Antwort | Wirkung |
| --- | --- |
| Selbstständig (erster Versuch, ohne Hilfe) | Box +1, nächste Wiederholung nach dem Intervall der neuen Box |
| Mit Hilfe oder im 2./3. Versuch | zählt als „mit Hilfe", Box höchstens 2, Wiederholung morgen |
| Nicht gelöst | Box sinkt, Wiederholung in 10 Minuten |

Vor dem Fälligkeitstermin steigt ein Lernziel höchstens bis Box 2: Viele Wiederholungen am selben Tag machen nichts „sicher".

### Status

| Status | Bedingung |
| --- | --- |
| Noch nicht entdeckt | nie gesehen |
| Kennengelernt | gesehen (z. B. Wissenskarte), noch nicht geübt |
| In Übung | geübt, aber noch nicht stabil |
| Gut gelernt | Box ≥ 2 und mindestens 2× selbstständig |
| **Sicher beherrscht** | Box ≥ 4, mindestens 3× selbstständig **und mit mindestens 2 verschiedenen Spielarten** |
| Wiederholung empfohlen | „gut" oder „sicher", aber die Wiederholung ist fällig |

Eine einzelne Multiple-Choice-Antwort kann deshalb nie „sicher" ergeben.

## Aufgabenauswahl (`scheduler.ts`, `activity.ts`)

- Bevorzugt neue, fällige und schwache Lernziele; mischt Vorlagen; nie dasselbe Objekt zweimal hintereinander.
- Schwierigkeitsgrad automatisch je Lernziel (Anfänger/Fortgeschritten/Experte) oder fest durch die Eltern.
- Ablenker in Auswahlaufgaben kommen bevorzugt aus den bekannten Verwechslungen (z. B. Frankfurt statt Wiesbaden).

## Hilfekette

1. Falsche Antwort → freundlicher Tipp (aus dem Modul).
2. Zweiter Fehler → kurze Hervorhebung der richtigen Stelle (Karte bzw. Antwort blinkt kurz auf); falsch gewählte Antworten sind ausgegraut.
3. Dritter Fehler → Lösung wird gezeigt und erklärt.

Fast richtig geschriebene Antworten (z. B. ein Tippfehler, fehlende Umlaute) werden angenommen, zählen aber als „mit Hilfe".

## Für Eltern sichtbar

Lernzeit (nur aktive Zeit bei sichtbarer Seite), Aufgaben selbstständig/mit Hilfe, Lernstand je Gruppe, häufigste Verwechslungen, Empfehlungen (z. B. „Hauptstädte im Norden wiederholen"), Übungsaufträge.
