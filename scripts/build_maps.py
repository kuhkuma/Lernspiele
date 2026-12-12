#!/usr/bin/env python3
"""Erzeugt die Vektorkarten der Lernwelt "Deutschland entdecken" aus Natural-Earth-Daten.

Quelle: Natural Earth (https://www.naturalearthdata.com), Public Domain – keine Namensnennung nötig,
wird aber in docs/CONTENT_SOURCES.md genannt.

Benötigte Dateien (GeoJSON, z. B. von github.com/nvkelso/natural-earth-vector/tree/master/geojson):
  ne_10m_admin_1_states_provinces.geojson, ne_10m_admin_0_countries.geojson,
  ne_10m_rivers_lake_centerlines.geojson, ne_10m_geography_regions_polys.geojson, ne_10m_lakes.geojson

Aufruf:  python3 scripts/build_maps.py <ordner-mit-geojson> > src/modules/germany/maps.json
"""
import json, math, os, sys

def rdp(pts, eps):
    if len(pts) < 3:
        return pts
    keep = [False] * len(pts)
    keep[0] = keep[-1] = True
    stack = [(0, len(pts) - 1)]
    while stack:
        a, b = stack.pop()
        (x1, y1), (x2, y2) = pts[a], pts[b]
        dx, dy = x2 - x1, y2 - y1
        n = math.hypot(dx, dy)
        best, idx = -1.0, -1
        for i in range(a + 1, b):
            x, y = pts[i]
            d = abs(dy * x - dx * y + x2 * y1 - y2 * x1) / n if n else math.hypot(x - x1, y - y1)
            if d > best:
                best, idx = d, i
        if best > eps:
            keep[idx] = True
            stack += [(a, idx), (idx, b)]
    return [p for p, k in zip(pts, keep) if k]

class Proj:
    def __init__(self, lon_min, lon_max, lat_min, lat_max, width):
        self.lon0, self.lat0 = lon_min, lat_max
        self.kx = width / (lon_max - lon_min)
        self.ky = self.kx / math.cos(math.radians((lat_min + lat_max) / 2))
        self.w, self.h = width, (lat_max - lat_min) * self.ky
    def __call__(self, lon, lat):
        return ((lon - self.lon0) * self.kx, (self.lat0 - lat) * self.ky)
    def info(self):
        return {"type": "equirectangular", "lon0": self.lon0, "lat0": self.lat0, "kx": round(self.kx, 5), "ky": round(self.ky, 5)}

def polys(geom):
    t = geom["type"]
    if t == "Polygon": return [geom["coordinates"]]
    if t == "MultiPolygon": return geom["coordinates"]
    return []

def lines(geom):
    t = geom["type"]
    if t == "LineString": return [geom["coordinates"]]
    if t == "MultiLineString": return geom["coordinates"]
    return []

def fmt(pts, close):
    return "M" + "L".join(f"{x:.1f},{y:.1f}" for x, y in pts) + ("Z" if close else "")

def ring_area(pts):
    return abs(sum(pts[i][0] * pts[i - 1][1] - pts[i - 1][0] * pts[i][1] for i in range(len(pts)))) / 2

def inside(x, y, ring):
    c = False
    j = len(ring) - 1
    for i in range(len(ring)):
        xi, yi = ring[i]; xj, yj = ring[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi + 1e-12) + xi:
            c = not c
        j = i
    return c

def seg_dist(px, py, ax, ay, bx, by):
    dx, dy = bx - ax, by - ay
    if dx == dy == 0: return math.hypot(px - ax, py - ay)
    t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(px - ax - t * dx, py - ay - t * dy)

