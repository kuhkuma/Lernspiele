# Entwicklung: Build, Tests, Veröffentlichung

Regeln (wann was Pflicht ist) stehen in `AGENTS.md`. Diese Datei beschreibt, **wie** es geht.

## Voraussetzungen

| Werkzeug | Version | Hinweis |
| --- | --- | --- |
| Node.js | 22 (getestet mit 22.23) | npm liegt bei |
| Chromium für Playwright | passend zu `@playwright/test` 1.63 | `npx playwright install chromium`; eigener Pfad über Umgebungsvariable `PW_CHROMIUM` |
| Python 3 | nur für die Kartenerzeugung | keine Zusatzpakete nötig |
| Cloudflare-Konto | nur für die Veröffentlichung | Gratis-Tarif genügt |

Hauptbibliotheken: React 19, Zustand 5, Zod 4, TypeScript 7, Vite 8, vite-plugin-pwa 2, Vitest 5, Playwright 1.63, fake-indexeddb (Tests), Wrangler 4. Schriften kommen lokal aus `@fontsource-variable/nunito` und `@fontsource-variable/fredoka`.

## Erste Schritte

```bash
npm ci              # exakt die Versionen aus package-lock.json
npm run dev         # http://localhost:5173 – Service Worker ist im Dev-Modus aus
```

## Build

```bash
npm run build
```

Ablauf (`package.json`):

1. `npm run modules:export` – `scripts/export-modules.mjs` schreibt die eingebauten Module als importierbare Dateien nach `public/modules/` (`deutschland.json` inkl. Karten, `einmaleins-schatz.json`). Diese Dateien sind versioniert.
2. `tsc -b` – Typprüfung für App (`tsconfig.app.json`) und Werkzeuge/Tests (`tsconfig.node.json`). **Schlägt sie fehl, bricht der Build ab** – dann ist `dist/` veraltet.
3. `vite build` – nach `dist/`, inkl. Service Worker (`sw.js`, Workbox) und PWA-Manifest. Basis-Pfad `./` (läuft in jedem Unterordner).

Ergebnis ca. 1,6 MB in 20 Dateien; die Haupt-JS-Datei enthält die Kartendaten (ca. 970 KB, 315 KB gzip).

`npm run preview` zeigt `dist/` auf http://localhost:4173 (feste Portnummer, wird von den E2E-Tests genutzt).

## Tests

### Unit- und Integrationstests

```bash
npm test            # einmal
npm run test:watch  # bei Änderungen
```

Vitest, Umgebung `node`, Dateien `src/tests/*.test.ts`. IndexedDB wird in Tests durch `fake-indexeddb` ersetzt. `src/tests/save-compat.test.ts` lädt die eingefrorenen Spielstände aus `src/tests/fixtures/` (siehe `docs/SAVE_FORMAT.md`).

### End-to-End-Tests

```bash
npm run build       # Pflicht: die Tests laufen gegen dist/
npm run test:e2e
```

- Playwright startet `npm run preview` (Port 4173) oder nutzt einen bereits laufenden Server. **Achtung:** Läuft noch ein alter Preview-Server, testet Playwright den alten Stand – nach Änderungen immer neu bauen.
- Projekte (`playwright.config.ts`): `tablet` (1024×768, Touch, alle Tests), `tablet-hoch` (768×1024), `handy` (390×844), `desktop` (1440×900) – die drei letzten nur `e2e/responsive.spec.ts`.
- Hilfsfunktionen in `e2e/helpers.ts`: `createProfile`, `solveTask` (löst die sichtbare Aufgabe über `data-correct`/`data-map-targets`), `exportSave`/`importSave`, `unlockParent` (Rechenaufgabe), `unlockAll` (schaltet Kapitel über Export/Import frei), `settle` (wartet, bis IndexedDB gespeichert hat – vor jedem `page.reload()` nötig).
- Screenshots der Responsiv-Tests landen in `test-results/screens/` (nicht versioniert) – für Sichtprüfungen nutzen.
- Test-Hooks im Code: `data-task`, `data-phase`, `data-correct`, `data-map-targets`, `data-region`, `data-region-hit`, `data-feature`, `data-piece`, `data-slot`, `data-left`/`data-right`, `data-memory`, `data-world`, `data-activity`, `data-profile`, `data-module`, `data-entity-card`, `data-testid` (`continue`, `daily`, `result`, `practice-done`, `certificate`). Diese Attribute nicht entfernen.
- Ein Fehlschlag legt `test-results/<test>/error-context.md` mit dem Seitenzustand an.

### Alles auf einmal

```bash
npm run check       # build + Unit-Tests + E2E-Tests
```

### Weitere Prüfungen

```bash
npm audit --omit=dev     # muss 0 Schwachstellen melden
npm audit                # 4 bekannte mittlere Meldungen im Build-Werkzeug, siehe KNOWN_ISSUES
```

Datenschutz-Stichprobe vor Veröffentlichungen: im Repository und in `dist/` nach echten Namen, Kontodaten und externen Adressen suchen, z. B. `grep -rohE "https?://[a-zA-Z0-9.-]+" dist | sort -u` (erwartet: nur Quellenangaben, `w3.org`, Bibliotheks-Hinweise).

