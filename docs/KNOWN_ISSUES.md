# Bekannte Fehler und Grenzen

Feste IDs (`K-…`). Behobene Einträge wandern mit Datum nach „Behoben" (nicht löschen). Zugehörige Aufgaben stehen in `ROADMAP.md`.

## Offen

| ID | Bereich | Beschreibung | Aufgabe |
| --- | --- | --- | --- |
| K-01 | Sicherheit | Der Eltern-PIN ist nur eine Kindersperre: Mit Zugriff auf Gerät und Browser-Werkzeuge lässt er sich umgehen. Ohne PIN schützt nur eine Rechenaufgabe. Bewusst so (kein Server). | – |
| K-02 | Speicher | Daten liegen nur auf dem Gerät/Browser. Löscht der Browser seine Daten (Safari nach längerer Nichtnutzung, privater Modus), ist der Lernstand weg. Abhilfe: regelmäßig exportieren. Wird der Tab innerhalb von ca. 0,1 s nach einer Antwort geschlossen, kann diese letzte Antwort fehlen. | R-10 |
| K-03 | Abhängigkeiten | `npm audit`: 4 mittlere Meldungen (glob/minimatch) – nur im Build-Werkzeug (workbox-build über vite-plugin-pwa), nicht im ausgelieferten Code. `npm audit --omit=dev`: 0. | R-12 |
| K-04 | Größe | Alle Schrift-Teilmengen (auch kyrillisch, griechisch, vietnamesisch) werden für offline gecacht (ca. 300 KB mehr als nötig). | R-06 |
| K-05 | Größe | JS-Bundle ca. 970 KB (315 KB gzip), vor allem Kartendaten. | R-05 |
| K-06 | Veröffentlichung | `npm run deploy` (Asset-Upload) scheiterte in der Cloud-Entwicklungsumgebung mit 401 (Proxy ersetzt die Upload-Anmeldung). Veröffentlicht wird dort mit `npm run deploy:embedded`. | – |
| K-07 | Test-Umgebung | Die öffentliche workers.dev-Adresse ist aus der Cloud-Entwicklungsumgebung nicht erreichbar (Netzwerkregel); geprüft wird der Worker lokal mit `wrangler dev`. | – |
| K-08 | Datenschutz | Die öffentliche Adresse nutzt die workers.dev-Subdomain des Cloudflare-Kontos, die vom Kontonamen abgeleitet ist. | R-03 |
| K-09 | Karten | Vereinfachte Karten (Natural Earth 1:10 Mio.): sehr kleine Inseln und exakte Küsten fehlen. Kleine Gebiete (Berlin, Bremen, Hamburg, Saarland) sind auf dem Handy trotz vergrößerter Trefferfläche eng – Zoomen hilft. | – |
| K-10 | Karten | Beschriftungen am rechten Rand können unter den Zoom-Knöpfen liegen. | R-13 |
| K-11 | Sprache | Die Sprachausgabe hängt von den Stimmen des Geräts ab; ohne deutsche Stimme klingt sie fremd oder fehlt. | – |
| K-12 | Inhalte | Inhaltliche Fehler in KI-erzeugten Modulen erkennt die automatische Prüfung nicht – dafür gibt es die Freigabe durch Erwachsene. | – |
| K-13 | Tests | Nur in Chromium (Playwright-Emulation) getestet; keine echten Tablets/Handys, kein Safari/Firefox, keine Screenreader. | R-01, R-02, R-07 |

## Behoben

| Beschreibung | Datum |
| --- | --- |
| Neues Profil, PIN oder Import gingen bei sofortigem Neuladen verloren | 12.12.2026 |
| Zuordnen-/Memory-Runden mischten sich nach jeder Antwort neu | 12.12.2026 |
| Puzzlekarte im Querformat nicht vollständig erreichbar; Karten schnitten Nord-/Süddeutschland ab; harte Kartenränder | 12.12.2026 |
| Klick nach einem Ziehen wurde als zusätzliches Antippen gewertet | 12.12.2026 |
