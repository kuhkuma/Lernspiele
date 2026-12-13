# Spielstand-Format

Die verbindlichen Regeln zur Abwärtskompatibilität stehen in `AGENTS.md`, Abschnitt 6. Hier steht, wie das Format aufgebaut ist.

## Speicherort

IndexedDB-Datenbank `lerniversum`, Object-Store `kv`, Schlüssel `app` (`src/storage/idb.ts`, `src/platform/store.ts`). Ohne IndexedDB (z. B. manche private Modi) bleibt der Stand nur im Arbeitsspeicher.

Gespeichert wird gebündelt 120 ms nach einer Änderung; neue/gelöschte Profile, PIN, Module und Importe sofort; zusätzlich bei `pagehide` und wenn die Seite unsichtbar wird.

## Aufbau (Version 2, aktuell)

Code: `src/storage/saveFormat.ts` (Zod-Schemas, Migration), Typen: `src/platform/types.ts`.

```text
{
  format: "lerniversum-save",
  version: 2,
  savedAt: <ms>,
  activeProfileId: string | null,
  parentPin: { salt, hash } | null,        // nur im Gerätespeicher, nie im Export
  importedModules: [{ module, status: "valid" | "approved", importedAt, approvedAt? }],
  profiles: [{
    id, name, avatar, grade, ageGroup, createdAt,
    settings: { speech, speechRate, sfx, music, reducedMotion, largeText, accessibleColors, difficulty, showMapLabels, dailyMinutes },
    progress: { <modulId>: {
      objectives: { <lernzielId>: { seenAt?, attempts, independent, assisted, wrong, box, due, lastAt?, mechanics[], lastMechanic?, history[] } },
      activities: { <abenteuerId>: { completedAt?, plays, bestStars } },
      journeys:   { <abenteuerId>: { index, visited[] } },
      lastActivityId?
    } },
    rewards: { stamps: ["<modulId>/<objektId>"], items: ["<modulId>/<itemId>"], badges[], certificates: [{ moduleId, at }] },
    hut: (string | null)[12],
    sessions: [{ date: "JJJJ-MM-TT", seconds, tasks, independent, missions }],
    confusions: [{ moduleId, objectiveId, chosen, at }],
    customMissions: [{ id, moduleId, title, objectiveIds[], minutes, createdAt }],
    unlockedModules: []
  }]
}
```

Fehlende Felder werden beim Laden mit Standardwerten ergänzt (Zod `.default`). Lernziel-IDs haben die Form `<vorlage>:<objektId>`, z. B. `hauptstadt:DE-BY`.

## Versionen

| Version | Änderung | Migration |
| --- | --- | --- |
| 1 | frühe Testversion: Stempel hießen `rewards.stempel`, keine Urkunden/Hütte/Sitzungen/Musik | `MIGRATIONS[1]` benennt `stempel` → `stamps` um, ergänzt `certificates` |
| 2 | aktuelles Format | – |

## Export und Import

- Export (Elternbereich → Daten): gesamtes Gerät oder ein Profil, Datei `lerniversum-*.json`, Format wie oben **ohne** `parentPin` (`exportFile`).
- Import: `parseSave` – lehnt fremde Dateien und Dateien aus neueren Versionen mit verständlicher Meldung ab, migriert ältere. Profile mit gleicher ID werden ersetzt, andere bleiben; eingebaute Module werden nie überschrieben.

## Eine neue Version einführen (Ablauf)

1. Schema in `saveFormat.ts` und Typen in `types.ts` anpassen.
2. `SAVE_VERSION` um 1 erhöhen.
3. `MIGRATIONS[<alte Version>]` als reine Funktion ergänzen, die einen Stand der alten Version in die neue überführt und `version` setzt.
4. Aus einem echten (erfundenen!) Testprofil eine Datei `src/tests/fixtures/save-v<neu>.json` erzeugen und einchecken. Alte Fixture-Dateien bleiben unverändert.
5. `src/tests/save-compat.test.ts` um eine Prüfung der neuen Felder ergänzen.
6. Diese Datei (Tabelle „Versionen") und `docs/CHANGELOG.md` aktualisieren.
