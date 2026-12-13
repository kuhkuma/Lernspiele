# AGENTS.md – Verbindliche Regeln für KI-Entwicklungsagenten

Diese Datei gilt für **jeden** Agenten, der an LERNIVERSUM arbeitet (Claude Code, OpenAI Codex und andere). Sie ist die **einzige Quelle für Arbeitsregeln**. `CLAUDE.md` verweist nur hierher. Fakten über das Projekt stehen in `docs/` – diese Datei sagt, wo, und wie gearbeitet wird.

Bei Widerspruch gilt: ausdrückliche Anweisung des Menschen im aktuellen Auftrag > diese Datei > übrige Dokumentation > Gewohnheiten des Agenten.

---

## 1. Projekt in 30 Sekunden

LERNIVERSUM („Entdecken. Spielen. Verstehen.") ist eine browserbasierte, offline-fähige Lernabenteuer-Plattform für Kinder von etwa 7–11 Jahren. Reine Browser-App ohne eigenen Server: React + TypeScript + Vite, Daten nur in IndexedDB, Auslieferung als statische Dateien über Cloudflare Workers (Gratis-Tarif). Lerninhalte sind deklarative JSON-Module, die per Zod geprüft werden. Erste Lernwelt: „Die große Deutschlandreise". Zweite: Mathe-Beispielmodul. Neue Lernwelten entstehen über das Lernstudio (Prompt für eine externe KI → Import → Prüfung → Freigabe durch Erwachsene).

Sprache des Projekts: **Deutsch** (Oberfläche, Kommentare, Dokumentation, Commit-Nachrichten). Bezeichner im Code: Englisch, wo schon üblich; Inhalts-IDs dürfen deutsch sein (`zugreise`, `hauptstadt`).

## 2. Erst lesen, dann arbeiten

Ein neuer Agent liest in dieser Reihenfolge:

1. **diese Datei** (Regeln)
2. `docs/PROJECT_STATE.md` – aktueller Stand und **Übergabeprotokoll** (was zuletzt geschah, was offen ist)
3. `docs/ROADMAP.md` – offene Aufgaben mit IDs
4. `docs/KNOWN_ISSUES.md` – bekannte Fehler und Grenzen
5. je nach Aufgabe:

| Thema | Datei |
| --- | --- |
| Aufbau, Ordner, Datenfluss, Sicherheit | `docs/ARCHITECTURE.md` |
| Build, Tests, Veröffentlichung, Cloudflare | `docs/DEVELOPMENT.md` |
| Spielwelt, Spielarten, Belohnungen | `docs/GAME_DESIGN.md` |
| Lernlogik, Wiederholung, Hilfen | `docs/LEARNING_DESIGN.md` |
| Gestaltung (Farben, Schrift, Ton, Komponenten) | `docs/DESIGN_GUIDELINES.md` |
| Spielstand-Format und Migration | `docs/SAVE_FORMAT.md` |
| Modulformat | `docs/MODULE_SCHEMA.md`, `docs/MODULE_AUTHORING_GUIDE.md`, `docs/AI_MODULE_GENERATION.md` |
| Bisherige Entscheidungen | `docs/DECISIONS.md` |
| Datenschutz, Barrierefreiheit, Quellen | `docs/DATA_PRIVACY.md`, `docs/ACCESSIBILITY.md`, `docs/CONTENT_SOURCES.md` |
| Testergebnisse, Änderungen | `docs/TEST_REPORT.md`, `docs/CHANGELOG.md` |

Frühere Chatverläufe sind **nicht** nötig und gelten nicht als Quelle. Was nicht im Repository steht, gilt als unbekannt.

## 3. Befehle

| Zweck | Befehl |
| --- | --- |
| Abhängigkeiten installieren | `npm ci` |
| Entwicklungsserver | `npm run dev` |
| Typprüfung | `npm run typecheck` |
| Unit-/Integrationstests | `npm test` |
| Produktions-Build (inkl. Modul-Export und Typprüfung) | `npm run build` |
| E2E-Tests (braucht vorher `npm run build`) | `npm run test:e2e` |
| **Alles prüfen (Pflicht vor jedem Commit)** | `npm run check` |
| Veröffentlichen | siehe `docs/DEVELOPMENT.md` – nur auf ausdrücklichen Auftrag |

Details, Voraussetzungen und Fehlerbehebung: `docs/DEVELOPMENT.md`.

## 4. Unverrückbare Grenzen (nie ohne ausdrückliche Zustimmung des Menschen ändern)

- **Keine** Anmeldung, Cloud-Datenbank, Server-Speicherung von Lerndaten, Tracking, Analyse-Dienste, Werbung, In-App-Käufe, Chats, Bestenlisten, öffentliche Profile.
- **Keine** Abfrage von Nachname, Geburtsdatum, Adresse, Schule, E-Mail, Fotos, Standort. Keine Kamera-/Mikrofonberechtigung.
- **Keine** externen Netzwerkzugriffe zur Laufzeit (die CSP erlaubt nur `'self'`), keine Schriften/Skripte von CDNs, keine anklickbaren externen Links im Spielbereich.
- **Keine** KI-Aufrufe durch die App für Kinder; keine vorgetäuschte KI-Funktion.
- **Keine** Ausführung importierter Inhalte: kein `eval`, kein `new Function`, kein `innerHTML`/`dangerouslySetInnerHTML`, keine fremden Bilder oder HTML.
- **Keine** API-Schlüssel, Tokens, Konto-IDs oder Passwörter im Repository, im Bundle oder in Konfigurationsdateien.
- **Keine** echten Namen von Kindern oder persönlichen Lernstände im Code, in Tests, Beispieldaten oder Screenshots im Repository. Tests nutzen erfundene Namen („Testkind", „Mira", „Beispielkind").
- **Keine** kostenpflichtigen Dienste (auch keine kostenpflichtigen Cloudflare-Produkte, KV, R2, D1, Workers AI) ohne ausdrückliche Genehmigung.
- **Keine** manipulativen Spielmechaniken (Zeitdruck als Standard, Glücksspiel-Elemente, Serien-Zwang, Verlustangst, Benachrichtigungen).
- **Keine** fachlich falschen Inhalte. Geografische und mathematische Fakten nur mit Quelle (`docs/CONTENT_SOURCES.md`).

## 5. Regeln zur Codequalität

1. TypeScript strict bleibt aktiv (inkl. `noUncheckedIndexedAccess`, `noUnusedLocals`). Kein `any` ohne Begründungskommentar, kein `@ts-ignore`; `@ts-expect-error` nur mit Begründung.
2. Lernlogik gehört in `src/engine` als reine, testbare Funktionen ohne React. Oberflächenlogik gehört nicht in die Engine.
3. Externe Daten (Module, Spielstände, Importe) werden **immer** über die Zod-Schemas gelesen, nie per Typzusicherung.
4. Neue Spielart = Schema + Beschreibung + Beispielkonfiguration in `src/games/definitions.ts` **und** Komponente in `src/games/registry.tsx`. Die Registry-Tests prüfen die Beispielkonfiguration.
5. Inhalte (Texte, Fakten) gehören in Module (`src/modules/...`), nicht in Komponenten. Plattform-Texte dürfen in Komponenten stehen.
6. Farben, Abstände, Radien nur über die CSS-Variablen aus `src/styles/global.css` (siehe `docs/DESIGN_GUIDELINES.md`).
7. Jede Ziehen-Interaktion braucht eine gleichwertige Alternative per Antippen/Tastatur. Interaktive Elemente brauchen eine zugängliche Beschriftung.
8. Keine neuen Abhängigkeiten ohne Notwendigkeit. Wenn doch: Begründung in `docs/DECISIONS.md`, Lizenz prüfen, `npm audit --omit=dev` muss 0 Schwachstellen bleiben.
9. Kleine, nachvollziehbare Änderungen. Kein großflächiges Umformatieren oder Umbenennen nebenbei.
10. Der App-Name wird nur in `src/platform/config.ts` (plus `index.html`-Titel und PWA-Manifest in `vite.config.ts`) gepflegt.
11. Keine toten Knöpfe, keine Platzhalter („kommt bald"), keine auskommentierten Codeblöcke.

## 6. Spielstände: Abwärtskompatibilität (verbindlich)

Kinder verlieren nie ihren Fortschritt. Details: `docs/SAVE_FORMAT.md`.

1. Jeder Spielstand, den eine frühere Version gespeichert oder exportiert hat, muss weiterhin geladen werden.
2. Änderungen am gespeicherten Datenmodell (`src/platform/types.ts`, `src/storage/saveFormat.ts`):
   - **Neues optionales Feld mit Standardwert** im Zod-Schema → keine neue Version nötig.
   - **Umbenennen, Entfernen, Umdeuten oder Umstrukturieren** eines Feldes → `SAVE_VERSION` erhöhen, Migration in `MIGRATIONS` als reine Funktion ergänzen, neue eingefrorene Datei `src/tests/fixtures/save-v<neu>.json` anlegen.
3. Die Dateien in `src/tests/fixtures/save-v*.json` werden **nie verändert oder gelöscht**. `src/tests/save-compat.test.ts` muss grün bleiben.
4. IDs in eingebauten Modulen (Objekte, Lernziele, Abenteuer, Sammelstücke, Abzeichen) sind Teil des Spielstands. Sie werden nicht umbenannt oder gelöscht. Ist es unvermeidbar: Migration schreiben, die alte IDs umschreibt.
5. Der IndexedDB-Name (`lerniversum`), Store (`kv`) und Schlüssel (`app`) bleiben gleich.
6. Exporte enthalten nie den Eltern-PIN.
7. Das Modulformat (`schemaVersion`) folgt denselben Regeln: ältere Module bleiben importierbar.

## 7. Tests (verbindlich)

1. Vor **jedem** Commit: `npm run check` vollständig grün (Typprüfung, Build, Unit-Tests, E2E-Tests). Ist das in der Umgebung unmöglich (z. B. kein Browser), wird das im Commit und im Übergabeprotokoll ausdrücklich vermerkt – nie stillschweigend weglassen.
2. Neue Logik in `src/engine` oder `src/storage` → Unit-Tests in `src/tests`.
3. Neue oder geänderte Bildschirme/Spielabläufe → E2E-Test in `e2e/` (Tablet quer ist Hauptgerät; Responsiv-Tests für Handy/Tablet hoch/Desktop).
4. Behobener Fehler → Test, der den Fehler vorher gezeigt hätte.
5. Tests werden nie abgeschwächt, übersprungen (`.skip`, `.only`) oder gelöscht, um grün zu werden. Ist ein Test fachlich falsch, wird das begründet.
6. E2E-Tests prüfen, dass keine Konsolenfehler auftreten – das bleibt so.
7. Inhaltsänderungen an der Deutschland-Lernwelt müssen `src/tests/germany-content.test.ts` bestehen (16 Länder, 9 Nachbarn, korrekte Hauptstädte usw.).
8. Testergebnisse werden ehrlich berichtet: echte Zahlen in `docs/TEST_REPORT.md`, keine geschönten Aussagen.

## 8. Dokumentationspflege (verbindlich)

Jede Änderung, die eines dieser Dinge betrifft, aktualisiert im **selben Commit** die passende Datei:

| Änderung | Datei |
| --- | --- |
| Neue/geänderte Funktion, Fehlerbehebung | `docs/CHANGELOG.md` (Abschnitt „Unveröffentlicht") |
| Architektur, Ordner, Datenfluss | `docs/ARCHITECTURE.md` |
| Build-, Test-, Deploy-Ablauf | `docs/DEVELOPMENT.md` |
| Spielart, Kapitel, Belohnung | `docs/GAME_DESIGN.md` |
| Lernlogik | `docs/LEARNING_DESIGN.md` |
| Gestaltung | `docs/DESIGN_GUIDELINES.md` |
| Spielstand-Format | `docs/SAVE_FORMAT.md` |
| Modulformat | `docs/MODULE_SCHEMA.md` |
| Grundsätzliche Entscheidung | `docs/DECISIONS.md` (neue Zeile, alte nie löschen – ggf. als „ersetzt durch #n" markieren) |
| Neuer bekannter Fehler / behobener Fehler | `docs/KNOWN_ISSUES.md` |
| Aufgabe erledigt / neu erkannt | `docs/ROADMAP.md` |
| Testlauf | `docs/TEST_REPORT.md` |

Am Ende **jeder Arbeitssitzung** aktualisiert der Agent `docs/PROJECT_STATE.md`: Stand-Tabelle und einen neuen Eintrag im Übergabeprotokoll (Datum, Agent, was getan wurde, Testergebnis, was offen ist, Hinweise für den Nächsten).

Grundsätze: Jede Information steht an genau **einer** Stelle; andere Dateien verlinken. Dokumentation beschreibt den tatsächlichen Code – Aussagen werden vor dem Schreiben im Code geprüft. Dokumentation ist auf Deutsch, kurz und konkret.

## 9. Git-Arbeitsweise

- Repository: `kuhkuma/lernspiele` auf GitHub. Aktueller Entwicklungsbranch: `claude/eloquent-gauss-4fxw3k` (enthält den gesamten Stand; es gibt noch keinen `main`). Der Mensch entscheidet, wann gemergt wird.
- Agenten arbeiten auf dem Branch, den der Mensch nennt. Ohne Vorgabe: vom aktuellen Entwicklungsbranch einen eigenen Branch anlegen (`claude/<thema>` bzw. `codex/<thema>`).
- Vor Arbeitsbeginn: `git fetch` und den neuesten Stand des Branches holen – der andere Agent hat vielleicht weitergearbeitet. Bei Konflikten: zusammenführen (merge), nie fremde Arbeit per Force-Push überschreiben.
- Commit-Nachrichten auf Deutsch, erste Zeile ≤ 72 Zeichen, beschreibt das *Was*; Text darunter das *Warum*. Keine Modellnamen oder Kontodaten in Commits.
- Keine generierten Ordner committen (`dist`, `.worker`, `test-results`, `*.tsbuildinfo`, `node_modules`). `public/modules/*.json` wird vom Build erzeugt **und** versioniert (importierbare Beispiele) – nach Inhaltsänderungen mitcommitten.
- Pull Requests nur auf Wunsch des Menschen.

## 10. Veröffentlichung

Nur auf ausdrücklichen Auftrag. Ablauf, beide Varianten und Fehlerbehebung: `docs/DEVELOPMENT.md` → „Veröffentlichung". Vor jeder Veröffentlichung muss `npm run check` grün sein.

## 11. Definition of Done

Eine Aufgabe ist erst fertig, wenn:

- [ ] die Funktion vollständig bedienbar ist (Touch, Maus, Tastatur), ohne Platzhalter
- [ ] bestehende Spielfunktionen unverändert funktionieren (E2E grün)
- [ ] alte Spielstände laden (Abschnitt 6)
- [ ] `npm run check` grün ist
- [ ] keine Grenze aus Abschnitt 4 verletzt ist
- [ ] die Dokumentation nach Abschnitt 8 aktualisiert ist, inkl. Übergabeprotokoll
- [ ] die Änderungen committet und gepusht sind

## 12. Umgang mit Unklarheiten

- Kleine Entscheidungen selbst treffen, kurz in `docs/DECISIONS.md` begründen und weiterarbeiten.
- Rückfrage beim Menschen nur, wenn eine Grenze aus Abschnitt 4 berührt ist, Kosten entstehen, Daten verloren gehen könnten oder der Auftrag mehrdeutig ist.
- Unsicher, ob etwas schon existiert? Im Code suchen, bevor Neues gebaut wird.