## Karten neu erzeugen

Nur nötig, wenn sich Kartenausschnitt oder Vereinfachung ändern sollen.

1. Natural-Earth-GeoJSON (10m) besorgen, z. B. aus `github.com/nvkelso/natural-earth-vector/tree/master/geojson`: `ne_10m_admin_1_states_provinces`, `ne_10m_admin_0_countries`, `ne_10m_rivers_lake_centerlines`, `ne_10m_geography_regions_polys`, `ne_10m_lakes` (jeweils `.geojson`) in einen Ordner legen.
2. `python3 scripts/build_maps.py <ordner> > src/modules/germany/maps.json`
3. Prüfen: Die Gebiets-IDs (`DE-BY`, `FR` …) müssen gleich bleiben (Spielstände und Inhalte verweisen darauf). `npm test` prüft die Verknüpfungen.

Das Skript zeichnet die Umgebung breiter als den sichtbaren Kartenausschnitt (damit Querformat-Bildschirme keinen harten Rand zeigen) und setzt einen festen Beschriftungspunkt für Brandenburg.

## Veröffentlichung (Cloudflare Workers, Gratis-Tarif)

Nur auf ausdrücklichen Auftrag des Menschen. Vorher `npm run check`.

Es gibt zwei gleichwertige Wege; beide veröffentlichen denselben Worker namens `lerniversum` (der zuletzt genutzte Weg ersetzt den anderen):

| | Variante A: statische Assets (empfohlen) | Variante B: eingebetteter Worker |
| --- | --- | --- |
| Befehl | `npm run deploy` | `npm run deploy:embedded` |
| Konfiguration | `wrangler.jsonc` | `wrangler.embedded.jsonc` |
| Funktionsweise | Wrangler lädt `dist/` als Assets hoch; SPA-Weiterleitung über `not_found_handling` | `scripts/build-worker.mjs` packt `dist/` base64-kodiert in `.worker/worker.js`; der Worker liefert die Dateien mit Sicherheits-Headern und Cache-Regeln aus |
| Grenze | – | Skript muss < 3 MB gzip bleiben (derzeit ca. 850 KB) |
| Wann | normaler Rechner | wenn der Asset-Upload scheitert (z. B. hinter einem Proxy, der die Upload-Anmeldung ersetzt) |

Kein Weg nutzt KV, R2, D1, Durable Objects, Workers AI oder andere kostenpflichtige Produkte. Der Worker speichert nichts.

### Auf einem normalen Rechner

```bash
npx wrangler login        # einmalig, öffnet den Browser
npm run deploy            # oder: npm run deploy:embedded
```

Wrangler gibt danach die Adresse aus (`https://lerniversum.<konto-subdomain>.workers.dev`).

### In einer Umgebung mit vorkonfiguriertem Zugang (z. B. Cloud-Agent hinter Proxy)

Wrangler verlangt dann einen Platzhalter-Token und die Konto-ID als Umgebungsvariablen (nie ins Repository schreiben):

```bash
CLOUDFLARE_API_TOKEN=<platzhalter> CLOUDFLARE_ACCOUNT_ID=<konto-id> WRANGLER_SEND_METRICS=false npm run deploy:embedded
```

Die Konto-ID lässt sich mit `curl https://api.cloudflare.com/client/v4/accounts` abfragen, wenn der Proxy die Anmeldung übernimmt. Variante A scheiterte in dieser Umgebung bisher mit `401 Unauthorized` beim Asset-Upload – dann Variante B nehmen.

### Nach der Veröffentlichung prüfen

- Startseite laden, Profil anlegen, ein Abenteuer starten, Konsole ohne Fehler.
- Ist die öffentliche Adresse aus der Umgebung nicht erreichbar, den Worker lokal testen: `npx wrangler dev -c wrangler.embedded.jsonc --port 8799` (nach `node scripts/build-worker.mjs`).
- Bestand abfragen: `GET https://api.cloudflare.com/client/v4/accounts/<konto-id>/workers/scripts`.

### Zurückrollen

`npx wrangler deployments list` und `npx wrangler rollback <version-id>` (bzw. mit `-c wrangler.embedded.jsonc`).

### Eigene Adresse

Im Cloudflare-Dashboard: Workers & Pages → `lerniversum` → Einstellungen → Domains & Routes → eigene Domain hinzufügen (Domain muss bei Cloudflare liegen). Die workers.dev-Subdomain des Kontos lässt sich unter Workers & Pages → Konto-Einstellungen ändern.

## Häufige Probleme

| Problem | Ursache / Lösung |
| --- | --- |
| E2E testet alten Stand | `npm run build` fehlgeschlagen (Typfehler) oder alter Preview-Server läuft → Build-Ausgabe prüfen, Server beenden |
| E2E: Profil nach `reload()` weg | vor dem Neuladen `await settle(page)` |
| Element außerhalb des Bildschirms bei Maus-Zieh-Tests | vorher `scrollIntoViewIfNeeded()` |
| `tsc` meckert in `e2e/` über `document`/`window` | `tsconfig.node.json` braucht `DOM` in `lib` (ist gesetzt) |
| Wrangler: `401` beim Asset-Upload | Variante B verwenden |