def label_point(rings):
    """Punkt im größten Teilgebiet mit maximalem Abstand zum Rand (vereinfachtes "polylabel")."""
    ring = max(rings, key=ring_area)
    xs = [p[0] for p in ring]; ys = [p[1] for p in ring]
    best, bp = -1, (sum(xs) / len(xs), sum(ys) / len(ys))
    steps = 40
    for i in range(steps + 1):
        for j in range(steps + 1):
            x = min(xs) + (max(xs) - min(xs)) * i / steps
            y = min(ys) + (max(ys) - min(ys)) * j / steps
            if not inside(x, y, ring): continue
            d = min(seg_dist(x, y, *ring[k - 1], *ring[k]) for k in range(len(ring)))
            if d > best: best, bp = d, (x, y)
    return [round(bp[0], 1), round(bp[1], 1)]

def project_polys(geom, proj, eps, clamp=None, min_area=0.4):
    rings = []
    for poly in polys(geom):
        for k, ring in enumerate(poly):
            pts = [proj(lon, lat) for lon, lat in ring]
            if clamp:
                x0, y0, x1, y1 = clamp
                xs = [p[0] for p in pts]; ys = [p[1] for p in pts]
                if max(xs) < x0 or min(xs) > x1 or max(ys) < y0 or min(ys) > y1: continue
                pts = [(min(max(x, x0), x1), min(max(y, y0), y1)) for x, y in pts]
            pts = rdp(pts, eps)
            if len(pts) < 3 or ring_area(pts) < min_area: continue
            rings.append((pts, k == 0))
    return rings

def project_lines(geom, proj, eps, box):
    out = []
    x0, y0, x1, y1 = box
    for line in lines(geom):
        pts = [proj(lon, lat) for lon, lat in line]
        cur = []
        for x, y in pts:
            if x0 <= x <= x1 and y0 <= y <= y1: cur.append((x, y))
            else:
                if len(cur) > 1: out.append(rdp(cur, eps))
                cur = []
        if len(cur) > 1: out.append(rdp(cur, eps))
    return out

def load(d, name):
    return json.load(open(os.path.join(d, name + ".geojson"), encoding="utf-8"))["features"]

def iso2(p):
    for k in ("ISO_A2_EH", "ISO_A2", "iso_a2"):
        v = p.get(k)
        if v and v != "-99": return v
    return p.get("ADM0_A3")

def build_country_regions(countries, proj, eps, clamp, interactive):
    regions, background = [], []
    for f in countries:
        p = f["properties"]
        code = iso2(p)
        rings = project_polys(f["geometry"], proj, eps, clamp=clamp, min_area=1.0)
        if not rings: continue
        d = "".join(fmt(r, True) for r, _ in rings)
        name = p.get("NAME_DE") or p.get("NAME")
        if code in interactive:
            outer = [r for r, o in rings if o]
            regions.append({"id": code, "name": name, "d": d, "labelPoint": label_point(outer),
                            "area": round(sum(ring_area(r) for r in outer))})
        else:
            background.append({"id": code, "name": name, "d": d})
    return regions, background

