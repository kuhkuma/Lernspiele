/**
 * Interaktive SVG-Karte: Antippen/Klicken/Tastatur, Zoom (Knöpfe, Mausrad, zwei Finger), Verschieben,
 * automatisches Zentrieren, Beschriftungen, Hauptstadtpunkte, Flüsse und Gebirge.
 * Kleine Gebiete (z. B. Berlin, Bremen, Hamburg, Saarland) bekommen vergrößerte Tippflächen.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { MapAsset } from "../schemas/module";

export type Box = [number, number, number, number];

export interface MapMarker {
  id: string;
  lat: number;
  lon: number;
  label?: string;
  kind?: "capital" | "pin";
}

export interface MapViewProps {
  map: MapAsset;
  ariaLabel: string;
  regionClass?: (id: string) => string | undefined;
  selectable?: ReadonlySet<string> | "all" | "none";
  onSelect?: (regionId: string) => void;
  labelFor?: (regionId: string) => string | undefined;
  markers?: MapMarker[];
  showLines?: boolean;
  showAreas?: boolean;
  showSeas?: boolean;
  activeFeature?: string;
  onSelectFeature?: (id: string) => void;
  /** Zusätzliche Klassen für Flüsse und Flächen (richtig/falsch/Hinweis) */
  featureClass?: (id: string) => string | undefined;
  /** Gebiete, auf die die Karte automatisch zoomt */
  focus?: string[];
  /** Zusätzliche Ebene (z. B. Zug), bekommt die Projektion */
  overlay?: (p: { project: (lat: number, lon: number) => [number, number]; scale: number }) => ReactNode;
  height?: number | string;
  /** Gebiete, die gar nicht gezeichnet werden (z. B. noch nicht gelegte Puzzleteile) */
  hidden?: ReadonlySet<string>;
  svgRef?: (el: SVGSVGElement | null) => void;
  children?: ReactNode;
}

const SMALL_AREA = 2000;
const bboxCache = new Map<string, Box>();

