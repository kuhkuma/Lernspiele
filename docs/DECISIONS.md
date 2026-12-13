# Entscheidungen

| # | Entscheidung | Begründung |
| --- | --- | --- |
| 1 | Reine Browser-App, Daten nur in IndexedDB | Datenschutz, keine Serverkosten, offline nutzbar. Nachteil: Daten pro Gerät – Ausgleich über Export/Import. |
| 2 | Hash-Router statt History-API | Funktioniert auf jedem statischen Host und offline ohne Server-Regeln. |
| 3 | Module als deklaratives JSON + Zod | Import fremder Inhalte ohne Codeausführung; verständliche Fehlermeldungen. |
| 4 | Aufgabenvorlagen statt Einzelaufgaben | Ein Satz Vorlagen erzeugt Aufgaben für alle Objekte; konsistente Lernziele; weniger Fehler in KI-Modulen. |
| 5 | Rätsel mit maschinenprüfbaren Hinweisen | Eindeutigkeit wird geprüft statt gehofft. |
| 6 | Spielarten-Registry mit eigenem Konfig-Schema | Neue Spielarten ohne Änderung des Modulformats; Prüfung findet fehlende Verweise vor dem Spielen. |
| 7 | Leitner-Boxen statt KI-Adaptivität | Nachvollziehbar, deterministisch, testbar, kostenlos. |
| 8 | „Sicher" erst mit ≥ 2 Spielarten und Abständen | Verhindert Scheinsicherheit durch eine einzelne Auswahlaufgabe. |
| 9 | Eigene SVG-Karten aus Natural Earth | Gemeinfrei, offline, interaktiv (Antippen, Zoomen), kein Kartendienst. Umgebung breiter als das Land gezeichnet, damit Querformat-Bildschirme keinen harten Kartenrand zeigen. |
| 10 | Eigene SVG-Illustrationen, Klänge per Web Audio | Keine Lizenzfragen, keine großen Dateien, offline. |
| 11 | Eltern-PIN nur als Kindersperre | Ohne Server ist echte Sicherheit nicht möglich; offen dokumentiert. PIN wird gesalzen gehasht (SHA-256), nicht exportiert. Ohne PIN: Rechenaufgabe für Erwachsene. |
| 12 | Mathe-Beispielmodul läuft durch die Import-Pipeline | Beweist, dass externe Module dieselben Wege nutzen wie eingebaute. Wird beim ersten Start geprüft und als freigegeben installiert. |
| 13 | Cloudflare Workers im Gratis-Tarif, zwei Wege | A: statische Assets (`wrangler.jsonc`, empfohlen). B: Build in ein Worker-Skript eingebettet (`wrangler.embedded.jsonc`, `scripts/build-worker.mjs`). In der Entwicklungsumgebung scheiterte A am Asset-Upload (Anmeldung über den Netzwerk-Proxy), daher wurde B veröffentlicht. Beide ohne KV/R2/D1/KI. |
| 14 | Keine Analyse-/Fehlerdienste | Kein Tracking. Fehler werden nur lokal in der Konsole sichtbar. |
| 15 | Spielkonfiguration je Abenteuer zwischengespeichert | Sonst wurden Zuordnen-/Memory-Runden nach jeder Antwort neu gemischt (behobener Fehler). |
| 16 | Speichern gebündelt, wichtige Änderungen sofort | Schont das Gerät, verliert aber kein neues Profil, keinen PIN und keinen Import beim schnellen Neuladen. |
| 17 | Name zentral in `src/platform/config.ts` | Umbenennung ohne Suche im Code. Keine persönlichen Namen im ausgelieferten Code oder in Beispieldaten. |
| 18 | Technikbasis: React 19 + TypeScript strict + Vite + Zustand + Zod | Verbreitet, gut testbar, statisch auslieferbar; Zustand statt Redux wegen geringer Komplexität; Zod für alle externen Daten. |
| 19 | Schriften lokal (`@fontsource-variable`) statt Google Fonts | Keine Drittanbieter-Anfragen (Datenschutz, CSP `'self'`), offline verfügbar. |
| 20 | Content-Security-Policy als `<meta>` in `index.html` | Gilt auf jedem Host, auch ohne Server-Header. |
| 21 | Service Worker nur im Produktions-Build | Dev-Server bleibt ohne Cache-Überraschungen. |
| 22 | Kartendaten im JS-Bundle | Einfach und sofort offline; Nachteil Bundle-Größe (siehe KNOWN_ISSUES, ROADMAP). |
| 23 | Tablet quer (1024×768) als Hauptgerät | Typisches Gerät für Kinder; alle E2E-Abläufe laufen dort, Responsiv-Tests zusätzlich auf drei weiteren Größen. |
| 24 | Puzzle im Querformat: Teile als Spalte neben der Karte | Quelle und Ziel müssen beim Ziehen gleichzeitig sichtbar sein. |
| 25 | Begleiter „Ole" (Igel-Schaffner) und warme Reisetagebuch-Gestaltung | Freundlich, ruhig, nicht überdreht; Details in DESIGN_GUIDELINES. |
| 26 | `AGENTS.md` als einzige Quelle für Agentenregeln, `CLAUDE.md` verweist nur darauf | Abwechselnde Arbeit mit Claude Code und OpenAI Codex ohne doppelte oder widersprüchliche Anweisungen. |
| 27 | Eingefrorene Spielstände je Version (`src/tests/fixtures/save-v*.json`) + `save-compat.test.ts` | Abwärtskompatibilität wird automatisch erzwungen, unabhängig davon, welcher Agent arbeitet. |
| 28 | `npm run check` als gemeinsamer Prüfbefehl | Ein Befehl für alle Agenten; verhindert vergessene Teilprüfungen. |
