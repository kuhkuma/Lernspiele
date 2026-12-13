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

TypeScript (strict), React 19, Vite, Zustand, Zod, IndexedDB (eigene kleine Hülle), SVG-Karten, Vitest, Playwright, vite-plugin-pwa, Cloudflare Workers (statisch). Versionen und Werkzeuge: `docs/DEVELOPMENT.md`.

## Ordner

| Ordner | Inhalt |
| --- | --- |
| `src/app` | Start (`App.tsx`: Bildschirmwahl, Lernzeit-Zähler), Hash-Router (`router.ts`) |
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
| `src/tests` | Vitest-Tests, `fixtures/` mit eingefrorenen Spielständen |
| `e2e` | Playwright-Tests |
| `public` | App-Symbole, `modules/*.json` (vom Build exportierte, importierbare Module) |

## Routen (`src/app/router.ts`)

| Adresse | Bildschirm |
| --- | --- |
| `#/` | Profilauswahl |
| `#/profil/neu`, `#/profil/:id` | Profil anlegen/bearbeiten |
| `#/home` | Startseite des Kindes (Weiterspielen, Tagesmission, Lernwelten) |
| `#/welt/:modul` | Lernwelt mit Kapitelweg |
| `#/spiel/:modul/:abenteuer` | Abenteuer spielen |
| `#/ueben/heute`, `#/ueben/wiederholen`, `#/ueben/auftrag/:id` | Tagesmission, Wiederholung, Übungsauftrag |
| `#/pass`, `#/huette`, `#/urkunde/:modul` | Entdeckerpass, Hütte, Urkunde |
| `#/einstellungen` | Einstellungen des Kindes |
| `#/eltern[/:tab]`, `#/eltern/studio` | Elternbereich (Tabs: ueberblick, auftraege, einstellungen, profile, daten), Lernstudio |
| `#/quellen/:modul`, `#/info` | Quellen, Datenschutz-Info |

Unbekannte Adressen führen zum Start.

## Module und Spielarten

- Ein **Lernmodul** ist reines JSON (siehe MODULE_SCHEMA.md). Es enthält Objekte (z. B. Bundesländer), Lernziele, Aufgabenvorlagen, feste Aufgaben, Rätsel, Kapitel mit Abenteuern, Belohnungen, Karten und Quellen.
- Jedes **Abenteuer** nennt eine Spielart (`gameType`) und eine Konfiguration. Die Registry prüft die Konfiguration mit dem Zod-Schema der Spielart und meldet, auf welche Aufgaben/Objekte/Karten sie verweist. So erkennt die Modulprüfung fehlende Verweise, bevor ein Kind das Modul sieht.
- Neue Spielart: Schema + Beschreibung + Beispielkonfiguration in `src/games/definitions.ts`, Komponente in `src/games/registry.tsx` eintragen.
- Eingebaute Module: `src/modules/registry.ts` (`BUILTIN_RAW` = Deutschland). Das Mathe-Modul (`SAMPLE_RAW`) wird beim ersten Start und nach dem Zurücksetzen über die normale Import-Pipeline geprüft und als freigegeben installiert.

## Datenfluss beim Spielen

1. `PlayActivity` lädt Modul und Abenteuer, prüft die Konfiguration (einmal pro Abenteuer, zwischengespeichert).
2. Die Spielart erzeugt Aufgaben über die Engine (`activityTasks`, `pickEntities`) – bevorzugt neue und schwache Lernziele.
3. Jede Antwort wird als `Outcome` (richtig, erster Versuch, Hilfen, Mechanik, Verwechslung) an den Store gemeldet.
4. Der Store aktualisiert den Lernstand je Lernziel (`applyOutcome`), Statistik, Lernzeit und Belohnungen.
5. Speichern in IndexedDB – Zeitpunkte, Format und Migration: `docs/SAVE_FORMAT.md`.

Lernzeit: `App.tsx` zählt alle 15 s weiter, wenn die Seite sichtbar ist und es in den letzten 90 s eine Eingabe gab.

Elternbereich: Mit PIN erscheint die PIN-Abfrage, ohne PIN eine Rechenaufgabe. Die Freischaltung gilt bis zum Neuladen der Seite.

## Sicherheit

- Module werden nie als Code ausgeführt: nur JSON, Zod-geprüft; Texte werden auf HTML/Skripte/Links geprüft, React escaped alle Ausgaben, kein `innerHTML`.
- Illustrationen nur aus einem festen Satz eingebauter SVGs (IDs); Karten nur als SVG-Pfaddaten (Regex-geprüft).
- Content-Security-Policy im `index.html` (`script-src 'self'`, `connect-src 'self'`, `frame-src 'none'`).
- Keine API-Schlüssel im Code. Eine echte KI-Anbindung (Modus B) ist nur als Schnittstelle vorbereitet (`src/services/ai/provider.ts`) und müsste über einen eigenen Server mit Secret laufen.