/** Begrenzungsrahmen eines Pfads aus absoluten M/L-Koordinaten. */
export function pathBBox(d: string): Box {
  const cached = bboxCache.get(d);
  if (cached) return cached;
  const nums = d.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (let i = 0; i + 1 < nums.length; i += 2) {
    const x = nums[i] as number;
    const y = nums[i + 1] as number;
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  const box: Box = [x0, y0, x1 - x0, y1 - y0];
  bboxCache.set(d, box);
  return box;
}

export function unionBox(boxes: Box[]): Box | null {
  if (!boxes.length) return null;
  let x0 = Infinity,
    y0 = Infinity,
    x1 = -Infinity,
    y1 = -Infinity;
  for (const [x, y, w, h] of boxes) {
    x0 = Math.min(x0, x);
    y0 = Math.min(y0, y);
    x1 = Math.max(x1, x + w);
    y1 = Math.max(y1, y + h);
  }
  return [x0, y0, x1 - x0, y1 - y0];
}

export function parseViewBox(vb: string): Box {
  const [a, b, c, d] = vb.split(/\s+/).map(Number);
  return [a ?? 0, b ?? 0, c ?? 100, d ?? 100];
}

export function projector(map: MapAsset) {
  const p = map.projection;
  return (lat: number, lon: number): [number, number] => [(lon - p.lon0) * p.kx, (p.lat0 - lat) * p.ky];
}

function fitBox(target: Box, full: Box, aspect: number, minFrac = 0.3, padFrac = 0.25): Box {
  let [x, y, w, h] = target;
  const pad = Math.max(w, h) * padFrac + 10;
  x -= pad;
  y -= pad;
  w += 2 * pad;
  h += 2 * pad;
  w = Math.max(w, full[2] * minFrac);
  h = Math.max(h, full[3] * minFrac);
  // an das Seitenverhältnis des Kartenfensters anpassen
  if (w / h > aspect) {
    const nh = w / aspect;
    y -= (nh - h) / 2;
    h = nh;
  } else {
    const nw = h * aspect;
    x -= (nw - w) / 2;
    w = nw;
  }
  return clampBox([x + 0, y, w, h], full);
}

function clampBox(b: Box, full: Box): Box {
  let [x, y, w, h] = b;
  // Herauszoomen nur so weit, bis die Karte in einer Richtung ganz zu sehen ist (nie in beiden zu klein)
  const f0 = Math.max((full[2] * 1.15) / w, (full[3] * 1.15) / h);
  if (f0 < 1) {
    x += (w - w * f0) / 2;
    y += (h - h * f0) / 2;
    w *= f0;
    h *= f0;
  }
  const minW = full[2] * 0.08;
  if (w < minW) {
    const f = minW / w;
    x -= (minW - w) / 2;
    y -= (h * f - h) / 2;
    w = minW;
    h *= f;
  }
  const mx = full[2] * 0.25;
  const my = full[3] * 0.25;
  // Ist der Ausschnitt breiter/höher als die Karte samt Rand, wird er mittig ausgerichtet
  x = w > full[2] + 2 * mx ? full[0] + (full[2] - w) / 2 : Math.min(Math.max(x, full[0] - mx), full[0] + full[2] + mx - w);
  y = h > full[3] + 2 * my ? full[1] + (full[3] - h) / 2 : Math.min(Math.max(y, full[1] - my), full[1] + full[3] + my - h);
  return [x, y, w, h];
}

interface LabelItem {
  key: string;
  x: number;
  y: number;
  text: string;
  size: number;
}

/** Beschriftungen ohne Überlappung: wichtigere zuerst, verdeckte werden erst beim Hineinzoomen sichtbar. Gleiche Texte nur einmal. */
export function placeLabels(items: LabelItem[], scale: number): LabelItem[] {
  const placed: { x0: number; y0: number; x1: number; y1: number; item: LabelItem }[] = [];
  const pad = 2 * scale;
  for (const it of items) {
    const w = it.text.length * it.size * 0.56;
    const h = it.size * 1.05;
    const box = { x0: it.x - w / 2 - pad, x1: it.x + w / 2 + pad, y0: it.y - h / 2 - pad, y1: it.y + h / 2 + pad };
    const dup = placed.some((p) => p.item.text === it.text && Math.hypot(p.item.x - it.x, p.item.y - it.y) < 40 * scale);
    const hit = placed.some((p) => box.x0 < p.x1 && box.x1 > p.x0 && box.y0 < p.y1 && box.y1 > p.y0);
    if (!dup && !hit) placed.push({ ...box, item: it });
  }
  return placed.map((p) => p.item);
}

export function MapView(props: MapViewProps) {
  const { map, selectable = "none", onSelect, labelFor, regionClass, focus, hidden } = props;
  const full = useMemo(() => parseViewBox(map.viewBox), [map.viewBox]);
  const project = useMemo(() => projector(map), [map]);
  const wrapRef = useRef<HTMLDivElement>(null);
  const svgEl = useRef<SVGSVGElement | null>(null);
  const [size, setSize] = useState<[number, number]>([600, 600]);
  const [vb, setVb] = useState<Box>(full);
  const vbRef = useRef(vb);
  vbRef.current = vb;
  const anim = useRef<number | undefined>(undefined);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setSize([el.clientWidth || 600, el.clientHeight || 600]));
    ro.observe(el);
    setSize([el.clientWidth || 600, el.clientHeight || 600]);
    return () => ro.disconnect();
  }, []);

  const aspect = size[0] / Math.max(1, size[1]);
  const homeBox = useMemo(() => fitBox([full[0] + 10, full[1] + 10, full[2] - 20, full[3] - 20], full, aspect, 0.9, 0), [full, aspect]);

  const animateTo = useCallback((target: Box) => {
    if (anim.current) cancelAnimationFrame(anim.current);
    const reduced = document.documentElement.classList.contains("reduced-motion") || window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    const from = vbRef.current;
    if (reduced) {
      setVb(target);
      return;
    }
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 450);
      const e = 1 - Math.pow(1 - k, 3);
      setVb(from.map((v, i) => v + ((target[i] as number) - v) * e) as Box);
      if (k < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, []);

  const focusKey = focus?.join(",") ?? "";
  useEffect(() => {
    const ids = focusKey ? focusKey.split(",") : [];
    const boxes = map.regions.filter((r) => ids.includes(r.id)).map((r) => pathBBox(r.d));
    const u = unionBox(boxes);
    animateTo(u ? fitBox(u, full, aspect) : homeBox);
  }, [focusKey, map, full, aspect, homeBox, animateTo]);

  const scale = vb[2] / Math.max(1, size[0]); // SVG-Einheiten pro Bildschirmpixel

  // ---------- Zoom & Verschieben ----------
  const zoomAt = (factor: number, cx?: number, cy?: number) => {
    const [x, y, w, h] = vbRef.current;
    const px = cx ?? x + w / 2;
    const py = cy ?? y + h / 2;
    const nw = w * factor;
    const nh = h * factor;
    setVb(clampBox([px - (px - x) * factor, py - (py - y) * factor, nw, nh], full));
  };
  const toSvg = (clientX: number, clientY: number): [number, number] => {
    const r = wrapRef.current?.getBoundingClientRect();
    const [x, y, w, h] = vbRef.current;
    if (!r) return [x, y];
    // preserveAspectRatio="xMidYMid meet" berücksichtigen
    const s = Math.max(w / r.width, h / r.height);
    const ox = (r.width * s - w) / 2;
    const oy = (r.height * s - h) / 2;
    return [x - ox + (clientX - r.left) * s, y - oy + (clientY - r.top) * s];
  };

  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const dragState = useRef<{ moved: number; pinch?: number }>({ moved: 0 });
  const suppressClick = useRef(false);

  const onPointerDown = (e: React.PointerEvent) => {
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) dragState.current = { moved: 0 };
    if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      dragState.current.pinch = Math.hypot(a.x - b.x, a.y - b.y);
    }
  };
  const onPointerMove = (e: React.PointerEvent) => {
    const prev = pointers.current.get(e.pointerId);
    if (!prev) return;
    const cur = { x: e.clientX, y: e.clientY };
    pointers.current.set(e.pointerId, cur);
    if (pointers.current.size === 2 && dragState.current.pinch) {
      const [a, b] = [...pointers.current.values()] as [{ x: number; y: number }, { x: number; y: number }];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const [cx, cy] = toSvg((a.x + b.x) / 2, (a.y + b.y) / 2);
      zoomAt(dragState.current.pinch / d, cx, cy);
      dragState.current.pinch = d;
      dragState.current.moved += 20;
      return;
    }
    const dx = cur.x - prev.x;
    const dy = cur.y - prev.y;
    dragState.current.moved += Math.abs(dx) + Math.abs(dy);
    if (dragState.current.moved > 8) {
      const r = wrapRef.current?.getBoundingClientRect();
      const [x, y, w, h] = vbRef.current;
      const s = r ? Math.max(w / r.width, h / r.height) : 1;
      setVb(clampBox([x - dx * s, y - dy * s, w, h], full));
      if (!(e.target as Element).hasPointerCapture?.(e.pointerId)) (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
    }
  };
  const onPointerUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    if (dragState.current.moved > 8) {
      suppressClick.current = true;
      setTimeout(() => (suppressClick.current = false), 50);
    }
    if (pointers.current.size < 2) dragState.current.pinch = undefined;
  };
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [cx, cy] = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY > 0 ? 1.15 : 1 / 1.15, cx, cy);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isSelectable = (id: string) => selectable === "all" || (selectable !== "none" && selectable.has(id));
  const select = (id: string) => {
    if (suppressClick.current || !onSelect || !isSelectable(id)) return;
    onSelect(id);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    const [x, y, w, h] = vbRef.current;
    const step = w * 0.12;
    const moves: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
    if (e.target !== e.currentTarget) return;
    if (moves[e.key]) {
      e.preventDefault();
      const [dx, dy] = moves[e.key] as [number, number];
      setVb(clampBox([x + dx, y + dy, w, h], full));
    } else if (e.key === "+" || e.key === "=") zoomAt(1 / 1.3);
    else if (e.key === "-") zoomAt(1.3);
  };

  const fs = 13 * scale;
  const regions = map.regions.filter((r) => !hidden?.has(r.id));
  const small = regions.filter((r) => (r.area ?? Infinity) < SMALL_AREA && r.labelPoint && isSelectable(r.id));

  return (
    <div
      ref={wrapRef}
      className="mapview"
      style={{ height: props.height ?? "min(68vh, 640px)" }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      tabIndex={0}
      onKeyDown={onKeyDown}
      role="group"
      aria-label={`${props.ariaLabel}. Mit Pfeiltasten verschieben, mit Plus und Minus zoomen, mit Tab Gebiete auswählen.`}
    >
      <div className="map-controls no-print">
        <button type="button" className="btn btn-ghost" onClick={() => zoomAt(1 / 1.4)} aria-label="Hineinzoomen">
          +
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => zoomAt(1.4)} aria-label="Herauszoomen">
          −
        </button>
        <button type="button" className="btn btn-ghost" onClick={() => animateTo(homeBox)} aria-label="Ganze Karte zeigen">
          ⤢
        </button>
      </div>
      <svg
        ref={(el) => {
          svgEl.current = el;
          props.svgRef?.(el);
        }}
        viewBox={vb.map((v) => v.toFixed(2)).join(" ")}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern id="pat-mountains" width="14" height="10" patternUnits="userSpaceOnUse">
            <rect width="14" height="10" fill="#d8cdb4" />
            <path d="M1 9l4-6 4 6M7 9l3-4 3 4" fill="none" stroke="#8a7a5a" strokeWidth="0.9" />
          </pattern>
          <pattern id="pat-correct" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#a8d99a" />
            <path d="M0 8L8 0" stroke="#2f7d32" strokeWidth="1.5" />
          </pattern>
          <pattern id="pat-wrong" width="8" height="8" patternUnits="userSpaceOnUse">
            <rect width="8" height="8" fill="#f6b6a6" />
            <circle cx="4" cy="4" r="1.6" fill="#b5432b" />
          </pattern>
        </defs>
        <rect x={full[0] - full[2]} y={full[1] - full[3]} width={full[2] * 3} height={full[3] * 3} fill="#bfe0ee" />
        {map.background.map((b) => (
          <path key={`bg-${b.id}`} className="bg" d={b.d} />
        ))}
        {regions.map((r) => {
          const sel = isSelectable(r.id);
          const name = labelFor?.(r.id);
          return (
            <path
              key={r.id}
              d={r.d}
              data-region={r.id}
              className={`region ${sel ? "selectable" : ""} ${regionClass?.(r.id) ?? ""}`}
              onClick={sel ? () => select(r.id) : undefined}
              tabIndex={sel ? 0 : undefined}
              role={sel ? "button" : undefined}
              aria-label={sel ? (name ?? "Gebiet ohne Beschriftung – antippen zum Auswählen") : undefined}
              onKeyDown={
                sel
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        select(r.id);
                      }
                    }
                  : undefined
              }
            />
          );
        })}
        {props.showAreas !== false &&
          map.areas.map((a) => (
            <path
              key={`a-${a.id}`}
              d={a.d}
              className={`${a.kind === "lake" ? "lake" : "mountains"} ${props.activeFeature === a.id ? "area-active" : ""} ${props.featureClass?.(a.id) ?? ""}`}
              onClick={props.onSelectFeature ? () => !suppressClick.current && props.onSelectFeature?.(a.id) : undefined}
              style={{ pointerEvents: props.onSelectFeature ? "auto" : "none", cursor: props.onSelectFeature ? "pointer" : undefined }}
              data-feature={a.id}
              tabIndex={props.onSelectFeature ? 0 : undefined}
              role={props.onSelectFeature ? "button" : undefined}
              aria-label={props.onSelectFeature ? (a.kind === "lake" ? "See" : "Gebirge") : undefined}
              onKeyDown={props.onSelectFeature ? (e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), props.onSelectFeature?.(a.id)) : undefined}
            />
          ))}
        {props.showLines &&
          map.lines.map((l) => (
            <g key={`l-${l.id}`}>
              <path d={l.d} className={`river ${props.activeFeature === l.id ? "is-active" : ""} ${props.featureClass?.(l.id) ?? ""}`} />
              {props.onSelectFeature && (
                <path
                  d={l.d}
                  className="river-hit"
                  data-feature={l.id}
                  onClick={() => !suppressClick.current && props.onSelectFeature?.(l.id)}
                  tabIndex={0}
                  role="button"
                  aria-label="Fluss"
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), props.onSelectFeature?.(l.id))}
                />
              )}
            </g>
          ))}
        {small.map((r) => {
          const [x, y] = r.labelPoint as [number, number];
          return (
            <circle
              key={`hit-${r.id}`}
              cx={x}
              cy={y}
              r={Math.max(16 * scale, 3)}
              className={`small-hit ${regionClass?.(r.id) ?? ""}`}
              onClick={() => select(r.id)}
              data-region-hit={r.id}
              aria-hidden="true"
            />
          );
        })}
        {props.showSeas !== false &&
          map.seaLabels.map((s) => {
            const [x, y] = project(s.lat, s.lon);
            return (
              <text key={`sea-${s.name}`} x={x} y={y} className="sea-label" fontSize={fs * 1.05}>
                {s.name}
              </text>
            );
          })}
        {props.markers?.map((m) => {
          const [x, y] = project(m.lat, m.lon);
          return (
            <g key={`m-${m.id}`} pointerEvents="none">
              {m.kind === "pin" ? (
                <path d={`M${x} ${y}l${-6 * scale} ${-14 * scale}a${7 * scale} ${7 * scale} 0 1 1 ${12 * scale} 0z`} fill="#e8664a" stroke="#2b3a3a" strokeWidth={1.5 * scale} />
              ) : (
                <circle cx={x} cy={y} r={4.5 * scale} className="capital" />
              )}
            </g>
          );
        })}
        {placeLabels(
          [
            ...(labelFor
              ? regions.flatMap((r) => {
                  const t = labelFor(r.id);
                  return t && r.labelPoint ? [{ key: `lbl-${r.id}`, x: r.labelPoint[0], y: r.labelPoint[1], text: t, size: fs }] : [];
                })
              : []),
            ...(props.markers ?? []).flatMap((m) => {
              if (!m.label) return [];
              const [x, y] = project(m.lat, m.lon);
              return [{ key: `ml-${m.id}`, x, y: y - 11 * scale, text: m.label, size: fs * 0.9 }];
            }),
          ],
          scale,
        ).map((l) => (
          <text key={l.key} x={l.x} y={l.y} className="label" fontSize={l.size}>
            {l.text}
          </text>
        ))}
        {props.overlay?.({ project, scale })}
        {props.children}
      </svg>
    </div>
  );
}
