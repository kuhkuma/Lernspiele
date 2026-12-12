/** Reihenfolge bilden und in Gruppen sortieren. */
import { useMemo, useState } from "react";
import { pickEntities } from "../engine/activity";
import { attrText } from "../engine/runtime";
import { shuffle } from "../engine/random";
import { SpeakButton } from "../components/SpeakButton";
import { useStore } from "../platform/store";
import { sfx } from "../services/audio";
import type { Entity } from "../schemas/module";
import { useOutcomeRecorder, useRoundRng, type GameProps } from "./common";
import { DragGhost, useDrag } from "./drag";

interface OrderConfig {
  pool: { kinds: string[]; ids?: string[] };
  sortField: string;
  labelField: string;
  minGap: number;
  direction: "asc" | "desc";
  count: number;
  prompt: string;
  startLabel: string;
  endLabel: string;
  objective: string;
}

function num(e: Entity, f: string): number {
  const v = e.attributes[f];
  return typeof v === "number" ? v : Number(v);
}

export function OrderingGame(props: GameProps<OrderConfig>) {
  const { rt, config, activity } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const chosen = useMemo(() => {
    const pool = shuffle(rt.entitiesOfPool(config.pool), rng);
    const out: Entity[] = [];
    for (const e of pool) {
      if (out.length >= config.count) break;
      const v = num(e, config.sortField);
      if (Number.isNaN(v)) continue;
      if (out.every((o) => Math.abs(num(o, config.sortField) - v) >= config.minGap && attrText(o, config.labelField) !== attrText(e, config.labelField))) out.push(e);
    }
    return out;
  }, [rt, config, rng]);
  const solution = useMemo(
    () => [...chosen].sort((a, b) => (config.direction === "asc" ? 1 : -1) * (num(a, config.sortField) - num(b, config.sortField))).map((e) => e.id),
    [chosen, config],
  );
  const [order, setOrder] = useState<string[]>(() => {
    let o = shuffle(chosen.map((e) => e.id), rng);
    if (o.join() === solution.join()) o = [...o.slice(1), o[0] as string];
    return o;
  });
  const [checked, setChecked] = useState<boolean[] | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [phase, setPhase] = useState<"play" | "done">("play");
  const [msg, setMsg] = useState("");

  const move = (from: number, to: number) => {
    if (to < 0 || to >= order.length || phase === "done") return;
    const next = [...order];
    const [x] = next.splice(from, 1);
    next.splice(to, 0, x as string);
    setOrder(next);
    setChecked(null);
    sfx("tap");
  };
  const { drag, handlers } = useDrag((id, target) => {
    if (!target?.startsWith("o:")) return;
    move(order.indexOf(id), Number(target.slice(2)));
  });

  const check = () => {
    const res = order.map((id, i) => solution[i] === id);
    setChecked(res);
    if (res.every(Boolean)) {
      sfx("correct");
      setPhase("done");
      setMsg(attempts === 0 ? "Perfekt sortiert!" : "Jetzt stimmt die Reihenfolge!");
      rec.record({ objectiveId: config.objective, mechanic: "order", correct: true, firstTry: attempts === 0, hintsUsed: 0, at: Date.now() });
      return;
    }
    sfx("try");
    const n = attempts + 1;
    setAttempts(n);
    if (n >= 3) {
      setOrder(solution);
      setChecked(solution.map(() => true));
      setPhase("done");
      setMsg("So ist die richtige Reihenfolge. Schau sie dir in Ruhe an.");
      rec.record({ objectiveId: config.objective, mechanic: "order", correct: false, firstTry: false, hintsUsed: 0, at: Date.now() });
    } else setMsg(`${res.filter(Boolean).length} von ${res.length} stehen schon richtig (grün). Verschiebe die anderen.`);
  };

  const label = (e: Entity) => attrText(e, config.labelField);
  return (
    <div className="card stack" style={{ maxWidth: 640, margin: "0 auto" }}>
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <p className="task-prompt" style={{ flex: 1, margin: 0 }}>
          {config.prompt}
        </p>
        <SpeakButton text={config.prompt} />
      </div>
      <div className="tag tag-sun" style={{ alignSelf: "flex-start" }}>
        ▲ {config.startLabel}
      </div>
      <ol className="order-list">
        {order.map((id, i) => {
          const e = rt.entities.get(id) as Entity;
          const st = checked ? (checked[i] ? "is-correct" : "is-wrong") : "";
          return (
            <li key={id} className={`order-item ${st} ${drag?.id === id ? "is-dragging" : ""}`} data-drop={`o:${i}`} data-order={id} {...handlers(id)}>
              <span aria-hidden="true" style={{ cursor: "grab", fontSize: "1.3em" }}>
                ⠿
              </span>
              <span style={{ flex: 1 }}>
                {label(e)}
                {phase === "done" && config.labelField !== "name" && <span className="small muted"> ({e.name})</span>}
              </span>
              <button type="button" className="btn btn-ghost btn-small btn-icon" aria-label={`${label(e)} nach oben`} disabled={i === 0 || phase === "done"} onClick={() => move(i, i - 1)} onPointerDown={(ev) => ev.stopPropagation()}>
                ↑
              </button>
              <button type="button" className="btn btn-ghost btn-small btn-icon" aria-label={`${label(e)} nach unten`} disabled={i === order.length - 1 || phase === "done"} onClick={() => move(i, i + 1)} onPointerDown={(ev) => ev.stopPropagation()}>
                ↓
              </button>
            </li>
          );
        })}
      </ol>
      <div className="tag tag-sun" style={{ alignSelf: "flex-start" }}>
        ▼ {config.endLabel}
      </div>
      <p aria-live="polite" style={{ margin: 0, minHeight: "1.4em" }}>
        {msg}
      </p>
      <div className="row">
        <span className="spacer" />
        {phase === "play" ? (
          <button type="button" className="btn" onClick={check}>
            Prüfen
          </button>
        ) : (
          <button type="button" className="btn btn-sun btn-big" onClick={() => props.onFinish(rec.result())}>
            Fertig →
          </button>
        )}
      </div>
      <DragGhost drag={drag}>
        <div className="draggable-card">{drag ? label(rt.entities.get(drag.id) as Entity) : ""}</div>
      </DragGhost>
    </div>
  );
}

