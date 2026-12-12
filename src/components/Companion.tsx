/** Ole, der Igel-Schaffner – Begleiter durch das LERNIVERSUM. Eigene Figur, als Vektor gezeichnet. */
import type { ReactNode } from "react";
import { SpeakButton } from "./SpeakButton";

export type Mood = "happy" | "think" | "cheer" | "calm";

export function Ole({ mood = "happy", size = 96 }: { mood?: Mood; size?: number }) {
  const ink = "#2b3a3a";
  const spikes = Array.from({ length: 9 }, (_, i) => {
    const a = (-160 + i * 20) * (Math.PI / 180);
    const x2 = 50 + Math.cos(a) * 44;
    const y2 = 58 + Math.sin(a) * 44;
    const xa = 50 + Math.cos(a - 0.16) * 31;
    const ya = 58 + Math.sin(a - 0.16) * 31;
    const xb = 50 + Math.cos(a + 0.16) * 31;
    const yb = 58 + Math.sin(a + 0.16) * 31;
    return <path key={i} d={`M${xa} ${ya}L${x2} ${y2}L${xb} ${yb}`} fill="#7a5638" stroke={ink} strokeWidth="2" strokeLinejoin="round" />;
  });
  return (
    <svg className="ole" viewBox="0 0 100 100" width={size} height={size} aria-hidden="true">
      <g stroke={ink} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
        {spikes}
        <ellipse cx="50" cy="62" rx="31" ry="28" fill="#9a6a43" />
        <ellipse cx="54" cy="68" rx="22" ry="20" fill="#f1d6b0" />
        {/* Schnauze */}
        <path d="M68 66q12 2 14 8-6 4-14 2z" fill="#f1d6b0" />
        <circle cx="82" cy="73" r="3" fill={ink} />
        {/* Augen */}
        {mood === "cheer" ? (
          <>
            <path d="M52 60q3-4 6 0" fill="none" />
            <path d="M63 60q3-4 6 0" fill="none" />
          </>
        ) : mood === "calm" ? (
          <>
            <path d="M52 61h6M63 61h6" fill="none" />
          </>
        ) : (
          <>
            <circle cx="55" cy="61" r="3" fill={ink} stroke="none" />
            <circle cx="66" cy="61" r="3" fill={ink} stroke="none" />
            <circle cx="56" cy="60" r="1" fill="#fff" stroke="none" />
            <circle cx="67" cy="60" r="1" fill="#fff" stroke="none" />
          </>
        )}
        <circle cx="50" cy="70" r="4" fill="#f4a08a" stroke="none" opacity="0.7" />
        {/* Mund */}
        {mood === "think" ? <path d="M60 78h7" fill="none" /> : <path d={mood === "cheer" ? "M57 76q6 7 12 0z" : "M58 77q5 4 10 0"} fill={mood === "cheer" ? "#c4513a" : "none"} />}
        {/* Schaffnermütze */}
        <path d="M34 38q20-14 40 0l-2 8H36z" fill="#1f5e5b" />
        <path d="M30 46h46q2 5-4 6H34q-6-1-4-6z" fill="#154644" />
        <rect x="49" y="37" width="10" height="6" rx="2" fill="#f2b134" />
        {/* Arm / Kelle */}
        {mood === "cheer" ? (
          <path d="M28 70l-10-16" strokeWidth="5" />
        ) : mood === "think" ? (
          <path d="M72 84q6-4 6-10" strokeWidth="5" fill="none" />
        ) : (
          <>
            <path d="M30 76l-10 4" strokeWidth="5" />
            <path d="M20 80l-6-14" strokeWidth="2.5" />
            <circle cx="13" cy="62" r="6" fill="#e8664a" />
            <circle cx="13" cy="62" r="3" fill="#fff" />
          </>
        )}
        <path d="M40 89l-2 5M60 89l2 5" strokeWidth="4" />
      </g>
    </svg>
  );
}

export function Companion({ text, mood = "happy", children, size = 88 }: { text?: string; mood?: Mood; children?: ReactNode; size?: number }) {
  return (
    <div className="companion">
      <div className="bob">
        <Ole mood={mood} size={size} />
      </div>
      <div className="bubble">
        {text && (
          <div className="row" style={{ gap: 8, alignItems: "flex-start", flexWrap: "nowrap" }}>
            <p style={{ flex: 1 }}>{text}</p>
            <SpeakButton text={text} small />
          </div>
        )}
        {children}
      </div>
    </div>
  );
}
