/**
 * Zeichnet Flaggen aus der Modulbeschreibung (Form + Farben).
 * Barrierefreier Modus: Jede Farbe bekommt zusätzlich ein Muster und die Farbnamen stehen darunter –
 * Flaggen sind dann nicht nur über Farbe unterscheidbar.
 */
import { useId } from "react";
import type { Flag as FlagSpec, FlagColor } from "../schemas/module";

const PATTERNS = ["dots", "lines", "cross", "diag", "wave", "grid", "none"] as const;
type Pattern = (typeof PATTERNS)[number];

/** Gleicher Farbname → gleiches Muster, damit Muster lernbar sind. */
function patternFor(name: string): Pattern {
  const n = name.toLowerCase();
  if (n.includes("weiß") || n.includes("weiss")) return "none";
  if (n.includes("rot")) return "dots";
  if (n.includes("hellblau")) return "wave";
  if (n.includes("blau")) return "lines";
  if (n.includes("gelb") || n.includes("gold")) return "diag";
  if (n.includes("schwarz")) return "grid";
  if (n.includes("grün")) return "cross";
  let h = 0;
  for (const c of n) h = (h * 31 + c.charCodeAt(0)) % 997;
  return PATTERNS[h % 6] as Pattern;
}

export function flagColors(f: FlagSpec): FlagColor[] {
  if (f.layout === "horizontal" || f.layout === "vertical") return f.colors;
  if (f.layout === "hoist-triangle") return [f.top, f.bottom, f.triangle];
  return [f.field, f.cross];
}

export function flagDescription(f: FlagSpec): string {
  const names = flagColors(f).map((c) => c.name);
  switch (f.layout) {
    case "horizontal":
      return `Querstreifen: ${names.join(" – ")} (von oben nach unten)`;
    case "vertical":
      return `Längsstreifen: ${names.join(" – ")} (von links nach rechts)`;
    case "nordic-cross":
      return `${f.cross.name}es Kreuz, zur Fahnenstange verschoben, auf ${f.field.name}`;
    case "centered-cross":
      return `${f.cross.name}es Kreuz in der Mitte auf ${f.field.name}`;
    case "hoist-triangle":
      return `Oben ${f.top.name}, unten ${f.bottom.name}, Dreieck an der Stange ${f.triangle.name}`;
  }
}

interface Part {
  d: string;
  color: FlagColor;
}

export function flagParts(f: FlagSpec, w: number, h: number): Part[] {
  const rect = (x: number, y: number, rw: number, rh: number) => `M${x} ${y}h${rw}v${rh}h${-rw}z`;
  switch (f.layout) {
    case "horizontal":
      return f.colors.map((c, i) => ({ d: rect(0, (h / f.colors.length) * i, w, h / f.colors.length), color: c }));
    case "vertical":
      return f.colors.map((c, i) => ({ d: rect((w / f.colors.length) * i, 0, w / f.colors.length, h), color: c }));
    case "nordic-cross": {
      const t = h / 7;
      const cx = (w * 12) / 37;
      return [
        { d: rect(0, 0, w, h), color: f.field },
        { d: `${rect(cx - t, 0, 2 * t, h)}${rect(0, h / 2 - t, w, 2 * t)}`, color: f.cross },
      ];
    }
    case "centered-cross": {
      const arm = h * 0.6;
      const t = h * 0.19;
      return [
        { d: rect(0, 0, w, h), color: f.field },
        { d: `${rect(w / 2 - t / 2, h / 2 - arm / 2, t, arm)}${rect(w / 2 - arm / 2, h / 2 - t / 2, arm, t)}`, color: f.cross },
      ];
    }
    case "hoist-triangle":
      return [
        { d: rect(0, 0, w, h / 2), color: f.top },
        { d: rect(0, h / 2, w, h / 2), color: f.bottom },
        { d: `M0 0L${w / 2} ${h / 2}L0 ${h}z`, color: f.triangle },
      ];
  }
}

export function PatternDefs({ prefix }: { prefix: string }) {
  const stroke = "rgba(0,0,0,0.45)";
  return (
    <defs>
      <pattern id={`${prefix}-dots`} width="8" height="8" patternUnits="userSpaceOnUse">
        <circle cx="4" cy="4" r="1.8" fill="rgba(255,255,255,0.75)" />
      </pattern>
      <pattern id={`${prefix}-lines`} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 4h8" stroke="rgba(255,255,255,0.6)" strokeWidth="1.6" />
      </pattern>
      <pattern id={`${prefix}-wave`} width="12" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 4q3-3 6 0t6 0" fill="none" stroke={stroke} strokeWidth="1.3" />
      </pattern>
      <pattern id={`${prefix}-diag`} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 8L8 0" stroke={stroke} strokeWidth="1.3" />
      </pattern>
      <pattern id={`${prefix}-grid`} width="8" height="8" patternUnits="userSpaceOnUse">
        <path d="M0 0h8v8" fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.2" />
      </pattern>
      <pattern id={`${prefix}-cross`} width="10" height="10" patternUnits="userSpaceOnUse">
        <path d="M3 5h4M5 3v4" stroke="rgba(255,255,255,0.7)" strokeWidth="1.4" />
      </pattern>
    </defs>
  );
}

export function Flag({ flag, width = 96, accessible = false, label, showCaption }: { flag: FlagSpec; width?: number; accessible?: boolean; label?: string; showCaption?: boolean }) {
  const uid = useId().replace(/:/g, "");
  const [rw, rh] = flag.ratio;
  const W = 120;
  const H = (W * rh) / rw;
  const parts = flagParts(flag, W, H);
  const desc = flagDescription(flag);
  return (
    <span style={{ display: "inline-flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
      <svg viewBox={`0 0 ${W} ${H}`} width={width} height={(width * rh) / rw} role="img" aria-label={label ? `Flagge: ${label}` : `Flagge – ${desc}`} style={{ borderRadius: 4, boxShadow: "0 0 0 1.5px rgba(0,0,0,0.25)", background: "#fff" }}>
        {accessible && <PatternDefs prefix={uid} />}
        {parts.map((p, i) => (
          <g key={i}>
            <path d={p.d} fill={p.color.hex} fillRule="evenodd" />
            {accessible && patternFor(p.color.name) !== "none" && <path d={p.d} fill={`url(#${uid}-${patternFor(p.color.name)})`} fillRule="evenodd" />}
          </g>
        ))}
      </svg>
      {(accessible || showCaption) && (
        <span className="small" style={{ maxWidth: Math.max(width, 140), textAlign: "center", lineHeight: 1.2 }}>
          {desc}
        </span>
      )}
    </span>
  );
}
