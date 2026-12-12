# Projektstand

**Version 1.0.0 · Stand 12.12.2026 · Branch `claude/eloquent-gauss-4fxw3k`**

## Fertig und getestet

| Bereich | Stand |
| --- | --- |
| Plattform (Profile, Start, Lernwelten, Router, Offline, Speichern, Export/Import) | fertig |
| Lern-Engine (Lernziele, Wiederholung, Status, Hilfekette, Verwechslungen) | fertig, Unit-Tests |
| Modulformat v1 + Prüfung + Spielarten-Registry | fertig, Unit-Tests |
| Lernwelt „Die große Deutschlandreise" (9 Spiele + Zusatzwissen) | fertig, E2E-Tests |
| Mathe-Beispielmodul (2 Kapitel, 9 Abenteuer, 8 Spielarten) | fertig |
| Entdeckerpass, Hütte, Abzeichen, Urkunde | fertig |
| Tagesmission, Wiederholen, Übungsaufträge, Lernzeit mit Pausenhinweis | fertig |
| Elternbereich mit optionalem PIN | fertig |
| Lernstudio Modus A (Prompt → externe KI → Import → Prüfung → Vorschau → Freigabe) | fertig |
| Modus B (direkte KI-Anbindung) | nur Schnittstelle, bewusst nicht aktiv |
| Vorlesen, Klänge, Musik (optional), Barrierefreiheits-Einstellungen | fertig |
| Responsives Layout (Handy bis Desktop) | fertig, automatisch geprüft |
| Veröffentlichung Cloudflare Workers (Gratis) | erledigt (eingebettete Variante) |
| Dokumentation | vollständig (diese Mappe) |

## Prüfstand

Typprüfung fehlerfrei · 79/79 Unit-Tests · 25/25 E2E-Tests · Build ok · 0 Laufzeit-Schwachstellen. Details: TEST_REPORT.md.

## Offen

Siehe KNOWN_ISSUES.md und ROADMAP.md. Wichtigste Punkte: Test auf echten Geräten (iPad/Safari), neutrale öffentliche Adresse, Screenreader-Test.

## Für Entwickler: Einstieg

`npm install && npm run dev`. Einstieg im Code: `src/app/App.tsx` (Bildschirme), `src/platform/store.ts` (Zustand), `src/engine` (Lernlogik), `src/games/definitions.ts` (Spielarten), `src/modules/germany/content.json` (Inhalte).
