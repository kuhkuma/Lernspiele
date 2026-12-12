# Bekannte Probleme und Grenzen

## Technik

- **Eltern-PIN ist keine echte Sicherheit.** Nur eine Kindersperre; mit Zugriff auf das Gerät und die Browser-Werkzeuge lässt er sich umgehen. Ohne PIN schützt nur eine Rechenaufgabe.
- **Daten pro Gerät und Browser.** Kein Abgleich zwischen Geräten; Übertragung nur per Export/Import. Löscht der Browser seine Daten (z. B. Safari nach längerer Nichtnutzung, privater Modus), ist der Lernstand weg. Empfehlung: ab und zu exportieren.
- **Speichern beim sofortigen Schließen**: Lernfortschritt wird ca. 0,1 s gebündelt gespeichert. Wird der Tab genau in diesem Moment geschlossen, kann die letzte Antwort fehlen.
- **npm audit**: 4 mittlere Meldungen (glob/minimatch) – nur im Build-Werkzeug (workbox-build über vite-plugin-pwa), nicht im ausgelieferten Code. Behebung erfordert ein Major-Update des PWA-Plugins.
- **Schriften**: Alle Zeichensätze (auch kyrillisch, griechisch, vietnamesisch) werden für den Offline-Cache geladen (ca. 300 KB mehr als nötig).
- **JS-Bundle** ca. 970 KB (315 KB gzip), vor allem wegen der Kartendaten (eingebettet im Code). Für langsame Verbindungen wäre Nachladen pro Lernwelt besser.
- **Veröffentlichung**: Der übliche Weg (statische Assets über `wrangler deploy`) scheiterte in der Entwicklungsumgebung am Asset-Upload; veröffentlicht wurde die eingebettete Variante (`npm run deploy:embedded`). Auf einem normalen Rechner sollte `npm run deploy` funktionieren.
- **Öffentliche Adresse** ist die workers.dev-Adresse des Cloudflare-Kontos; deren Subdomain wird vom Kontonamen abgeleitet. Für eine neutrale Adresse eine eigene Domain oder eine umbenannte workers.dev-Subdomain verwenden.

## Inhalte und Bedienung

- Karten sind vereinfacht (Natural Earth 1:10 Mio.); sehr kleine Inseln und exakte Küstenlinien fehlen.
- Kleine Gebiete (Berlin, Bremen, Hamburg, Saarland) sind auf dem Handy auch mit vergrößerter Trefferfläche eng – Zoomen hilft.
- Beschriftungen auf der Karte können am Rand unter den Zoom-Knöpfen liegen.
- Die Sprachausgabe hängt von den Stimmen des Geräts ab; ohne deutsche Stimme klingt sie fremd oder fehlt.
- Inhaltliche Fehler in KI-erzeugten Modulen erkennt die automatische Prüfung nicht – dafür gibt es die Freigabe durch Erwachsene.
- Nicht auf echten Tablets/Handys, in Safari oder Firefox und mit Screenreadern getestet (nur Chromium-Emulation).
