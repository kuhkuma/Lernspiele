# Leitfaden: Eigene Lernmodule

## Der schnellste Weg

1. Elternbereich → **Lernstudio** öffnen.
2. Thema, Fach, Alter, Lernziele eintragen → **Prompt erzeugen** → kopieren.
3. Prompt in eine KI eigener Wahl einfügen (siehe AI_MODULE_GENERATION.md). Antwort = JSON.
4. JSON im Lernstudio einfügen (oder Datei wählen) → **Prüfen**. Fehler werden auf Deutsch mit Fundstelle angezeigt.
5. **Modul übernehmen** → Status „inhaltlich ungeprüft". Kinder sehen es noch nicht.
6. Vorschau ansehen, Inhalte selbst kontrollieren, **Prüfen & freigeben** (vier Bestätigungen: Fakten stichprobenartig geprüft, altersgerecht, je Frage genau eine richtige Antwort, nichts Unpassendes oder Beängstigendes).

Ein vollständiges, gültiges Beispiel („Tierkinder") lässt sich im Lernstudio herunterladen; es steht in `src/features/studio/promptGenerator.ts`.

## Gute Inhalte

- Kurze Sätze, einfache Wörter, Du-Ansprache.
- Jede Aufgabe hat eine Erklärung und 1–4 Tipps, die helfen, ohne die Lösung zu verraten.
- Verwechslungen (`confusions`) eintragen: Sie werden zu guten Ablenkern und erscheinen in der Elternstatistik.
- Fakten kennzeichnen: `optional: true` = Zusatzwissen; `source` = Verweis auf eine Quelle.
- Pro Objekt höchstens eine richtige Antwort je Frage – die Prüfung meldet Mehrdeutigkeiten.
- Rätsel: Hinweise so wählen, dass genau ein Objekt passt (wird geprüft).
- Keine echten Personen, Adressen, Schulen, Fotos, Links im Lerntext.

## Eingebaute Illustrationen

Nur IDs aus dem festen Satz (z. B. `train`, `map`, `castle`, `lighthouse`, `mountain`, `river`, `flag`, `star`, `compass`, `book`, `lab`, `detective`, `parcel`, `letter`, `treasure`, `bear`, `horse`, `calculator` …). Die vollständige Liste zeigt der erzeugte Prompt und `src/assets/illustrations/Illustration.tsx`.

## Für Entwickler

- Eingebaute Module liegen in `src/modules/<id>/` und werden in `src/modules/registry.ts` eingetragen.
- Karten erzeugen: `python3 scripts/build_maps.py <ordner-mit-natural-earth-geojson> > src/modules/germany/maps.json`.
- Nach Änderungen: `npm test` (prüft u. a. alle eingebauten Module mit derselben Modulprüfung wie der Import).
