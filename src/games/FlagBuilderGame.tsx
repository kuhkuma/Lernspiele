/** Flaggenlabor: Eine Flagge aus Form und Farben nachbauen. Farben tragen immer auch ihren Namen. */
import { useMemo, useState } from "react";
import { pickEntities } from "../engine/activity";
import { Flag, flagColors, flagParts } from "../components/Flag";
import { SpeakButton } from "../components/SpeakButton";
import { useStore } from "../platform/store";
import { sfx } from "../services/audio";
import type { Entity, Flag as FlagSpec, FlagColor } from "../schemas/module";
import { useOutcomeRecorder, useRoundRng, type GameProps } from "./common";

type Preset = "h2" | "h3" | "v3" | "nordic" | "cross" | "tri";
const PRESETS: { id: Preset; label: string; parts: string[] }[] = [
  { id: "h2", label: "2 Querstreifen", parts: ["oben", "unten"] },
  { id: "h3", label: "3 Querstreifen", parts: ["oben", "Mitte", "unten"] },
  { id: "v3", label: "3 Längsstreifen", parts: ["links", "Mitte", "rechts"] },
  { id: "nordic", label: "Skandinavisches Kreuz", parts: ["Grund", "Kreuz"] },
  { id: "cross", label: "Kreuz in der Mitte", parts: ["Grund", "Kreuz"] },
  { id: "tri", label: "Dreieck an der Stange", parts: ["oben", "unten", "Dreieck"] },
];

export function presetOf(f: FlagSpec): Preset | null {
  if (f.layout === "horizontal") return f.colors.length === 2 ? "h2" : f.colors.length === 3 ? "h3" : null;
  if (f.layout === "vertical") return f.colors.length === 3 ? "v3" : null;
  if (f.layout === "nordic-cross") return "nordic";
  if (f.layout === "centered-cross") return "cross";
  return "tri";
}

function buildFlag(p: Preset, colors: FlagColor[], ratio: [number, number]): FlagSpec {
  const c = (i: number) => colors[i] ?? { name: "leer", hex: "#f1ece0" };
  switch (p) {
    case "h2":
      return { layout: "horizontal", ratio, colors: [c(0), c(1)] };
    case "h3":
      return { layout: "horizontal", ratio, colors: [c(0), c(1), c(2)] };
    case "v3":
      return { layout: "vertical", ratio, colors: [c(0), c(1), c(2)] };
    case "nordic":
      return { layout: "nordic-cross", ratio, field: c(0), cross: c(1) };
    case "cross":
      return { layout: "centered-cross", ratio, field: c(0), cross: c(1) };
    case "tri":
      return { layout: "hoist-triangle", ratio, top: c(0), bottom: c(1), triangle: c(2) };
  }
}

