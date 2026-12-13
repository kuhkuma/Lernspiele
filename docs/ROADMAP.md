# Roadmap – offene Aufgaben

Jede Aufgabe hat eine feste ID (`R-…`), damit Agenten und Menschen sich darauf beziehen können. Erledigte Aufgaben wandern mit Datum in den Abschnitt „Erledigt" (nicht löschen). Bekannte Fehler stehen in `KNOWN_ISSUES.md` (`K-…`).

## Als Nächstes (empfohlen, in dieser Reihenfolge)

| ID | Aufgabe | Hinweise |
| --- | --- | --- |
| R-01 | Test mit Kindern auf einem echten Tablet | Verständlichkeit, Tippziel-Größen, Dauer der Abenteuer; Ergebnisse als neue Aufgaben eintragen. Braucht den Menschen. |
| R-02 | Safari/iPad und Firefox prüfen | Pointer-Events beim Ziehen, Sprachausgabe, IndexedDB; ggf. Playwright-Projekte für `webkit`/`firefox` ergänzen. |
| R-03 | Neutrale öffentliche Adresse | Eigene Domain oder umbenannte workers.dev-Subdomain (siehe K-08, DEVELOPMENT.md). Braucht den Menschen (Cloudflare-Konto). |
| R-04 | Zweite echte Lernwelt über das Lernstudio | z. B. Planeten oder Uhrzeit; prüft den Prompt-Weg im Alltag. Inhalte brauchen Quellen und Freigabe. |

## Später

| ID | Aufgabe | Hinweise |
| --- | --- | --- |
| R-05 | Kartendaten pro Lernwelt nachladen | Löst K-05; Offline-Fähigkeit erhalten (Precache). |
| R-06 | Nur lateinische Schrift-Teilmengen cachen | Löst K-04. |
| R-07 | Screenreader-Test (VoiceOver, NVDA) und Verbesserungen für Kartenaufgaben | Siehe ACCESSIBILITY.md „Grenzen". |
| R-08 | Weitere Spielarten: Lückentext, Zeitstrahl, Bild beschriften | Regeln für neue Spielarten: AGENTS.md Abschnitt 5. |
| R-09 | Elternbericht als druckbare Seite | Ohne Weitergabe von Daten. |
| R-10 | Geräteabgleich ohne Konto (z. B. Datei/QR-Code) | Nur wenn wirklich gewünscht; keine Cloud-Datenbank. |
| R-11 | Modus B: direkte KI-Anbindung für Eltern | Nur über eigenen Worker mit Secret und nach ausdrücklicher Kostenfreigabe; siehe AI_MODULE_GENERATION.md. |
| R-12 | PWA-Plugin aktualisieren | Löst K-03, sobald eine Version ohne die Audit-Meldungen verfügbar ist. |
| R-13 | Kartenbeschriftungen nicht unter den Zoom-Knöpfen platzieren | Löst K-10. |
| R-14 | Automatische Prüfung in GitHub Actions | `npm ci && npx playwright install --with-deps chromium && npm run check` bei jedem Push; nur mit Zustimmung des Menschen einrichten. |

## Erledigt

| ID | Aufgabe | Datum |
| --- | --- | --- |
| – | Version 1.0.0: Plattform, Lernwelt Deutschland, Mathe-Beispiel, Lernstudio, Elternbereich, Tests, Veröffentlichung | 12.12.2026 |
| – | Übergabefähigkeit für mehrere KI-Agenten (AGENTS.md, Doku, Spielstand-Kompatibilitätstest) | 13.12.2026 |