def main():
    d = sys.argv[1]
    states = [f for f in load(d, "ne_10m_admin_1_states_provinces") if f["properties"].get("adm0_a3") == "DEU"]
    countries = load(d, "ne_10m_admin_0_countries")
    rivers = load(d, "ne_10m_rivers_lake_centerlines")
    regions_geo = load(d, "ne_10m_geography_regions_polys")
    lakes = load(d, "ne_10m_lakes")

    RIVERS = {"Rhein": "rhein", "Rhine": "rhein", "Elbe": "elbe", "Donau": "donau", "Danube": "donau", "Weser": "weser", "Main": "main"}
    RIVER_NAMES = {"rhein": "Rhein", "elbe": "Elbe", "donau": "Donau", "weser": "Weser", "main": "Main"}

    def physical(proj, box, eps):
        lines_by_id = {}
        for f in rivers:
            rid = RIVERS.get(f["properties"].get("name"))
            if not rid: continue
            for seg in project_lines(f["geometry"], proj, eps, box):
                lines_by_id.setdefault(rid, []).append(fmt(seg, False))
        river_out = [{"id": k, "name": RIVER_NAMES[k], "kind": "river", "d": "".join(v)} for k, v in sorted(lines_by_id.items())]
        areas = []
        for f in regions_geo:
            n = (f["properties"].get("NAME") or "").upper()
            if n == "ALPS":
                rings = project_polys(f["geometry"], proj, eps, clamp=box, min_area=2)
                if rings: areas.append({"id": "alpen", "name": "Alpen", "kind": "mountains", "d": "".join(fmt(r, True) for r, _ in rings), "labelPoint": label_point([r for r, o in rings if o])})
        for f in lakes:
            n = f["properties"].get("name") or ""
            if n in ("Bodensee", "Müritz"):
                rings = project_polys(f["geometry"], proj, eps * 0.5, min_area=0.2)
                if rings: areas.append({"id": n.lower().replace("ü", "ue"), "name": n, "kind": "lake", "d": "".join(fmt(r, True) for r, _ in rings)})
        return river_out, areas

    # ---- Karte 1: Deutschland mit Bundesländern ----
    p1 = Proj(5.3, 15.6, 47.0, 55.2, 600)
    box1 = (-30, -30, p1.w + 30, p1.h + 30)
    # Umgebung breiter zeichnen, damit Querformat-Bildschirme keinen harten Kartenrand zeigen
    bg1 = (-p1.w * 0.75, -p1.h * 0.35, p1.w * 1.75, p1.h * 1.25)
    st_regions = []
    for f in states:
        p = f["properties"]
        rings = project_polys(f["geometry"], p1, 0.3, min_area=0.15)
        outer = [r for r, o in rings if o]
        st_regions.append({"id": p["iso_3166_2"], "name": p["name"], "d": "".join(fmt(r, True) for r, _ in rings),
                           "labelPoint": label_point(outer), "area": round(sum(ring_area(r) for r in outer))})
    st_regions.sort(key=lambda r: r["id"])
    _, ctx = build_country_regions(countries, p1, 0.5, bg1, interactive=set())
    ctx = [c for c in ctx if c["id"] != "DE"]
    riv1, areas1 = physical(p1, bg1, 0.4)
    germany = {"id": "deutschland", "title": "Deutschland", "viewBox": f"0 0 {p1.w:.0f} {p1.h:.0f}", "projection": p1.info(),
               "regions": st_regions, "background": ctx, "lines": riv1, "areas": areas1,
               "seaLabels": [{"name": "Nordsee", "lat": 54.6, "lon": 6.6}, {"name": "Ostsee", "lat": 54.75, "lon": 13.9}]}

    # ---- Karte 2: Deutschland und Nachbarländer ----
    p2 = Proj(-5.0, 24.5, 42.4, 58.0, 760)
    box2 = (-p2.w * 0.35, -p2.h * 0.25, p2.w * 1.35, p2.h * 1.25)
    interactive = {"DE", "DK", "PL", "CZ", "AT", "CH", "FR", "LU", "BE", "NL", "IT", "HU", "SK", "SE", "GB", "SI", "LI", "NO", "LT"}
    regs, bg = build_country_regions(countries, p2, 0.45, box2, interactive)
    regs.sort(key=lambda r: r["id"])
    riv2, areas2 = physical(p2, box2, 0.5)
    europe = {"id": "europa", "title": "Deutschland und seine Nachbarn", "viewBox": f"0 0 {p2.w:.0f} {p2.h:.0f}", "projection": p2.info(),
              "regions": regs, "background": bg, "lines": riv2, "areas": [a for a in areas2 if a["kind"] == "mountains"],
              "seaLabels": [{"name": "Nordsee", "lat": 55.6, "lon": 3.4}, {"name": "Ostsee", "lat": 55.3, "lon": 16.2}]}

    # Beschriftungspunkte, die sonst mit kleinen Nachbargebieten kollidieren (Brandenburg umschließt Berlin)
    for r in germany["regions"]:
        if r["id"] == "DE-BB":
            r["labelPoint"] = [478.0, 300.0]
    json.dump({"source": "Natural Earth (Public Domain), vereinfacht mit scripts/build_maps.py", "maps": [germany, europe]},
              sys.stdout, ensure_ascii=False, separators=(",", ":"))

main()
