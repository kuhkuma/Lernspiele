# Lernwelt – Hinweise für Claude

Browser-Lernplattform für Kinder (Grundschulalter), reines HTML/CSS/JS ohne Build-Schritt und ohne Server.
`index.html` muss per Doppelklick (file://) funktionieren → keine ES-Module, kein fetch für eigene Dateien.

- Kern: `js/lernwelt.js`, Seiten/Router: `js/start.js`, Spielarten: `js/spiele/*.js`
- Themen: `themen/<id>/thema.js`, Liste in `themen/themen.js`
- **Neues Thema gewünscht?** → `THEMEN-ANLEITUNG.md` befolgen. Nur Inhalte schreiben, Spielarten wiederverwenden.
- Alle Texte auf Deutsch, kindgerecht, Fakten genau prüfen.
- Nach Änderungen im Browser testen (Playwright), auch auf Handy-Breite.
