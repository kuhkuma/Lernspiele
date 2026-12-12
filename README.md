# LERNIVERSUM

**Entdecken. Spielen. Verstehen.** – eine browserbasierte Lernabenteuer-Plattform für Kinder (ca. 7–11 Jahre).

- Läuft komplett im Browser, auch offline (PWA). Keine Anmeldung, keine Cloud-Datenbank, kein Tracking, keine Werbung.
- Erste Lernwelt: **„Die große Deutschlandreise"** – 16 Bundesländer, Landeshauptstädte, 9 Nachbarländer, Flaggen, Flüsse, Gebirge, Meere.
- Zweite (Beispiel-)Lernwelt: **„Der kleine Einmaleins-Schatz"** – zeigt, dass dieselbe Architektur auch für Mathe funktioniert.
- Neue Lernwelten entstehen im **Lernstudio** (Elternbereich): Prompt erzeugen → mit einer KI eigener Wahl ein Modul-JSON erzeugen → importieren → automatisch prüfen → Vorschau → freigeben.

## Schnellstart

```bash
npm install
npm run dev          # Entwicklungsserver
npm test             # Unit- und Integrationstests (Vitest)
npm run build        # Produktions-Build nach dist/
npm run preview      # Build lokal ansehen (Port 4173)
npm run test:e2e     # Playwright-Tests (braucht vorher npm run build)
```

## Veröffentlichen (Cloudflare, kostenloser Tarif)

```bash
npx wrangler login
npm run deploy             # Variante A: statische Assets (wrangler.jsonc)
npm run deploy:embedded    # Variante B: Build in ein Worker-Skript eingebettet (wrangler.embedded.jsonc)
```

Beide Varianten nutzen nur Cloudflare Workers im Gratis-Tarif, ohne Datenbank, KV, R2 oder KI. Details: [docs/DECISIONS.md](docs/DECISIONS.md).

## Name ändern

Name, Untertitel, Version und Name des Begleiters stehen zentral in `src/platform/config.ts` (der Seitentitel zusätzlich in `index.html` und im PWA-Manifest in `vite.config.ts`).

## Dokumentation

| Datei | Inhalt |
| --- | --- |
| [docs/PROJECT_STATE.md](docs/PROJECT_STATE.md) | Aktueller Stand, was fertig ist, was fehlt |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Aufbau, Ordner, Datenfluss |
| [docs/GAME_DESIGN.md](docs/GAME_DESIGN.md) | Spielwelt, Spielarten, Belohnungen |
| [docs/LEARNING_DESIGN.md](docs/LEARNING_DESIGN.md) | Lernziele, Lernstand, Wiederholung, Hilfen |
| [docs/MODULE_SCHEMA.md](docs/MODULE_SCHEMA.md) | Modulformat (JSON, Version 1) |
| [docs/MODULE_AUTHORING_GUIDE.md](docs/MODULE_AUTHORING_GUIDE.md) | Eigene Module schreiben |
| [docs/AI_MODULE_GENERATION.md](docs/AI_MODULE_GENERATION.md) | Module mit externer KI erzeugen |
| [docs/CONTENT_SOURCES.md](docs/CONTENT_SOURCES.md) | Quellen und Lizenzen |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Wichtige Entscheidungen |
| [docs/DATA_PRIVACY.md](docs/DATA_PRIVACY.md) | Datenschutz |
| [docs/ACCESSIBILITY.md](docs/ACCESSIBILITY.md) | Barrierefreiheit |
| [docs/TEST_REPORT.md](docs/TEST_REPORT.md) | Testergebnisse |
| [docs/KNOWN_ISSUES.md](docs/KNOWN_ISSUES.md) | Bekannte Probleme |
| [docs/ROADMAP.md](docs/ROADMAP.md) | Nächste Schritte |
| [docs/CHANGELOG.md](docs/CHANGELOG.md) | Änderungen |

## Lizenz der Inhalte

Code: privat (noch keine Lizenz festgelegt). Karten: Natural Earth (gemeinfrei). Illustrationen und Flaggenzeichnungen: selbst erstellt im Projekt. Schriften: Nunito und Fredoka (SIL Open Font License).
