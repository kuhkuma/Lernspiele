# Testbericht

Stand: 13.12.2026, Version 1.0.0 + unveröffentlichte Doku-Änderungen. Alle Zahlen stammen aus echten Läufen in der Entwicklungsumgebung (Linux, Node 22, Chromium über Playwright 1.63), zuletzt mit `npm run check`.

## Ergebnis

| Prüfung | Befehl | Ergebnis |
| --- | --- | --- |
| Typprüfung (strict) | `npx tsc -b` | fehlerfrei |
| Unit- und Integrationstests | `npm test` | **84 von 84 bestanden** (6 Dateien) |
| Produktions-Build | `npm run build` | erfolgreich; JS ca. 970 KB (ca. 315 KB gzip), PWA-Precache 23 Dateien (1,6 MB) |
| End-to-End-Tests | `npm run test:e2e` | **25 von 25 bestanden** |
| Abhängigkeiten (Laufzeit) | `npm audit --omit=dev` | 0 Schwachstellen |
| Abhängigkeiten (Entwicklung) | `npm audit` | 4 mittlere (nur Build-Werkzeug, siehe KNOWN_ISSUES) |
| Ausgelieferter Worker (lokal mit workerd) | `wrangler dev -c wrangler.embedded.jsonc` | Startseite, Profil, Karte, Service Worker, SPA-Weiterleitung ok, keine Konsolenfehler (Lauf vom 12.12.2026; seither keine Änderung am ausgelieferten Code) |

## Unit- und Integrationstests (`src/tests`)

- **engine.test.ts**: Lernziel-Vorlagen, Platzhalter, eindeutige Hauptstadt-Aufgaben, Verwechslungen als Ablenker je Schwierigkeit, Kartenaufgaben mit mehreren richtigen Gebieten, eindeutige Rätsel; Antwortauswertung (Groß-/Kleinschreibung, Umlaute, Tippfehler = „fast richtig"); Lernstatus (eine Auswahlantwort reicht nie für „sicher", Hilfe zählt weniger, am selben Tag höchstens „gut", Intervalle 1/3/7/14 Tage, „sicher" nur mit zwei Spielarten); Aufgabenverteilung (schwache Lernziele zuerst, keine direkte Wiederholung, Spielartwechsel, Elternauswahl); Belohnungen (Stempel einmalig, Sammelstücke, Urkunde, Kapitel-Freischaltung); 13 Ablehnungsfälle der Modulprüfung (kein JSON, Schema-Version, doppelte IDs, unbekannte Spielart, fehlende Verweise, Skript-Code, Links, fehlende richtige Antwort, mehrdeutiges Rätsel, fremde Bilder, fehlende Quellen, unerreichbares Lernziel, falsche Kapitelverknüpfung); Beispielkonfiguration jeder Spielart; Kartenbeschriftung ohne Überlappung.
- **germany-content.test.ts**: Lernwelt Deutschland gültig; genau 16 Bundesländer mit korrekter Landeshauptstadt; genau 9 Nachbarländer mit Hauptstadt und Himmelsrichtung; Nicht-Nachbarn grenzen nicht an; Kartenverknüpfungen; Hauptstadt-Markierungen im Kartenausschnitt; symmetrische Nachbarschaften; Stadtstaaten; Verwechslungen hinterlegt; Pflicht/Zusatz getrennt. Mathe-Modul: gültig, ≥ 2 Kapitel, ≥ 3 Spielarten, alle Ergebnisse richtig.
- **store.test.ts**: mehrere Profile, Einstellungen pro Profil, Löschen, Fortschritt nach Neuladen, Belohnungen nur einmal, Export/Import, Migration alter Spielstände, Ablehnung fremder Dateien, Beispielmodul-Installation, Import erst nach Freigabe spielbar, eingebaute Module nicht überschreibbar, getrennter Fortschritt je Lernwelt.
- **studio.test.ts**: Beispielmodul im Prompt gültig; Prompt enthält Thema, Regeln, Spielarten, Illustrationen; Import lehnt Skripte, HTML, fremde Formate, doppelte IDs, fehlende Verweise ab; Empfehlungen und Verwechslungen für Eltern.
- **router.test.ts**: alle Routen hin und zurück, unbekannte Routen führen zum Start.
- **save-compat.test.ts**: für jede Spielstand-Version existiert eine eingefrorene Datei in `fixtures/`; alle laden; Version 1 behält Stempel und Lernstand nach der Migration; Version 2 behält alle Felder; Speichern und Laden verliert nichts.

## End-to-End-Tests (`e2e`)

Tablet quer (1024×768, Touch), 17 Abläufe:
Navigation, Profil und Speichern über Neuladen · Karte erkunden mit Belohnung · Zoom-Knöpfe und kleine Gebiete · Quiz mit Hilfekette · Entdeckerzug mit Stempeln und Fortsetzen nach Neuladen · Puzzle per Antippen · Puzzle per Ziehen mit Magnet · Hauptstädte zuordnen, Memory, Schreiben, Reihenfolge · Postbote und Abschlussreise mit Urkunde · Nachbarländer (Reise, Kartensuche, Himmelsrichtungen, Ja/Nein) · Flaggenlabor und Detektiv · Flüsse auf der Karte · Mathe-Modul · Kurze Mission und Wiederholung · Elternbereich (PIN, Übungsauftrag, Export ohne PIN, Import) · Lernstudio (Prompt, Ablehnung von Schadcode, Übernahme, Freigabe, Spielen) · Offline nach dem ersten Laden.

Responsiv auf Tablet quer, Tablet hoch (768×1024), Handy (390×844) und Desktop (1440×900), je 2 Abläufe: Start/Karte/Aufgabe ohne waagerechtes Scrollen; Puzzle per Antippen (Touch; auf Desktop per Klick).

Alle E2E-Tests prüfen zusätzlich, dass keine Konsolenfehler auftreten.

## Sichtprüfung

Screenshots auf Tablet und Handy durchgesehen (Start, Lernwelt, Zugreise, Puzzle, Flaggenlabor, Postbote, Detektiv, Pass, Hütte, Elternbereich, Lernstudio, Einstellungen). Dabei gefunden und behoben: Puzzlekarte passte im Querformat nicht auf den Bildschirm; Karten schnitten Nord-/Süddeutschland ab; harte Kartenränder im Querformat; zu kleines Symbol im Lernstudio; Datumsformat in der Elternstatistik.

## Während der Tests gefundene und behobene Fehler

- Zuordnen-/Memory-Runden mischten sich nach jeder Antwort neu (Konfiguration wurde bei jedem Rendern neu erzeugt).
- Neues Profil, PIN oder Import gingen bei sofortigem Neuladen verloren (Speichern jetzt sofort für wichtige Änderungen).
- Klick nach einem Ziehen wurde als zusätzliches Antippen gewertet.

## Nicht getestet

Echte Geräte (iPad, Android), Safari/Firefox, Screenreader, Lasttests. Die öffentliche Adresse konnte aus der Entwicklungsumgebung nicht aufgerufen werden (Netzwerkregel); getestet wurde derselbe Worker lokal.
