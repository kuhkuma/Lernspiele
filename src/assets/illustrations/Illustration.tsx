/**
 * Eigene, handgezeichnete Vektor-Illustrationen (64×64) im einheitlichen LERNIVERSUM-Stil:
 * flache Formen, warme Palette, dunkle runde Konturen. Keine externen Bilder.
 */
import type { ReactElement } from "react";
import type { IllustrationId } from "./ids";

const INK = "#2b3a3a";
const P = {
  teal: "#1f5e5b",
  tealL: "#5fa39d",
  cream: "#fbf3e4",
  sand: "#efe2c8",
  sun: "#f2b134",
  sunL: "#fbd77a",
  coral: "#e8664a",
  coralL: "#f4a08a",
  sky: "#8fc9e8",
  skyL: "#cfe9f6",
  leaf: "#6aa84f",
  leafL: "#a9d58f",
  brown: "#9a6a43",
  brownL: "#c89a6a",
  grey: "#a9b4b3",
  greyL: "#dfe5e4",
  white: "#ffffff",
  purple: "#8c6bb1",
  red: "#d9483b",
};

const g = (children: ReactElement | ReactElement[]) => (
  <g stroke={INK} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round">
    {children}
  </g>
);

const ART: Record<IllustrationId, () => ReactElement> = {
  train: () =>
    g([
      <rect key="1" x="8" y="22" width="34" height="22" rx="4" fill={P.coral} />,
      <rect key="2" x="12" y="26" width="10" height="8" rx="2" fill={P.skyL} />,
      <rect key="3" x="26" y="26" width="10" height="8" rx="2" fill={P.skyL} />,
      <path key="4" d="M42 30h10a4 4 0 0 1 4 4v10H42z" fill={P.teal} />,
      <rect key="5" x="44" y="18" width="6" height="12" rx="1" fill={P.grey} />,
      <circle key="6" cx="16" cy="47" r="5" fill={P.sun} />,
      <circle key="7" cx="32" cy="47" r="5" fill={P.sun} />,
      <circle key="8" cx="49" cy="47" r="5" fill={P.sun} />,
      <path key="9" d="M4 54h56" />,
      <circle key="10" cx="47" cy="11" r="3" fill={P.greyL} />,
      <circle key="11" cx="53" cy="7" r="2" fill={P.greyL} />,
    ]),
  mountain: () =>
    g([
      <path key="1" d="M4 52 24 18l12 18 6-8 18 24z" fill={P.tealL} />,
      <path key="2" d="m24 18-6 10 4-2 3 3 4-3z" fill={P.white} />,
      <path key="3" d="m42 28-4 5 3-1 2 2 3-2z" fill={P.white} />,
      <circle key="4" cx="50" cy="13" r="5" fill={P.sun} />,
      <path key="5" d="M4 52h56" />,
    ]),
  castle: () =>
    g([
      <path key="1" d="M14 52V26h36v26z" fill={P.sand} />,
      <path key="2" d="M10 52V18h10v34M44 52V18h10v34" fill={P.sunL} />,
      <path key="3" d="M8 18l7-10 7 10zM42 18l7-10 7 10z" fill={P.coral} />,
      <path key="4" d="M27 52V40a5 5 0 0 1 10 0v12z" fill={P.brown} />,
      <rect key="5" x="13" y="24" width="4" height="6" rx="2" fill={P.teal} />,
      <rect key="6" x="47" y="24" width="4" height="6" rx="2" fill={P.teal} />,
      <path key="7" d="M14 26v-4h4v4h4v-4h4v4h4v-4h4v4h4v-4h4v4" fill="none" />,
    ]),
  palace: () =>
    g([
      <rect key="1" x="6" y="30" width="52" height="22" fill={P.sunL} />,
      <path key="2" d="M22 30c0-10 20-10 20 0z" fill={P.tealL} />,
      <path key="3" d="M32 20v-6" />,
      <circle key="4" cx="32" cy="13" r="2" fill={P.sun} />,
      <path key="5" d="M4 30h56" />,
      ...[11, 19, 27, 37, 45, 53].map((x) => <rect key={`w${x}`} x={x - 2} y="36" width="4" height="8" rx="2" fill={P.white} />),
      <path key="6" d="M4 52h56" />,
    ]),
  harbor: () =>
    g([
      <path key="1" d="M4 44h56v12H4z" fill={P.sky} />,
      <path key="2" d="M14 40h30l-4 8H18z" fill={P.coral} />,
      <rect key="3" x="22" y="32" width="12" height="8" fill={P.white} />,
      <path key="4" d="M48 44V18M48 20l-10 8M48 20h8" fill="none" />,
      <rect key="5" x="52" y="22" width="6" height="6" fill={P.sun} />,
      <path key="6" d="M8 52q4-3 8 0t8 0 8 0 8 0 8 0 8 0" fill="none" stroke={P.white} />,
    ]),
  lighthouse: () =>
    g([
      <path key="1" d="M24 52 27 20h10l3 32z" fill={P.white} />,
      <path key="2" d="M25.5 36h13l1 8h-15z" fill={P.coral} />,
      <path key="3" d="M26.5 26h11l.6 6H25.9z" fill={P.coral} />,
      <rect key="4" x="26" y="12" width="12" height="8" rx="1" fill={P.sunL} />,
      <path key="5" d="M24 12l8-6 8 6z" fill={P.teal} />,
      <path key="6" d="M40 15l16-5M40 17l16 4" stroke={P.sun} />,
      <path key="7" d="M4 52h56v6H4z" fill={P.sky} />,
    ]),
  gate: () =>
    g([
      <rect key="1" x="8" y="20" width="48" height="8" fill={P.sand} />,
      ...[10, 19, 28, 37, 46].map((x) => <rect key={`c${x}`} x={x} y="28" width="5" height="24" fill={P.sand} />),
      <path key="2" d="M26 20l2-6h8l2 6z" fill={P.sunL} />,
      <path key="3" d="M24 12h16" />,
      <circle key="4" cx="32" cy="9" r="3" fill={P.teal} />,
      <path key="5" d="M4 52h56" />,
    ]),
  cathedral: () =>
    g([
      <path key="1" d="M14 52V24l6-14 6 14v28zM38 52V24l6-14 6 14v28z" fill={P.grey} />,
      <rect key="2" x="26" y="32" width="12" height="20" fill={P.greyL} />,
      <path key="3" d="M29 52v-8a3 3 0 0 1 6 0v8z" fill={P.brown} />,
      <circle key="4" cx="20" cy="30" r="3" fill={P.sky} />,
      <circle key="5" cx="44" cy="30" r="3" fill={P.sky} />,
      <path key="6" d="M4 52h56" />,
    ]),
  windmill: () =>
    g([
      <path key="1" d="M24 52 27 26h10l3 26z" fill={P.coral} />,
      <path key="2" d="M26 26l6-6 6 6z" fill={P.brown} />,
      <path key="3" d="M32 22 18 8l-3 3 14 14zM32 22l14-14 3 3-14 14zM32 22 46 36l-3 3-14-14zM32 22 18 36l-3-3 14-14z" fill={P.cream} />,
      <circle key="4" cx="32" cy="22" r="2.5" fill={P.sun} />,
      <path key="5" d="M30 52v-7h4v7z" fill={P.brown} />,
      <path key="6" d="M4 52h56" />,
    ]),
  bicycle: () =>
    g([
      <circle key="1" cx="16" cy="40" r="11" fill="none" />,
      <circle key="2" cx="48" cy="40" r="11" fill="none" />,
      <path key="3" d="M16 40l10-16h16l6 16M26 24l8 16 8-16M34 40H16" fill="none" stroke={P.teal} strokeWidth={3} />,
      <path key="4" d="M24 20h6M42 24l-2-6h6" fill="none" />,
      <circle key="5" cx="16" cy="40" r="2" fill={INK} />,
      <circle key="6" cx="48" cy="40" r="2" fill={INK} />,
    ]),
  car: () =>
    g([
      <path key="1" d="M8 42v-8l6-2 6-10h20l8 10h6a4 4 0 0 1 4 4v6z" fill={P.sky} />,
      <path key="2" d="M22 24h8v8H17zM34 24h5l6 8H34z" fill={P.white} />,
      <circle key="3" cx="18" cy="44" r="6" fill={INK} />,
      <circle key="4" cx="46" cy="44" r="6" fill={INK} />,
      <circle key="5" cx="18" cy="44" r="2" fill={P.grey} />,
      <circle key="6" cx="46" cy="44" r="2" fill={P.grey} />,
      <circle key="7" cx="56" cy="37" r="1.5" fill={P.sun} />,
    ]),
  grapes: () =>
    g([
      <path key="1" d="M32 14c2-5 8-7 12-5-2 4-6 6-12 5z" fill={P.leaf} />,
      <path key="2" d="M32 10v8" />,
      ...[
        [26, 22], [38, 22], [32, 26], [22, 30], [42, 30], [28, 34], [36, 34], [32, 42], [26, 42], [38, 42], [32, 50],
      ].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="5.5" fill={P.purple} />),
    ]),
  bear: () =>
    g([
      <circle key="1" cx="18" cy="18" r="7" fill={P.brown} />,
      <circle key="2" cx="46" cy="18" r="7" fill={P.brown} />,
      <circle key="3" cx="32" cy="34" r="20" fill={P.brown} />,
      <ellipse key="4" cx="32" cy="42" rx="9" ry="7" fill={P.brownL} />,
      <circle key="5" cx="25" cy="30" r="2" fill={INK} />,
      <circle key="6" cx="39" cy="30" r="2" fill={INK} />,
      <ellipse key="7" cx="32" cy="39" rx="3" ry="2" fill={INK} />,
      <path key="8" d="M29 44q3 3 6 0" fill="none" />,
    ]),
  horse: () =>
    g([
      <path key="1" d="M20 54V38c-6-2-8-8-6-14l10-14 4 6 8 2c6 4 6 10 2 14l-6 4v18z" fill={P.brownL} />,
      <path key="2" d="M24 10c-4 4-6 10-4 16" fill="none" stroke={P.brown} strokeWidth={4} />,
      <circle key="3" cx="30" cy="22" r="2" fill={INK} />,
      <circle key="4" cx="40" cy="31" r="1.5" fill={INK} />,
    ]),
  book: () =>
    g([
      <path key="1" d="M8 16c8-3 16-3 24 2v34c-8-5-16-5-24-2z" fill={P.white} />,
      <path key="2" d="M56 16c-8-3-16-3-24 2v34c8-5 16-5 24-2z" fill={P.cream} />,
      <path key="3" d="M13 24c5-1 10-1 14 1M13 30c5-1 10-1 14 1M13 36c5-1 10-1 14 1M37 25c4-2 9-2 14-1M37 31c4-2 9-2 14-1" fill="none" stroke={P.grey} />,
      <path key="4" d="M44 10v14l3-3 3 3V10" fill={P.coral} />,
    ]),
  skyscraper: () =>
    g([
      <rect key="1" x="10" y="26" width="14" height="28" fill={P.greyL} />,
      <rect key="2" x="26" y="10" width="14" height="44" fill={P.sky} />,
      <rect key="3" x="42" y="20" width="12" height="34" fill={P.tealL} />,
      ...[16, 22, 28, 34, 40, 46].map((y) => <path key={`l${y}`} d={`M29 ${y}h8`} stroke={P.white} />),
      <path key="4" d="M33 10V4" />,
      <path key="5" d="M4 54h56" />,
    ]),
  lake: () =>
    g([
      <ellipse key="1" cx="32" cy="40" rx="26" ry="12" fill={P.sky} />,
      <path key="2" d="M14 28 22 14l8 14zM40 28l8-16 8 16z" fill={P.leaf} />,
      <path key="3" d="M22 28v4M48 28v4" />,
      <path key="4" d="M20 40q4-3 8 0M36 44q4-3 8 0" fill="none" stroke={P.white} />,
    ]),
  island: () =>
    g([
      <path key="1" d="M4 46h56v12H4z" fill={P.sky} />,
      <path key="2" d="M14 46c4-8 32-8 36 0z" fill={P.sunL} />,
      <path key="3" d="M32 42c0-10 2-18 6-24" fill="none" stroke={P.brown} strokeWidth={3} />,
      <path key="4" d="M38 18c-6-4-14-2-16 2 6-1 10 0 16-2zM38 18c4-6 12-6 16-2-6 0-10 0-16 2zM38 18c0 6-4 10-8 10 2-4 4-6 8-10z" fill={P.leaf} />,
    ]),
  cliffs: () =>
    g([
      <path key="1" d="M4 54V28l10-6 8 4 10-8 10 6 6-4 12 8v26z" fill={P.white} />,
      <path key="2" d="M4 28l10-6 8 4 10-8 10 6 6-4 12 8-2 3-10-6-6 4-10-6-10 8-8-4-10 6z" fill={P.leaf} />,
      <path key="3" d="M4 50h56v6H4z" fill={P.sky} />,
      <path key="4" d="M18 34v10M34 30v12M48 34v8" stroke={P.grey} />,
    ]),
  nutcracker: () =>
    g([
      <rect key="1" x="24" y="6" width="16" height="12" rx="2" fill={P.red} />,
      <circle key="2" cx="32" cy="24" r="7" fill={P.sunL} />,
      <path key="3" d="M26 28c2 4 10 4 12 0v4H26z" fill={P.white} />,
      <rect key="4" x="22" y="32" width="20" height="14" rx="3" fill={P.teal} />,
      <path key="5" d="M26 46v8h4v-8M34 46v8h4v-8" fill={INK} />,
      <circle key="6" cx="29" cy="23" r="1" fill={INK} />,
      <circle key="7" cx="35" cy="23" r="1" fill={INK} />,
      <path key="8" d="M22 36h20" stroke={P.sun} />,
    ]),
  "sky-disc": () =>
    g([
      <circle key="1" cx="32" cy="32" r="24" fill={P.teal} />,
      <circle key="2" cx="24" cy="26" r="7" fill={P.sun} />,
      <path key="3" d="M38 20a10 10 0 1 0 6 14 8 8 0 1 1-6-14z" fill={P.sun} />,
      <path key="4" d="M16 44c6 6 20 8 30 2" fill="none" stroke={P.sun} strokeWidth={3} />,
      ...[[40, 44], [18, 38], [44, 26], [30, 42], [36, 14]].map(([x, y]) => <circle key={`s${x}`} cx={x} cy={y} r="1.6" fill={P.sun} />),
    ]),
  tower: () =>
    g([
      <path key="1" d="M26 54l2-30h8l2 30z" fill={P.greyL} />,
      <ellipse key="2" cx="32" cy="22" rx="7" ry="5" fill={P.grey} />,
      <path key="3" d="M32 17V4" strokeWidth={2.5} />,
      <path key="4" d="M27 30h10" stroke={P.coral} strokeWidth={3} />,
      <path key="5" d="M4 54h56" />,
    ]),
  cheese: () =>
    g([
      <path key="1" d="M6 44 46 20l12 8v20H6z" fill={P.sunL} />,
      <path key="2" d="M6 44h52v4H6z" fill={P.sun} />,
      <circle key="3" cx="22" cy="42" r="3" fill={P.sun} />,
      <circle key="4" cx="38" cy="36" r="4" fill={P.sun} />,
      <circle key="5" cx="50" cy="40" r="2.5" fill={P.sun} />,
    ]),
  chocolate: () =>
    g([
      <rect key="1" x="12" y="10" width="40" height="44" rx="3" fill={P.brown} />,
      ...[0, 1, 2].flatMap((r) => [0, 1].map((c) => <rect key={`${r}${c}`} x={16 + c * 17} y={14 + r * 13} width="15" height="11" rx="2" fill={P.brownL} />)),
      <path key="2" d="M12 38h40v16H12z" fill={P.coral} />,
      <path key="3" d="M12 38l8 6 8-6 8 6 8-6 8 6" fill="none" />,
    ]),
  bricks: () =>
    g([
      <path key="1" d="M14 54V22l18-12 18 12v32z" fill={P.coral} />,
      <path key="2" d="M14 30h36M14 38h36M14 46h36M24 22v8M40 22v8M32 30v8M22 38v8M42 38v8M32 46v8" fill="none" stroke={P.coralL} />,
      <path key="3" d="M28 54v-9h8v9z" fill={P.brown} />,
    ]),
  crown: () =>
    g([
      <path key="1" d="M10 46 8 20l12 10 12-16 12 16 12-10-2 26z" fill={P.sun} />,
      <rect key="2" x="10" y="46" width="44" height="6" rx="2" fill={P.sunL} />,
      <circle key="3" cx="32" cy="34" r="3.5" fill={P.coral} />,
      <circle key="4" cx="20" cy="38" r="2.5" fill={P.sky} />,
      <circle key="5" cx="44" cy="38" r="2.5" fill={P.leaf} />,
    ]),
  violin: () =>
    g([
      <path key="1" d="M26 30c-6 2-8 8-6 14s10 10 16 8 10-8 8-14c-1-4 2-6 0-10-2-5-8-6-12-4-3 2-3 5-6 6z" fill={P.brownL} />,
      <path key="2" d="M36 26 50 6" strokeWidth={3} />,
      <path key="3" d="M29 40l4-6M31 42l4-6" />,
      <path key="4" d="M14 52 52 22" stroke={P.grey} />,
    ]),
  bridge: () =>
    g([
      <path key="1" d="M4 30h56v6H4z" fill={P.coral} />,
      <path key="2" d="M8 36c0 10 16 10 16 0M24 36c0 10 16 10 16 0M40 36c0 10 16 10 16 0" fill="none" />,
      <path key="3" d="M14 30V14M50 30V14M14 14c8 12 28 12 36 0" fill="none" stroke={P.teal} strokeWidth={3} />,
      <path key="4" d="M4 50h56v8H4z" fill={P.sky} />,
    ]),
  dumpling: () =>
    g([
      <ellipse key="1" cx="32" cy="46" rx="26" ry="8" fill={P.white} />,
      <circle key="2" cx="24" cy="36" r="10" fill={P.sunL} />,
      <circle key="3" cx="42" cy="36" r="10" fill={P.sunL} />,
      <path key="4" d="M20 32q2-2 4 0M38 32q2-2 4 0" fill="none" />,
      <path key="5" d="M30 26c2-4 6-4 6-8" fill="none" stroke={P.grey} />,
    ]),
  "town-musicians": () =>
    g([
      <rect key="1" x="10" y="38" width="36" height="16" rx="6" fill={P.grey} />,
      <path key="2" d="M42 40l8-10 4 2-4 10z" fill={P.grey} />,
      <rect key="3" x="16" y="26" width="22" height="13" rx="6" fill={P.brownL} />,
      <path key="4" d="M36 28l6-6 2 4-4 4z" fill={P.brownL} />,
      <circle key="5" cx="26" cy="20" r="6" fill={P.greyL} />,
      <path key="6" d="M22 15l-2-5 4 3M30 15l2-5-4 3" fill={P.greyL} />,
      <path key="7" d="M26 14c0-4 4-6 6-4-1 3-3 4-6 4z" fill={P.coral} />,
      <circle key="8" cx="30" cy="8" r="4" fill={P.sun} />,
    ]),
  letter: () =>
    g([
      <rect key="1" x="8" y="16" width="48" height="32" rx="3" fill={P.white} />,
      <path key="2" d="M8 18l24 16 24-16" fill="none" />,
      <rect key="3" x="44" y="20" width="8" height="9" fill={P.coral} />,
    ]),
  parcel: () =>
    g([
      <path key="1" d="M10 22 32 12l22 10v24L32 56 10 46z" fill={P.brownL} />,
      <path key="2" d="M10 22l22 10 22-10M32 32v24" fill="none" />,
      <path key="3" d="M21 17l22 10v8" fill="none" stroke={P.sun} strokeWidth={3} />,
    ]),
  compass: () =>
    g([
      <circle key="1" cx="32" cy="32" r="24" fill={P.sunL} />,
      <circle key="2" cx="32" cy="32" r="18" fill={P.white} />,
      <path key="3" d="M32 16l5 16h-10z" fill={P.coral} />,
      <path key="4" d="M32 48l5-16h-10z" fill={P.teal} />,
      <circle key="5" cx="32" cy="32" r="2.5" fill={INK} />,
      <text key="6" x="32" y="13" fontSize="7" textAnchor="middle" fill={INK} stroke="none" fontWeight="700">N</text>,
    ]),
  treasure: () =>
    g([
      <path key="1" d="M8 30c0-10 48-10 48 0z" fill={P.brown} />,
      <rect key="2" x="8" y="30" width="48" height="24" rx="2" fill={P.brownL} />,
      <path key="3" d="M8 30h48" />,
      <rect key="4" x="28" y="28" width="8" height="10" rx="1" fill={P.sun} />,
      <circle key="5" cx="20" cy="24" r="3" fill={P.sun} />,
      <circle key="6" cx="44" cy="25" r="3" fill={P.sun} />,
      <path key="7" d="M18 30V54M46 30V54" stroke={P.sun} strokeWidth={3} />,
    ]),
  coin: () =>
    g([
      <circle key="1" cx="32" cy="32" r="22" fill={P.sun} />,
      <circle key="2" cx="32" cy="32" r="16" fill={P.sunL} />,
      <path key="3" d="M32 22l3 7h7l-6 4 2 8-6-5-6 5 2-8-6-4h7z" fill={P.sun} />,
    ]),
  gem: () =>
    g([
      <path key="1" d="M14 24 22 12h20l8 12-18 28z" fill={P.sky} />,
      <path key="2" d="M14 24h36M22 12l4 12 6 28 6-28 4-12" fill="none" />,
      <path key="3" d="M26 24 32 12l6 12z" fill={P.skyL} />,
    ]),
  key: () =>
    g([
      <circle key="1" cx="20" cy="26" r="12" fill={P.sun} />,
      <circle key="2" cx="20" cy="26" r="5" fill={P.cream} />,
      <path key="3" d="M30 32l22 16-4 4-4-3-3 4-4-3 3-4-14-10z" fill={P.sun} />,
    ]),
  star: () =>
    g([
      <path key="1" d="M32 6l7.6 16.4L58 24.6 44.6 37l3.4 18L32 46.2 16 55l3.4-18L6 24.6l18.4-2.2z" fill={P.sun} />,
      <circle key="2" cx="27" cy="32" r="1.6" fill={INK} />,
      <circle key="3" cx="37" cy="32" r="1.6" fill={INK} />,
      <path key="4" d="M28 38q4 3 8 0" fill="none" />,
    ]),
  river: () =>
    g([
      <rect key="1" x="4" y="8" width="56" height="48" rx="8" fill={P.leafL} />,
      <path key="2" d="M10 8c10 10-6 18 8 26s20 4 22 22h10c-2-20-16-18-22-26s8-14 0-22z" fill={P.sky} />,
      <path key="3" d="M14 14q4 6 0 10M30 40q6 2 8 10" fill="none" stroke={P.white} />,
    ]),
  alps: () =>
    g([
      <path key="1" d="M2 52 18 22l8 12 10-20 10 16 6-6 10 28z" fill={P.grey} />,
      <path key="2" d="m18 22-5 9 3-1 2 2 3-2zM36 14l-6 10 4-1 2 2 3-2z" fill={P.white} />,
      <path key="3" d="M2 52h60" />,
      <path key="4" d="M6 52c8-6 16-6 24 0s16 6 28 0" fill={P.leaf} />,
    ]),
  sea: () =>
    g([
      <rect key="1" x="4" y="28" width="56" height="28" rx="4" fill={P.sky} />,
      <path key="2" d="M4 34q6-5 12 0t12 0 12 0 12 0 8 0M4 44q6-5 12 0t12 0 12 0 12 0 8 0" fill="none" stroke={P.white} />,
      <path key="3" d="M30 26l10-18v18z" fill={P.white} />,
      <path key="4" d="M24 26h22l-4 6H28z" fill={P.coral} />,
      <circle key="5" cx="14" cy="14" r="5" fill={P.sun} />,
    ]),
  map: () =>
    g([
      <path key="1" d="M6 14l16-6 20 6 16-6v42l-16 6-20-6-16 6z" fill={P.cream} />,
      <path key="2" d="M22 8v42M42 14v42" fill="none" />,
      <path key="3" d="M12 36c6-8 14 2 20-6s12 0 18-8" fill="none" stroke={P.coral} strokeDasharray="3 3" />,
      <path key="4" d="M46 18l4 4m0-4-4 4" stroke={P.coral} strokeWidth={2.5} />,
    ]),
  tulip: () =>
    g([
      <path key="1" d="M32 30v24" stroke={P.leaf} strokeWidth={3} />,
      <path key="2" d="M32 46c-6-8-14-8-16-6 6 0 10 4 16 10zM32 44c6-8 14-8 16-6-6 0-10 4-16 10z" fill={P.leaf} />,
      <path key="3" d="M20 14c0 12 4 18 12 18s12-6 12-18l-6 6-6-10-6 10z" fill={P.coral} />,
    ]),
  clock: () =>
    g([
      <path key="1" d="M14 26 32 8l18 18v28H14z" fill={P.brownL} />,
      <circle key="2" cx="32" cy="32" r="10" fill={P.white} />,
      <path key="3" d="M32 25v7l5 3" fill="none" />,
      <path key="4" d="M30 44v6M34 44v8" />,
      <circle key="5" cx="30" cy="51" r="2" fill={P.sun} />,
      <circle key="6" cx="34" cy="54" r="2" fill={P.sun} />,
      <path key="7" d="M28 14h8v4h-8z" fill={P.white} />,
    ]),
  flag: () =>
    g([
      <path key="1" d="M14 6v52" strokeWidth={3} />,
      <path key="2" d="M14 10c10-6 18 6 30 0v22c-12 6-20-6-30 0z" fill={P.coral} />,
      <path key="3" d="M14 17c10-6 18 6 30 0v8c-12 6-20-6-30 0z" fill={P.white} stroke="none" />,
    ]),
  puzzle: () =>
    g([
      <path key="1" d="M10 10h18v6a4 4 0 1 0 8 0v-6h18v18h-6a4 4 0 1 0 0 8h6v18H36v-6a4 4 0 1 0-8 0v6H10V36h6a4 4 0 1 0 0-8h-6z" fill={P.sunL} />,
      <path key="2" d="M32 10v44M10 32h44" fill="none" stroke={P.sun} />,
    ]),
  magnifier: () =>
    g([
      <circle key="1" cx="26" cy="26" r="16" fill={P.skyL} />,
      <path key="2" d="M38 38l16 16" strokeWidth={6} />,
      <path key="3" d="M18 20q4-6 10-4" fill="none" stroke={P.white} strokeWidth={3} />,
    ]),
  detective: () =>
    g([
      <path key="1" d="M10 34c6-4 38-4 44 0-6 4-38 4-44 0z" fill={P.brown} />,
      <path key="2" d="M18 34c0-14 4-22 14-22s14 8 14 22z" fill={P.brownL} />,
      <path key="3" d="M18 28h28" stroke={P.coral} strokeWidth={4} />,
      <circle key="4" cx="44" cy="46" r="8" fill={P.skyL} />,
      <path key="5" d="M50 52l6 6" strokeWidth={4} />,
    ]),
  lab: () =>
    g([
      <path key="1" d="M24 8h16M28 8v16L14 50a4 4 0 0 0 4 6h28a4 4 0 0 0 4-6L36 24V8" fill={P.white} />,
      <path key="2" d="M18 42h28l4 8a4 4 0 0 1-4 6H18a4 4 0 0 1-4-6z" fill={P.leaf} />,
      <circle key="3" cx="28" cy="48" r="2" fill={P.white} />,
      <circle key="4" cx="36" cy="44" r="1.5" fill={P.white} />,
      <rect key="5" x="44" y="16" width="6" height="6" fill={P.coral} />,
      <rect key="6" x="50" y="26" width="6" height="6" fill={P.sky} />,
    ]),
  certificate: () =>
    g([
      <rect key="1" x="8" y="10" width="48" height="36" rx="3" fill={P.cream} />,
      <path key="2" d="M16 20h32M16 27h24M16 34h28" stroke={P.grey} />,
      <circle key="3" cx="44" cy="44" r="8" fill={P.coral} />,
      <path key="4" d="M40 50l-2 10 6-4 6 4-2-10" fill={P.coral} />,
    ]),
  calculator: () =>
    g([
      <rect key="1" x="14" y="6" width="36" height="52" rx="5" fill={P.teal} />,
      <rect key="2" x="19" y="11" width="26" height="12" rx="2" fill={P.leafL} />,
      ...[0, 1, 2].flatMap((r) => [0, 1, 2].map((c) => <rect key={`${r}${c}`} x={19 + c * 9} y={28 + r * 9} width="7" height="7" rx="2" fill={r === 2 && c === 2 ? P.sun : P.cream} />)),
    ]),
};

