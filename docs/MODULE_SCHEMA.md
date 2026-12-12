# Modulschema (Version 1)

Maßgeblich ist der Code: `src/schemas/module.ts` (Zod). Eine Modul-Datei ist reines JSON, höchstens 3 MB.

## Oberste Ebene

| Feld | Pflicht | Bedeutung |
| --- | --- | --- |
| `format` | ja | immer `"lerniversum-module"` |
| `schemaVersion` | ja | `1` |
| `id`, `version` | ja | z. B. `"tierkinder"`, `"1.0.0"` |
| `title`, `subtitle`, `description`, `subject` | ja (subtitle optional) | Texte, max. 160/800 Zeichen |
| `language` | ja | `"de"` |
| `audience` | ja | `{ ageMin, ageMax, grades: [2,3] }` |
| `estimatedMinutes` | ja | Gesamtdauer |
| `theme` | ja | `{ color: "#RRGGBB", illustration: "<eingebaute ID>" }` |
| `companionIntro` | nein | Begrüßung durch Ole |
| `entities` | ja | Objekte des Themas |
| `objectiveGroups`, `objectiveTemplates`, `objectives` | ja / nein / nein | Lernziele |
| `taskTemplates`, `tasks`, `riddles` | nein | Aufgaben |
| `chapters` | ja | Kapitel mit Abenteuern |
| `rewards` | ja | Sammelstücke, Abzeichen, Stempelarten, Urkunde |
| `passport` | nein | Abschnitte des Entdeckerpasses |
| `maps` | nein | SVG-Karten |
| `sources` | ja (≥ 1) | Quellenangaben (einzige Stelle mit URLs) |
| `license` | ja | `{ content, maps?, author }` |

## Objekte (`entities`)

```json
{ "id": "DE-BY", "kind": "bundesland", "name": "Bayern", "nameWithArticle": "Bayern",
  "attributes": { "capital": "München", "lage": "Süden", "neighbors": ["DE-BW", "DE-HE"] },
  "confusions": { "capital": ["Nürnberg"] },
  "map": { "mapId": "deutschland", "regionId": "DE-BY" },
  "flag": { "layout": "horizontal", "ratio": [3,5], "colors": [{ "name": "Weiß", "hex": "#FFFFFF" }, { "name": "Blau", "hex": "#0066B3" }] },
  "illustration": "castle", "locationHint": "ganz im Südosten",
  "facts": [{ "text": "Bayern ist das größte Bundesland.", "source": "destatis" }] }
```

Flaggen-Layouts: `horizontal`, `vertical` (2–4 Farben), `nordic-cross`, `centered-cross`, `hoist-triangle`.

## Lernziele

- `objectiveGroups`: `{ id, label, masteryVerb?, core? }`
- `objectiveTemplates`: `{ id, group, label: "Hauptstadt von {name}", appliesTo: { kinds: ["bundesland"] } }` → erzeugt `hauptstadt:DE-BY` usw.
- `objectives`: einzelne feste Lernziele `{ id, group, label }`.

## Aufgaben

- **Vorlagen** (`taskTemplates`): `kind` = `choice` | `map` | `text`; `prompt` mit Platzhaltern `{name}`, `{nameWithArticle}`, `{attr.feld}`; `answer` = `entity` | `field` | `same-field` | `boolean` | `fixed-options`; `pool` (Objektarten), `optionsAs` (`text`/`flag`), `media` (`none`/`flag`/`illustration`), `mapId`, `explanation`, `hints` (1–4), optional `story`.
- **Feste Aufgaben** (`tasks`): `choice` (`options`, `correct`) oder `text` (`accepted`), jeweils mit `objective`, `explanation`, `hints`.
- **Rätsel** (`riddles`): `answer`, `pool`, `clues` (1–5) – jeder Hinweis hat eine maschinenprüfbare Bedingung (`eq`, `includes`, `tag`, `kind`). Die Prüfung stellt sicher, dass genau ein Objekt alle Hinweise erfüllt.

## Kapitel und Abenteuer

```json
{ "id": "start", "title": "…", "description": "…", "required": true, "unlockAfter": [],
  "activities": [{ "id": "quiz", "title": "…", "gameType": "multiple-choice", "estimatedMinutes": 4,
                   "config": { "templates": ["hauptstadt-wahl"], "rounds": 8 },
                   "rewards": { "items": ["kompass"], "badges": [], "certificate": false } }] }
```

`config` hängt von der Spielart ab; das Schema jeder Spielart und ein Beispiel stehen in `src/games/definitions.ts`. Das Lernstudio zeigt die gültigen Spielarten im erzeugten Prompt an.

## Karten

`{ id, title, viewBox: "0 0 600 761", projection: { type: "equirectangular", lon0, lat0, kx, ky }, regions: [{ id, name, d, labelPoint?, area? }], background, lines (Flüsse), areas (Gebirge/Seen), seaLabels }`. Pfade nur als SVG-Pfaddaten (`M`, `L`, …), keine Bilder, keine Links.

## Automatische Prüfung (`src/engine/validation.ts`)

Fehler (verhindern den Import): Schemafehler, doppelte IDs, unbekannte Verweise (Objektarten, Objekte, Lernziele, Karten, Quellen, Illustrationen, Aufgaben), HTML/Skript-Code in Texten, Links außerhalb der Quellen, mehrdeutige Aufgaben (gleiche Antwortwerte, doppelte Optionen, alle Optionen richtig), nicht eindeutige Rätsel, zu kleine Auswahl (< 3), fehlende Felder, nicht unterstützte Spielarten, ungültige Spielart-Konfiguration.

Warnungen (Import möglich): keine Quellenverweise bei Fakten, Fragen, die nicht verraten, welches Objekt gemeint ist, u. a.

## Versionierung

`schemaVersion` steigt bei inkompatiblen Änderungen; ältere Versionen werden dann beim Import migriert. Spielstände haben ein eigenes Format (`lerniversum-save`, `src/storage/saveFormat.ts`) mit Migration.
