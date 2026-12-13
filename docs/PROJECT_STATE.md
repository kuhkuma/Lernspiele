# Projektstand und Übergabe

**Version 1.0.0 (+ unveröffentlichte Doku-Änderungen) · Branch `claude/eloquent-gauss-4fxw3k` · Repository `kuhkuma/lernspiele`**

Diese Datei ist der Einstieg für jeden Agenten nach `AGENTS.md`. Sie wird am Ende jeder Arbeitssitzung aktualisiert.

## Stand der Bereiche

| Bereich | Stand | Wichtigste Dateien |
| --- | --- | --- |
| Plattform (Profile, Start, Lernwelten, Router, Offline, Speichern, Export/Import) | fertig | `src/app`, `src/platform`, `src/storage` |
| Lern-Engine (Lernziele, Wiederholung, Status, Hilfekette, Verwechslungen) | fertig, Unit-Tests | `src/engine` |
| Modulformat v1, Modulprüfung, Spielarten-Registry (14 Spielarten) | fertig, Unit-Tests | `src/schemas`, `src/engine/validation.ts`, `src/games` |
| Lernwelt „Die große Deutschlandreise" (10 Kapitel, 28 Abenteuer, 37 Objekte) | fertig, E2E-Tests | `src/modules/germany` |
| Mathe-Beispielmodul (2 Kapitel, 9 Abenteuer, 8 Spielarten) | fertig | `src/modules/demo-math` |
| Entdeckerpass, Hütte, Abzeichen, Urkunde | fertig | `src/features/passport`, `src/features/collection` |
| Tagesmission, Wiederholen, Übungsaufträge, Lernzeit mit Pausenhinweis | fertig | `src/features/play`, `src/features/home` |
| Elternbereich mit optionalem PIN | fertig | `src/features/parent` |
| Lernstudio Modus A (Prompt → externe KI → Import → Prüfung → Vorschau → Freigabe) | fertig | `src/features/studio` |
| Modus B (direkte KI-Anbindung) | nur Schnittstelle, bewusst inaktiv (R-11) | `src/services/ai/provider.ts` |
| Vorlesen, Klänge, Musik (optional), Barrierefreiheits-Einstellungen | fertig | `src/services`, `src/features/settings` |
| Responsives Layout (Handy bis Desktop) | fertig, automatisch geprüft | `src/styles/global.css`, `e2e/responsive.spec.ts` |
| Veröffentlichung Cloudflare Workers (Gratis) | online, Variante B (eingebettet) | `wrangler*.jsonc`, `scripts/build-worker.mjs` |
| Übergabe an mehrere KI-Agenten | fertig | `AGENTS.md`, `CLAUDE.md`, `docs/` |

Prüfstand: siehe `docs/TEST_REPORT.md`. Offene Aufgaben: `docs/ROADMAP.md`. Bekannte Fehler: `docs/KNOWN_ISSUES.md`.

Öffentliche Adresse: die workers.dev-Adresse des Workers `lerniversum` im Cloudflare-Konto des Projektinhabers (steht bewusst nicht im Repository, siehe K-08).

## Übergabeprotokoll

Neueste Einträge oben. Format: Datum · Agent · Auftrag · Ergebnis · Tests · Offen/Hinweise.

### 13.12.2026 · Claude Code · Vorbereitung für abwechselnde Arbeit mit Claude Code und OpenAI Codex

- Ergebnis: `AGENTS.md` als einzige verbindliche Regelquelle angelegt (es gab vorher keine `CLAUDE.md`; die neue `CLAUDE.md` verweist nur auf `AGENTS.md`). Neue Doku: `DEVELOPMENT.md`, `DESIGN_GUIDELINES.md`, `SAVE_FORMAT.md`. Übrige Doku aktualisiert, Aufgaben/Fehler mit IDs versehen. Spielstand-Kompatibilitätstest mit eingefrorenen Spielständen v1/v2 ergänzt. `npm run check` eingeführt.
- Spielfunktionen: unverändert (nur Doku, Tests, `package.json`-Skript).
- Tests: `npm run check` grün – 84/84 Unit-Tests (6 Dateien), 25/25 E2E-Tests; `npm audit --omit=dev` 0 Schwachstellen. Keine neue Veröffentlichung nötig (ausgelieferter Code unverändert).
- Hinweise für den Nächsten: R-01 bis R-04 brauchen teils den Menschen (Gerätetest, Cloudflare-Konto). Für technische Arbeit eignen sich R-05, R-06, R-13 gut als Einstieg.

### 12.12.2026 · Claude Code · Neuentwicklung LERNIVERSUM 1.0.0

- Ergebnis: komplette Plattform, Lernwelt Deutschland, Mathe-Beispiel, Lernstudio, Elternbereich, 16 Dokumente, Veröffentlichung auf Cloudflare (eingebettete Variante, da der Asset-Upload in der Cloud-Umgebung scheiterte, K-06).
- Tests: 79/79 Unit, 25/25 E2E.
- Hinweise: Nicht auf echten Geräten getestet (K-13).
