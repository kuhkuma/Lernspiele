# Lernmodule mit KI erzeugen

## Modus A (umgesetzt): Prompt → externe KI → Import

Die App ruft **keine** KI auf. Eltern nutzen eine KI ihrer Wahl außerhalb der App:

1. Lernstudio → Thema, Fach, Alter, Klassenstufen, Lernziele, Umfang eintragen → **Prompt erzeugen**.
2. Der Prompt enthält: Rolle und Qualitätsregeln (kindgerecht, fachlich korrekt, eindeutige Antworten, Quellen), das vollständige JSON-Format, die erlaubten Spielarten mit Beispiel-Konfiguration, die erlaubten Illustrations-IDs und Verbote (kein HTML, keine Links außer in Quellen, keine personenbezogenen Daten).
3. Prompt kopieren → in die KI einfügen → die Antwort (nur JSON) kopieren.
4. Im Lernstudio einfügen → **Prüfen** → Fehlerliste mit Fundstellen. Häufige Korrektur: der KI die Fehlerliste zurückgeben („Bitte korrigiere diese Fehler: …").
5. **Übernehmen** → Status „inhaltlich ungeprüft", für Kinder unsichtbar.
6. Vorschau mit Beispielaufgaben → Inhalte selbst prüfen → **Freigeben**.

Wichtig: Die technische Prüfung findet Format-, Verweis- und Eindeutigkeitsfehler, aber **keine inhaltlichen Fehler** (z. B. eine falsche Jahreszahl). Deshalb gibt es die verpflichtende Freigabe durch Erwachsene.

## Sicherheit beim Import

- Nur JSON wird gelesen (`JSON.parse`), nie ausgeführt. Kein `eval`, keine Skripte, kein HTML.
- Texte mit HTML-Tags, `javascript:`, Event-Handlern o. ä. werden abgelehnt.
- URLs sind nur in `sources` erlaubt und werden in der App nicht als Link dargestellt.
- Bilder nur als eingebaute Illustrations-IDs; Karten nur als SVG-Pfaddaten.
- Dateigröße höchstens 3 MB.

## Modus B (nur vorbereitet, nicht aktiv)

`src/services/ai/provider.ts` definiert die Schnittstelle `AiProvider` und `noProvider` (nicht konfiguriert). Eine spätere direkte Anbindung müsste:

- über einen eigenen Server laufen (z. B. Cloudflare Worker), der den API-Schlüssel als Secret hält – **nie** im Browser-Bundle oder Repository,
- nur für Erwachsene im Elternbereich erreichbar sein (keine KI-Aufrufe durch Kinder),
- das Ergebnis durch dieselbe Prüfung und Freigabe schicken wie Modus A,
- Kosten begrenzen (kostenpflichtige Dienste nur nach ausdrücklicher Genehmigung).

Die Oberfläche zeigt dazu nur einen Hinweis, keine vorgetäuschte Funktion.