export function Illustration({ id, size = 64, title, className }: { id: string; size?: number; title?: string; className?: string }) {
  const render = ART[id as IllustrationId] ?? ART.star;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      {render()}
    </svg>
  );
}

/** Tier-Avatare für Profile */
export const AVATARS = ["fuchs", "eule", "katze", "baer", "hase", "pinguin"] as const;
export const AVATAR_NAMES: Record<string, string> = { fuchs: "Fuchs", eule: "Eule", katze: "Katze", baer: "Bär", hase: "Hase", pinguin: "Pinguin" };

const AV: Record<string, () => ReactElement> = {
  fuchs: () =>
    g([
      <path key="1" d="M12 14l10 10M52 14 42 24" />,
      <path key="2" d="M10 12l14 12-2-14zM54 12 40 24l2-14z" fill={P.coral} />,
      <path key="3" d="M10 28c0-8 10-12 22-12s22 4 22 12c0 12-10 24-22 24S10 40 10 28z" fill={P.coral} />,
      <path key="4" d="M14 34c6 0 12 4 18 16 6-12 12-16 18-16-2 10-10 18-18 18s-16-8-18-18z" fill={P.white} />,
      <circle key="5" cx="24" cy="30" r="2.5" fill={INK} />,
      <circle key="6" cx="40" cy="30" r="2.5" fill={INK} />,
      <ellipse key="7" cx="32" cy="43" rx="3" ry="2" fill={INK} />,
    ]),
  eule: () =>
    g([
      <path key="1" d="M12 14l8 8M52 14l-8 8" />,
      <path key="2" d="M12 30c0-14 8-20 20-20s20 6 20 20c0 14-8 24-20 24S12 44 12 30z" fill={P.brownL} />,
      <circle key="3" cx="24" cy="28" r="8" fill={P.white} />,
      <circle key="4" cx="40" cy="28" r="8" fill={P.white} />,
      <circle key="5" cx="24" cy="28" r="3" fill={INK} />,
      <circle key="6" cx="40" cy="28" r="3" fill={INK} />,
      <path key="7" d="M29 36l3 5 3-5z" fill={P.sun} />,
      <path key="8" d="M22 46q4 2 4 0M30 48q2 2 4 0M38 46q4 2 4 0" fill="none" />,
    ]),
  katze: () =>
    g([
      <path key="1" d="M12 8l12 12H12zM52 8 40 20h12z" fill={P.grey} />,
      <path key="2" d="M10 32c0-10 10-14 22-14s22 4 22 14c0 12-10 22-22 22S10 44 10 32z" fill={P.grey} />,
      <circle key="3" cx="24" cy="32" r="3" fill={P.leaf} />,
      <circle key="4" cx="40" cy="32" r="3" fill={P.leaf} />,
      <path key="5" d="M30 40h4l-2 2z" fill={P.coral} />,
      <path key="6" d="M32 42q-3 4-6 2M32 42q3 4 6 2M6 38l12 2M6 44l12-1M58 38l-12 2M58 44l-12-1" fill="none" />,
    ]),
  baer: () => ART.bear(),
  hase: () =>
    g([
      <path key="1" d="M22 30c-6-8-6-22 0-24 6 2 6 16 2 24zM42 30c6-8 6-22 0-24-6 2-6 16-2 24z" fill={P.greyL} />,
      <path key="2" d="M22 26c-2-6-2-14 0-16M42 26c2-6 2-14 0-16" fill="none" stroke={P.coralL} strokeWidth={3} />,
      <circle key="3" cx="32" cy="40" r="17" fill={P.greyL} />,
      <circle key="4" cx="25" cy="38" r="2.5" fill={INK} />,
      <circle key="5" cx="39" cy="38" r="2.5" fill={INK} />,
      <path key="6" d="M30 44h4l-2 2zM32 46v3" fill={P.coral} />,
    ]),
  pinguin: () =>
    g([
      <path key="1" d="M14 34c0-16 8-26 18-26s18 10 18 26-8 22-18 22-18-6-18-22z" fill={INK} />,
      <path key="2" d="M20 36c0-10 6-16 12-16s12 6 12 16-6 16-12 16-12-6-12-16z" fill={P.white} />,
      <circle key="3" cx="27" cy="30" r="2" fill={INK} />,
      <circle key="4" cx="37" cy="30" r="2" fill={INK} />,
      <path key="5" d="M28 35h8l-4 4z" fill={P.sun} />,
    ]),
};

export function Avatar({ id, size = 64, label }: { id: string; size?: number; label?: string }) {
  const render = AV[id] ?? AV.fuchs;
  return (
    <svg viewBox="0 0 64 64" width={size} height={size} role={label ? "img" : undefined} aria-hidden={label ? undefined : true} aria-label={label}>
      <circle cx="32" cy="32" r="31" fill={P.skyL} />
      {(render as () => ReactElement)()}
    </svg>
  );
}