export function FlagBuilderGame(props: GameProps<{ pool: { kinds: string[]; ids?: string[] }; objective: string; rounds: number }>) {
  const { rt, config, activity, profile, settings } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const targets = useMemo(() => {
    const progress = useStore.getState().profiles.find((p) => p.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
    return pickEntities(rt, config.pool, config.objective, config.rounds, progress, rng, Date.now()).filter((e) => e.flag && presetOf(e.flag));
  }, [rt, config, rng, profile.id]);
  const palette = useMemo(() => {
    const m = new Map<string, FlagColor>();
    for (const e of rt.entitiesOfPool(config.pool)) if (e.flag) for (const c of flagColors(e.flag)) if (!m.has(c.name)) m.set(c.name, c);
    return [...m.values()];
  }, [rt, config.pool]);

  const [round, setRound] = useState(0);
  const [preset, setPreset] = useState<Preset | null>(null);
  const [colors, setColors] = useState<FlagColor[]>([]);
  const [activePart, setActivePart] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [phase, setPhase] = useState<"build" | "done">("build");
  const [msg, setMsg] = useState("");
  const target = targets[round] as Entity | undefined;
  if (!target?.flag) return <p>Keine Flaggen verfügbar.</p>;
  const tf = target.flag;
  const ratio = tf.ratio;
  const parts = PRESETS.find((p) => p.id === preset)?.parts ?? [];
  const built = preset ? buildFlag(preset, colors, ratio) : null;

  const reset = () => {
    setPreset(null);
    setColors([]);
    setActivePart(0);
    setAttempts(0);
    setPhase("build");
    setMsg("");
  };

  const check = () => {
    if (!preset) return;
    const shapeOk = preset === presetOf(tf);
    const want = flagColors(tf).map((c) => c.name);
    const have = colors.map((c) => c.name);
    const colorsOk = shapeOk && want.every((n, i) => have[i] === n);
    if (colorsOk) {
      sfx("correct");
      setPhase("done");
      setMsg(`Super, das ist die Flagge von ${target.name}! ${target.attributes["flagHint"] ? String(target.attributes["flagHint"]) : ""}`);
      rec.record({ objectiveId: rt.objectiveId(config.objective, target.id), mechanic: "flag-build", correct: true, firstTry: attempts === 0, hintsUsed: 0, at: Date.now() });
      return;
    }
    sfx("try");
    const n = attempts + 1;
    setAttempts(n);
    if (n >= 3) {
      setPhase("done");
      setPreset(presetOf(tf));
      setColors(flagColors(tf));
      setMsg(`So sieht die Flagge von ${target.name} aus. Schau sie dir genau an.`);
      rec.record({ objectiveId: rt.objectiveId(config.objective, target.id), mechanic: "flag-build", correct: false, firstTry: false, hintsUsed: 0, at: Date.now() });
      return;
    }
    if (!shapeOk) setMsg("Die Form passt noch nicht. Überlege: Streifen, Kreuz oder Dreieck?");
    else {
      const wrongParts = want.map((w, i) => (have[i] === w ? null : parts[i])).filter(Boolean);
      setMsg(`Die Form stimmt! Schau noch einmal auf: ${wrongParts.join(", ")}.`);
    }
  };

  const prompt = `Baue die Flagge von ${target.name}.`;
  return (
    <div className="card stack">
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <p className="task-prompt" style={{ flex: 1, margin: 0 }}>
          {prompt}
        </p>
        <span className="tag">
          {round + 1} / {targets.length}
        </span>
        <SpeakButton text={prompt} />
      </div>
      <div className="grid-2" style={{ alignItems: "start" }}>
        <div className="stack">
          <div className="label">1. Form wählen</div>
          <div className="choice-chips">
            {PRESETS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="chip"
                aria-pressed={preset === p.id}
                disabled={phase === "done"}
                onClick={() => {
                  setPreset(p.id);
                  setColors([]);
                  setActivePart(0);
                  sfx("tap");
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
          {preset && (
            <>
              <div className="label">2. Teil wählen, dann Farbe antippen</div>
              <div className="choice-chips">
                {parts.map((p, i) => (
                  <button key={p} type="button" className="chip" aria-pressed={activePart === i} disabled={phase === "done"} onClick={() => setActivePart(i)}>
                    {p}: {colors[i]?.name ?? "–"}
                  </button>
                ))}
              </div>
              <div className="flag-swatches" role="group" aria-label="Farben">
                {palette.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    className="swatch"
                    disabled={phase === "done"}
                    aria-label={`Farbe ${c.name} für ${parts[activePart]}`}
                    onClick={() => {
                      const next = [...colors];
                      next[activePart] = c;
                      setColors(next);
                      sfx("tap");
                      if (activePart + 1 < parts.length) setActivePart(activePart + 1);
                    }}
                  >
                    <i style={{ background: c.hex }} />
                    {c.name}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
        <div className="center stack">
          {built ? (
            <svg viewBox={`0 0 120 ${(120 * ratio[1]) / ratio[0]}`} width="100%" style={{ maxWidth: 300, borderRadius: 6, boxShadow: "0 0 0 2px rgba(0,0,0,.25)" }} role="img" aria-label="Deine Flagge">
              {flagParts(built, 120, (120 * ratio[1]) / ratio[0]).map((p, i) => (
                <path key={i} d={p.d} fill={p.color.hex} fillRule="evenodd" className={`flag-part ${i === activePart && phase === "build" ? "is-active" : ""}`} onClick={() => phase === "build" && setActivePart(i)} />
              ))}
            </svg>
          ) : (
            <div className="card" style={{ background: "#f6efe0" }}>
              Wähle zuerst eine Form.
            </div>
          )}
          {built && settings.accessibleColors && (
            <p className="small" style={{ margin: 0 }}>
              Deine Flagge: {parts.map((p, i) => `${p} ${colors[i]?.name ?? "leer"}`).join(", ")}
            </p>
          )}
          {phase === "done" && (
            <div>
              <span className="small muted">Original:</span>
              <br />
              <Flag flag={tf} width={140} accessible={settings.accessibleColors} label={target.name} />
            </div>
          )}
        </div>
      </div>
      <p aria-live="polite" style={{ margin: 0, minHeight: "1.4em" }}>
        {msg}
      </p>
      <div className="row">
        <span className="spacer" />
        {phase === "build" ? (
          <button type="button" className="btn" disabled={!preset || colors.filter(Boolean).length < parts.length} onClick={check}>
            Prüfen
          </button>
        ) : round + 1 < targets.length ? (
          <button
            type="button"
            className="btn btn-sun"
            onClick={() => {
              setRound(round + 1);
              reset();
            }}
          >
            Nächste Flagge →
          </button>
        ) : (
          <button type="button" className="btn btn-sun btn-big" onClick={() => props.onFinish(rec.result())}>
            Fertig →
          </button>
        )}
      </div>
    </div>
  );
}
