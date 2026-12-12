#!/usr/bin/env python3
"""Erzeugt aus GeoJSON-Daten die SVG-Karten für das Thema "Deutschland".

Quellen (frei nutzbar):
  - Bundesländer: https://github.com/isellsoap/deutschlandGeoJSON (2_bundeslaender/3_mittel.geo.json)
  - Länder:       Natural Earth, ne_50m_admin_0_countries.geojson (Public Domain)

Aufruf:
  python3 werkzeuge/karten_erstellen.py <bundeslaender.geojson> <welt.geojson> > themen/deutschland/karten.js
"""
import json, math, sys

def rdp(pts, eps):
    """Linie vereinfachen (Ramer-Douglas-Peucker), iterativ."""
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        n = math.hypot(dx, dy) or 1e-9
        best, idx = -1, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n if (dx or dy) else math.hypot(x - x1, y - y1)
            if d > best:
                best, idx = d, i
        if best > eps:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]

class Projektion:
    def __init__(self, lon_min, lon_max, lat_min, lat_max, breite):
        self.lat0 = lat_max
        self.lon0 = lon_min
        mid = math.radians((lat_min + lat_max) / 2)
        self.kx = breite / (lon_max - lon_min)
        self.ky = self.kx / math.cos(mid)
        self.w = breite
        self.h = (lat_max - lat_min) * self.ky

    def __call__(self, lon, lat):
        return ((lon - self.lon0) * self.kx, (self.lat0 - lat) * self.ky)

    def info(self):
        return {"lon0": self.lon0, "lat0": self.lat0, "kx": round(self.kx, 4), "ky": round(self.ky, 4)}

def polygone(geom):
    if geom["type"] == "Polygon":
        return [geom["coordinates"]]
    if geom["type"] == "MultiPolygon":
        return geom["coordinates"]
    return []

def pfad(geom, proj, eps, clamp=None, min_flaeche=0.0):
    teile = []
    for poly in polygone(geom):
        for ring in poly:
            pts = [proj(lon, lat) for lon, lat in ring]
            if clamp:
                x0, y0, x1, y1 = clamp
                if all(x < x0 or x > x1 or y < y0 or y > y1 for x, y in pts):
                    # Ring komplett außerhalb? Nur verwerfen, wenn er den Ausschnitt nicht überdeckt
                    xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                    if max(xs) < x0 or min(xs) > x1 or max(ys) < y0 or min(ys) > y1:
                        continue
                pts = [(min(max(x, x0), x1), min(max(y, y0), y1)) for x, y in pts]
            pts = rdp(pts, eps)
            if len(pts) < 3:
                continue
            flaeche = abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2
            if flaeche < min_flaeche:
                continue
            teile.append("M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + "Z")
    return "".join(teile)

def main():
    de = json.load(open(sys.argv[1], encoding="utf-8"))
    welt = json.load(open(sys.argv[2], encoding="utf-8"))

    # Karte 1: Bundesländer
    p1 = Projektion(5.75, 15.15, 47.2, 55.1, 560)
    laender = []
    for f in de["features"]:
        laender.append({"id": f["properties"]["id"], "name": f["properties"]["name"],
                        "d": pfad(f["geometry"], p1, 0.35, min_flaeche=0.3)})
    karte1 = {"viewBox": f"0 0 {p1.w:.0f} {p1.h:.0f}", "proj": p1.info(), "formen": laender}

    # Karte 2: Deutschland und Nachbarn
    p2 = Projektion(-5.2, 24.4, 42.3, 58.0, 760)
    rand = 40
    clamp = (-rand, -rand, p2.w + rand, p2.h + rand)
    ziel = {"DEU": "DE", "DNK": "DK", "POL": "PL", "CZE": "CZ", "AUT": "AT", "CHE": "CH",
            "FRA": "FR", "LUX": "LU", "BEL": "BE", "NLD": "NL"}
    formen = []
    for f in welt["features"]:
        pr = f["properties"]
        a3 = pr.get("ADM0_A3")
        d = pfad(f["geometry"], p2, 0.45, clamp=clamp, min_flaeche=1.0)
        if not d:
            continue
        formen.append({"id": ziel.get(a3, a3), "name": pr.get("NAME_DE") or pr.get("NAME"),
                       "d": d, **({} if a3 in ziel else {"hintergrund": True})})
    formen.sort(key=lambda s: (not s.get("hintergrund"), s["id"] == "DE"))
    karte2 = {"viewBox": f"0 0 {p2.w:.0f} {p2.h:.0f}", "proj": p2.info(), "formen": formen}

    print("// Automatisch erzeugt mit werkzeuge/karten_erstellen.py – nicht von Hand bearbeiten.")
    print("// Kartendaten: deutschlandGeoJSON (isellsoap) und Natural Earth (Public Domain).")
    print("Lernwelt.registriereKarten({")
    print(f'  "bundeslaender": {json.dumps(karte1, ensure_ascii=False)},')
    print(f'  "europa": {json.dumps(karte2, ensure_ascii=False)}')
    print("});")

main()
