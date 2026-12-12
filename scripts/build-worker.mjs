#!/usr/bin/env node
/**
 * Alternative Auslieferung: bettet den fertigen Build (dist/) in ein einzelnes Worker-Skript ein.
 * Nützlich, wenn der Asset-Upload von Wrangler nicht möglich ist. Der Worker liefert nur statische
 * Dateien aus – keine Datenbank, keine Speicherung, keine Weitergabe von Daten.
 *
 * Aufruf: npm run build && node scripts/build-worker.mjs && npx wrangler deploy -c wrangler.embedded.jsonc
 */
import { readdirSync, readFileSync, statSync, mkdirSync, writeFileSync } from "node:fs";
import { join, relative, extname } from "node:path";

const DIST = "dist";
const OUT = ".worker";
const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
};

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

const files = {};
let total = 0;
for (const p of walk(DIST)) {
  const buf = readFileSync(p);
  total += buf.length;
  const path = "/" + relative(DIST, p).split("\\").join("/");
  files[path] = { t: TYPES[extname(p)] ?? "application/octet-stream", b: buf.toString("base64") };
}

const worker = `// Automatisch erzeugt von scripts/build-worker.mjs – nicht von Hand bearbeiten.
const FILES = ${JSON.stringify(files)};
const cache = new Map();
function bytes(path) {
  let b = cache.get(path);
  if (!b) {
    const s = atob(FILES[path].b);
    b = new Uint8Array(s.length);
    for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i);
    cache.set(path, b);
  }
  return b;
}
const SECURITY = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  "X-Frame-Options": "DENY",
};
export default {
  async fetch(request) {
    if (request.method !== "GET" && request.method !== "HEAD") return new Response("Nur Lesen erlaubt", { status: 405 });
    const url = new URL(request.url);
    let path = decodeURIComponent(url.pathname);
    if (path.endsWith("/")) path += "index.html";
    if (!FILES[path]) path = "/index.html"; // Single-Page-App: unbekannte Pfade liefern die Startseite
    const f = FILES[path];
    const immutable = path.startsWith("/assets/");
    const noCache = path === "/index.html" || path === "/sw.js" || path.endsWith(".webmanifest");
    const headers = {
      ...SECURITY,
      "Content-Type": f.t,
      "Cache-Control": immutable ? "public, max-age=31536000, immutable" : noCache ? "no-cache" : "public, max-age=3600",
    };
    return new Response(request.method === "HEAD" ? null : bytes(path), { headers });
  },
};
`;
mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, "worker.js"), worker);
console.log(`Worker erzeugt: ${Object.keys(files).length} Dateien, ${(total / 1024).toFixed(0)} KB Rohdaten, Skript ${(worker.length / 1024).toFixed(0)} KB`);
