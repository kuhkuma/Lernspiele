# Anleitung: Neues Thema für die Lernwelt erstellen

Diese Anleitung ist für Claude (oder Erwachsene), wenn ein Kind sich ein neues Thema wünscht.
Ein Thema = ein Ordner `themen/<id>/` mit einer Datei `thema.js`. Die Spiele-Logik ist schon fertig –
ein neues Thema braucht **nur Inhalte**, keinen neuen Code.

## Schritte

1. Ordner `themen/<id>/` anlegen (id: nur kleine Buchstaben a–z und Ziffern, ohne Bindestrich/Umlaute/Leerzeichen, z. B. `planeten`).
2. Datei `themen/<id>/thema.js` nach dem Muster unten schreiben.
3. Die id in `themen/themen.js` in die Liste eintragen.
4. Testen: `index.html` im Browser öffnen, jedes Spiel einmal anspielen.

## Regeln für gute Kinder-Inhalte

- Zielgruppe Grundschule (ca. 6–10 Jahre): kurze Sätze, einfache Wörter, Du-Ansprache.
- **Fakten müssen stimmen.** Lieber weglassen als raten. Keine Zahlen ohne sichere Quelle.
- Pro Eintrag 2–3 kurze, spannende Fakten („Wusstest du …“-Stil).
- Jeder Eintrag bekommt ein passendes Emoji (`bild`). Keine Flaggen-Emojis (Windows zeigt sie nicht) –
  Flaggen als kleines SVG in `bildHtml` (siehe `themen/deutschland/thema.js`).
- Bei festen Quizfragen: 1 richtige + 3 plausible falsche Antworten; das Emoji darf die Lösung nicht verraten.
- 8–16 Einträge pro Sammlung sind ideal (Memory braucht mindestens 6).
- Reihenfolge der Spiele: erst **Entdecken**, dann **Quiz/Memory**, zum Schluss ein **Profi-Quiz**.

## Spielarten

| typ          | Was das Kind macht                         | Wichtige Felder |
|--------------|--------------------------------------------|-----------------|
| `entdecken`  | Einträge antippen und Fakten lesen/hören   | `sammlung`, `felder`, optional `karte` |
| `quiz`       | Multiple-Choice (automatisch oder fest)    | `sammlung` + `frage` + `antwort` **oder** `fragen: [...]` |
| `memory`     | Paare finden                               | `sammlung`, `paar: ["feldA", "feldB"]` |
| `kartenquiz` | „Wo liegt …?“ auf einer Karte antippen     | `sammlung`, `karte`, `frage` |

Platzhalter wie `{name}` oder `{hauptstadt}` werden mit den Feldern des Eintrags gefüllt.
Ohne `karte` zeigt `entdecken` die Einträge als Kärtchen – das passt für fast jedes Thema.
Karten (für Erdkunde-Themen) werden mit `werkzeuge/karten_erstellen.py` aus GeoJSON erzeugt.

## Muster

```js
Lernwelt.registriereThema({
  id: "planeten",
  titel: "Unser Sonnensystem",
  emoji: "🪐",
  farbe: "#6a4c93",
  beschreibung: "Lerne die acht Planeten kennen.",
  skripte: [],                       // z. B. ["karten.js"], falls das Thema Karten hat

  sammlungen: {
    planeten: {
      name: "Planeten",
      eintraege: [
        { id: "merkur", name: "Merkur", bild: "🌑", platz: "1.", fakten: ["Merkur ist der Sonne am nächsten."] },
        // ...
      ],
    },
  },

  spiele: [
    { gruppe: "🪐 Die Planeten", typ: "entdecken", titel: "Planeten entdecken", sammlung: "planeten",
      felder: [{ feld: "platz", label: "Platz ab der Sonne" }] },
    { gruppe: "🪐 Die Planeten", typ: "quiz", titel: "Welcher Platz?", sammlung: "planeten",
      frage: "Der wievielte Planet ab der Sonne ist {name}?", antwort: "platz", runden: 8 },
    { gruppe: "🪐 Die Planeten", typ: "memory", titel: "Planeten-Memory", sammlung: "planeten",
      paar: ["name", "platz"], symbolB: "☀️", paare: 6 },
    { gruppe: "🧠 Profi-Wissen", typ: "quiz", titel: "Weltraum-Profi", runden: 10, fragen: [
      { frage: "Welcher Planet ist der größte?", richtig: "Jupiter", falsch: ["Erde", "Mars", "Venus"], bild: "🔭",
        erklaerung: "In Jupiter würde die Erde über 1000-mal hineinpassen." },
    ] },
  ],
});
```

Optionale Felder: `beschreibung` und `symbol` pro Spiel, `runden`, `erklaerung` (Quiz, mit Platzhaltern),
`paarText` (Memory, z. B. `"{b} ist die Hauptstadt von {a}."`), `bildFeld` (Quiz zeigt z. B. eine Flagge),
`kleinesZiel: true` (Eintrag ist auf der Karte winzig → größere Klickfläche, braucht `ort: [lat, lon]`).
