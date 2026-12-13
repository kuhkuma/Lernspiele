# Änderungen

Neue Einträge kommen unter „Unveröffentlicht"; bei einer Veröffentlichung wird daraus eine Versionsnummer (auch in `package.json` und `src/platform/config.ts`).

## Unveröffentlicht

Keine Änderungen an Spielfunktionen.

- Übergabe an mehrere KI-Agenten: `AGENTS.md` (verbindliche Regeln für Claude Code, OpenAI Codex u. a.), `CLAUDE.md` verweist darauf.
- Neue Dokumente: `docs/DEVELOPMENT.md` (Build, Tests, Cloudflare), `docs/DESIGN_GUIDELINES.md`, `docs/SAVE_FORMAT.md`; Übergabeprotokoll in `docs/PROJECT_STATE.md`; feste IDs für Aufgaben (`R-…`) und bekannte Fehler (`K-…`).
- Spielstand-Kompatibilitätstest mit eingefrorenen Spielständen je Version (`src/tests/save-compat.test.ts`, `src/tests/fixtures/`).
- Neuer Befehl `npm run check` (Build + Unit-Tests + E2E-Tests).

## 1.0.0 – 12.12.2026

Erste vollständige Version von LERNIVERSUM (Neustart; die frühere einfache Deutschland-App wurde ersetzt).

- Plattform: Profile ohne persönliche Daten, Startbildschirm, Lernwelten, Kapitelweg, Hash-Router, Offline-PWA, IndexedDB-Speicher mit Versionierung und Migration.
- Lern-Engine: Lernziele aus Vorlagen, Leitner-Wiederholung (1/3/7/14/30 Tage), Status bis „sicher beherrscht", Hilfekette, Verwechslungen, Tagesmission, Wiederholen, Übungsaufträge.
- 14 Spielarten, Entdeckerzug, Puzzle mit Magnet, Flaggenlabor mit barrierearmen Mustern, Detektiv mit geprüft eindeutigen Rätseln, Missionen.
- Lernwelt „Die große Deutschlandreise" (37 Objekte, 10 Kapitel, 28 Abenteuer) und Beispielmodul „Der kleine Einmaleins-Schatz".
- Entdeckerpass (16 + 9 Stempel), Entdeckerhütte, Abzeichen, druckbare Urkunde.
- Elternbereich: Lernzeit, Lernstand, Verwechslungen, Empfehlungen, Übungsaufträge, Einstellungen pro Kind, Export/Import, PIN.
- Lernstudio: Prompt-Generator, Import mit Prüfung, Vorschau, Freigabe.
- Vorlesen, Klänge, optionale Musik, große Schrift, weniger Bewegung, Farbmuster.
- Tests: 79 Unit-/Integrationstests, 25 E2E-Tests auf vier Bildschirmgrößen.
- Veröffentlichung auf Cloudflare Workers (Gratis-Tarif).

Im Abschluss behoben: Speichern bei schnellem Neuladen, neu gemischte Zuordnen-Runden, Puzzle-Layout im Querformat, abgeschnittene Karten, Klick nach Ziehen.
