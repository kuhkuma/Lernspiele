# LERNIVERSUM

**Entdecken. Spielen. Verstehen.** – eine browserbasierte Lernabenteuer-Plattform für Kinder (ca. 7–11 Jahre).

- Läuft komplett im Browser, auch offline (PWA). Keine Anmeldung, keine Cloud-Datenbank, kein Tracking, keine Werbung.
- Erste Lernwelt: **„Die große Deutschlandreise"** – 16 Bundesländer, Landeshauptstädte, 9 Nachbarländer, Flaggen, Flüsse, Gebirge, Meere.
- Zweite (Beispiel-)Lernwelt: **„Der kleine Einmaleins-Schatz"** – zeigt, dass dieselbe Architektur auch für Mathe funktioniert.
- Neue Lernwelten entstehen im **Lernstudio** (Elternbereich): Prompt erzeugen → mit einer KI eigener Wahl ein Modul-JSON erzeugen → importieren → automatisch prüfen → Vorschau → freigeben.

## Schnellstart

```bash
npm ci
npm run dev      # Entwicklungsserver
npm run check    # Build + alle Tests
```

Alles Weitere zu Build, Tests und Veröffentlichung (Cloudflare): [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md).

## Weiterentwickeln mit KI-Agenten

Das Projekt wird abwechselnd mit Claude Code und OpenAI Codex (oder anderen Agenten) weiterentwickelt. Verbindliche Regeln für alle Agenten: **[AGENTS.md](AGENTS.md)**. `CLAUDE.md` verweist nur darauf. Aktueller Stand und Übergabeprotokoll: [docs/PROJECT_STATE.md](docs/PROJECT_STATE.md).

## Dokumentation

| Datei | Inhalt |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Arbeitsregeln für alle Entwicklungsagenten |
| [docs/PROJECT_STATE.md](docs/PROJECT_STATE.md) | Aktueller Stand, Übergabeprotokoll |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Offene Aufgaben |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Bekannte Fehler und Grenzen |
| [docs/DEVELOPMENT.md](docs/DEVELOPMENT.md) | Build, Tests, Veröffentlichung, Cloudflare |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Aufbau, Ordner, Datenfluss, Sicherheit |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Spielwelt, Spielarten, Belohnungen |
| [docs/LEARNING_DESIGN.md](docs/LEARNING_DESIGN.md) | Lernziele, Lernstand, Wiederholung, Hilfen |
| [docs/DESIGN_GUIDELINES.md](docs/DESIGN_GUIDELINES.md) | Farben, Schrift, Ton, Bausteine |
| [docs/SAVE_FORMAT.md](docs/SAVE_FORMAT.md) | Spielstand-Format und Migration |
| [docs/MODULE_SCHEMA.md](docs/MODULE_SCHEMA.md) | Modulformat (JSON, Version 1) |
| [docs/MODULE_AUTHORING_GUIDE.md](docs/MODULE_AUTHORING_GUIDE.md) | Eigene Module schreiben |
| [docs/AI_MODULE_GENERATION.md](docs/AI_MODULE_GENERATION.md) | Module mit externer KI erzeugen |
| [docs/CONTENT_SOURCES.md](docs/CONTENT_SOURCES.md) | Quellen und Lizenzen |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Technische und gestalterische Entscheidungen |
| [docs/DATA_PRIVACY.md](docs/DATA_PRIVACY.md) | Datenschutz |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) | Barrierefreiheit |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Testergebnisse |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Änderungen |

## Name ändern

Zentral in `src/platform/config.ts`; zusätzlich der Seitentitel in `index.html` und das PWA-Manifest in `vite.config.ts`.

## Lizenz der Inhalte

Code: privat (noch keine Lizenz festgelegt). Karten: Natural Earth (gemeinfrei). Illustrationen und Flaggenzeichnungen: im Projekt selbst erstellt. Schriften: Nunito und Fredoka (SIL Open Font License).