interface CatConfig {
  pool: { kinds: string[]; ids?: string[] };
  field: string;
  categories: { value: string; label: string }[];
  prompt: string;
  objective: string;
  count: number;
}

export function CategorizeGame(props: GameProps<CatConfig>) {
  const { rt, config, activity, profile } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const items = useMemo(() => {
    const progress = useStore.getState().profiles.find((p) => p.id === profile.id)?.progress[rt.module.id]?.objectives ?? {};
    const valid = new Set(config.categories.map((c) => c.value));
    const picked = pickEntities(rt, config.pool, config.objective, 99, progress, rng, Date.now()).filter((e) => valid.has(attrText(e, config.field)));
    // Möglichst jede Gruppe vertreten
    const byCat = config.categories.map((c) => picked.filter((e) => attrText(e, config.field) === c.value));
    const out: Entity[] = [];
    while (out.length < Math.min(config.count, picked.length)) {
      let added = false;
      for (const list of byCat) {
        const e = list.shift();
        if (e && out.length < config.count) {
          out.push(e);
          added = true;
        }
      }
      if (!added) break;
    }
    return shuffle(out, rng);
  }, [rt, config, rng, profile.id]);
  const [i, setI] = useState(0);
  const [sorted, setSorted] = useState<Record<string, string[]>>({});
  const [wrong, setWrong] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const item = items[i];

  const drop = (cat: string) => {
    if (!item) return;
    const value = attrText(item, config.field);
    const oid = rt.objectiveId(config.objective, item.id);
    if (cat === value) {
      sfx("correct");
      rec.record({ objectiveId: oid, mechanic: "categorize", correct: true, firstTry: wrong.length === 0, hintsUsed: 0, at: Date.now(), ...(wrong.length ? { wrongChoices: wrong } : {}) });
      setSorted({ ...sorted, [cat]: [...(sorted[cat] ?? []), item.name] });
      setMsg(`Richtig! ${item.name} gehört zu „${config.categories.find((c) => c.value === cat)?.label}“.`);
      setWrong([]);
      if (i + 1 >= items.length) setTimeout(() => props.onFinish(rec.result()), 800);
      else setI(i + 1);
      return;
    }
    sfx("try");
    const label = config.categories.find((c) => c.value === cat)?.label ?? cat;
    const w = [...wrong, label];
    setWrong(w);
    if (w.length >= 2) {
      rec.record({ objectiveId: oid, mechanic: "categorize", correct: false, firstTry: false, hintsUsed: 0, at: Date.now(), wrongChoices: w });
      const right = config.categories.find((c) => c.value === value)?.label;
      setSorted({ ...sorted, [value]: [...(sorted[value] ?? []), item.name] });
      setMsg(`${item.name} gehört zu „${right}“. ${item.locationHint ?? ""}`);
      setWrong([]);
      if (i + 1 >= items.length) setTimeout(() => props.onFinish(rec.result()), 1600);
      else setI(i + 1);
    } else setMsg(`Noch nicht. ${item.locationHint ?? "Überlege noch einmal."}`);
  };
  const { drag, handlers } = useDrag((_, target) => {
    if (target?.startsWith("c:")) drop(target.slice(2));
  });

  return (
    <div className="card stack">
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <p className="task-prompt" style={{ flex: 1, margin: 0 }}>
          {config.prompt}
        </p>
        <SpeakButton text={`${config.prompt} ${item?.name ?? ""}`} />
      </div>
      <div className="center" style={{ minHeight: 90 }}>
        {item && (
          <div className="draggable-card" {...handlers(item.id)} data-cat-item={item.id} aria-live="polite">
            {item.name}
          </div>
        )}
        <p className="small muted">
          Karte {Math.min(i + 1, items.length)} von {items.length} – ziehe sie in die passende Gruppe oder tippe auf die Gruppe.
        </p>
      </div>
      <div className="bins">
        {config.categories.map((c) => (
          <button key={c.value} type="button" className={`bin ${drag?.over === `c:${c.value}` ? "is-over" : ""}`} data-drop={`c:${c.value}`} onClick={() => drop(c.value)}>
            <span>{c.label}</span>
            <span className="small" style={{ fontFamily: "var(--font-body)", fontWeight: 700 }}>
              {(sorted[c.value] ?? []).join(", ")}
            </span>
          </button>
        ))}
      </div>
      <p aria-live="polite" style={{ margin: 0, minHeight: "1.4em" }}>
        {msg}
      </p>
      <DragGhost drag={drag}>
        <div className="draggable-card">{item?.name}</div>
      </DragGhost>
    </div>
  );
}
