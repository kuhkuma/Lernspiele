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
