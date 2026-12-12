# Architektur

## Überblick

Reine Browser-App (Single Page Application). Kein eigener Server, keine Datenbank im Netz. Alle Daten liegen in IndexedDB im Browser des Kindes. Cloudflare liefert nur statische Dateien aus.

```
Browser
 ├─ React-Oberfläche (src/features, src/games, src/components)
 ├─ Zustand-Store (src/platform/store.ts)  ──►  IndexedDB (src/storage)
 ├─ Lern-Engine (src/engine) – reine Funktionen, ohne UI, gut testbar
 ├─ Module (src/modules) – deklarative JSON-Daten, per Zod geprüft
 └─ Service Worker (vite-plugin-pwa) – Offline-Cache
```

## Technik

TypeScript (strict), React 19, Vite, Zustand, Zod, IndexedDB (eigene kleine Hülle), SVG-Karten, Vitest, Playwright, vite-plugin-pwa, Cloudflare Workers (statisch).

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `src/app` | Start, Hash-Router (`#/home`, `#/welt/:id`, `#/spiel/:modul/:abenteuer`, `#/eltern/...`) |
| `src/platform` | Zentrale Konfiguration (Name), Store, Typen |
| `src/schemas` | Zod-Schema des Lernmodul-Formats |
| `src/engine` | Laufzeit (`runtime.ts`), Aufgabenerzeugung (`tasks.ts`, `activity.ts`), Rätsel, Bewertung, Lernstand (`adaptive/`), Freischaltung (`progression/`), Belohnungen (`rewards/`), Modulprüfung (`validation.ts`) |
| `src/games` | Spielarten-Registry (`definitions.ts` mit Konfig-Schemas, `registry.tsx` mit Komponenten) und die 14 Spielarten |
| `src/components` | Karte (`MapView`), Aufgabenansicht (`TaskView`), Flaggen, Begleiter Ole, Vorlesen |
| `src/features` | Bildschirme: Profile, Start, Lernwelt, Spielen, Üben, Pass, Hütte, Einstellungen, Elternbereich, Lernstudio |
| `src/services` | Sprachausgabe (Web Speech API), Klänge (Web Audio, selbst erzeugt), KI-Schnittstelle (nur Abstraktion) |
| `src/storage` | IndexedDB, Spielstand-Format mit Versionsnummer und Migration |
| `src/modules` | Eingebaute Lernwelt Deutschland (`content.json`, `maps.json`) und Beispielmodul Mathe |
| `scripts` | Kartenerzeugung aus Natural Earth, Modul-Export, Worker-Einbettung |
| `e2e` | Playwright-Tests |

## Module und Spielarten

- Ein **Lernmodul** ist reines JSON (siehe MODULE_SCHEMA.md). Es enthält Objekte (z. B. Bundesländer), Lernziele, Aufgabenvorlagen, feste Aufgaben, Rätsel, Kapitel mit Abenteuern, Belohnungen, Karten und Quellen.
- Jedes **Abenteuer** nennt eine Spielart (`gameType`) und eine Konfiguration. Die Registry prüft die Konfiguration mit dem Zod-Schema der Spielart und meldet, auf welche Aufgaben/Objekte/Karten sie verweist. So erkennt die Modulprüfung fehlende Verweise, bevor ein Kind das Modul sieht.
- Neue Spielart: Schema + Beschreibung in `src/games/definitions.ts`, Komponente in `src/games/registry.tsx` eintragen.

## Datenfluss beim Spielen

1. `PlayActivity` lädt Modul und Abenteuer, prüft die Konfiguration (einmal pro Abenteuer, zwischengespeichert).
2. Die Spielart erzeugt Aufgaben über die Engine (`activityTasks`, `pickEntities`) – bevorzugt neue und schwache Lernziele.
3. Jede Antwort wird als `Outcome` (richtig, erster Versuch, Hilfen, Mechanik, Verwechslung) an den Store gemeldet.
4. Der Store aktualisiert den Lernstand je Lernziel (`applyOutcome`), Statistik, Lernzeit und Belohnungen.
5. Speichern: Änderungen werden gebündelt (120 ms), wichtige Änderungen (Profil, PIN, Module, Import) sofort in IndexedDB geschrieben; zusätzlich beim Verlassen der Seite.

## Sicherheit

- Module werden nie als Code ausgeführt: nur JSON, Zod-geprüft; Texte werden auf HTML/Skripte/Links geprüft, React escaped alle Ausgaben, kein `innerHTML`.
- Illustrationen nur aus einem festen Satz eingebauter SVGs (IDs); Karten nur als SVG-Pfaddaten (Regex-geprüft).
- Content-Security-Policy im `index.html` (`script-src 'self'`, `connect-src 'self'`, `frame-src 'none'`).
- Keine API-Schlüssel im Code. Eine echte KI-Anbindung (Modus B) ist nur als Schnittstelle vorbereitet (`src/services/ai/provider.ts`) und müsste über einen eigenen Server mit Secret laufen.
