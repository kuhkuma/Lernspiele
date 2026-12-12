/** Zuordnen (z. B. Bundesland ↔ Hauptstadt) und Memory. */
import { useMemo, useState } from "react";
import { pickEntities } from "../engine/activity";
import { attrText, type ModuleRuntime } from "../engine/runtime";
import { shuffle } from "../engine/random";
import { Flag } from "../components/Flag";
import { SpeakButton } from "../components/SpeakButton";
import { useStore } from "../platform/store";
import { sfx } from "../services/audio";
import type { Entity } from "../schemas/module";
import { useOutcomeRecorder, useRoundRng, type GameProps } from "./common";
import { DragGhost, useDrag } from "./drag";

function progressOf(profileId: string, moduleId: string) {
  return useStore.getState().profiles.find((p) => p.id === profileId)?.progress[moduleId]?.objectives ?? {};
}

interface MatchConfig {
  pool: { kinds: string[]; ids?: string[] };
  rightField: string;
  objective: string;
  count: number;
  prompt: string;
}

export function MatchingGame(props: GameProps<MatchConfig>) {
  const { rt, config, profile, activity } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const entities = useMemo(
    () => pickEntities(rt, config.pool, config.objective, config.count, progressOf(profile.id, rt.module.id), rng, Date.now(), config.rightField),
    [rt, config, profile.id, rng],
  );
  const right = useMemo(() => shuffle(entities.map((e) => ({ id: e.id, label: attrText(e, config.rightField) })), rng), [entities, config.rightField, rng]);
  const [selected, setSelected] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  const [mistakes, setMistakes] = useState<Record<string, string[]>>({});
  const [wrongFlash, setWrongFlash] = useState<string | null>(null);
  const [message, setMessage] = useState<string>("");

  const tryPair = (leftId: string, rightId: string) => {
    if (done.has(leftId)) return;
    const e = rt.entities.get(leftId) as Entity;
    const label = right.find((r) => r.id === rightId)?.label ?? "";
    const oid = rt.objectiveId(config.objective, leftId);
    if (leftId === rightId) {
      sfx("correct");
      const wrongs = mistakes[leftId] ?? [];
      rec.record({ objectiveId: oid, mechanic: "match", correct: true, firstTry: wrongs.length === 0, hintsUsed: 0, at: Date.now(), ...(wrongs.length ? { wrongChoices: wrongs } : {}) });
      const next = new Set([...done, leftId]);
      setDone(next);
      setSelected(null);
      setMessage(`Richtig: ${e.name} – ${label}`);
      if (next.size === entities.length) setTimeout(() => props.onFinish(rec.result()), 700);
    } else {
      sfx("try");
      setMistakes({ ...mistakes, [leftId]: [...(mistakes[leftId] ?? []), label] });
      setWrongFlash(rightId);
      setTimeout(() => setWrongFlash(null), 400);
      setMessage(`${label} passt nicht zu ${e.name}. Versuch es noch einmal!`);
    }
  };

  const { drag, handlers, wasDragging } = useDrag((id, target) => {
    if (target?.startsWith("r:")) tryPair(id, target.slice(2));
  });

  return (
    <div className="card stack">
      <div className="row" style={{ flexWrap: "nowrap" }}>
        <p className="task-prompt" style={{ flex: 1, margin: 0 }}>
          {config.prompt}
        </p>
        <SpeakButton text={config.prompt} />
      </div>
      <p className="small muted" style={{ margin: 0 }}>
        Tippe links und dann rechts – oder ziehe die linke Karte auf die passende rechte.
      </p>
      <div className="match-cols">
        <div className="stack" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {entities.map((e) => (
            <button
              key={e.id}
              type="button"
              className={`match-item ${selected === e.id ? "is-selected" : ""} ${done.has(e.id) ? "is-done" : ""}`}
              disabled={done.has(e.id)}
              aria-pressed={selected === e.id}
              data-left={e.id}
              {...handlers(e.id)}
              onClick={() => {
                if (wasDragging()) return;
                sfx("tap");
                setSelected(selected === e.id ? null : e.id);
              }}
            >
              {e.name}
            </button>
          ))}
        </div>
        <div className="stack" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {right.map((r) => (
            <button
              key={r.id}
              type="button"
              data-drop={`r:${r.id}`}
              data-right={r.id}
              className={`match-item ${done.has(r.id) ? "is-done" : ""} ${wrongFlash === r.id ? "is-wrong" : ""} ${drag?.over === `r:${r.id}` ? "is-selected" : ""}`}
              disabled={done.has(r.id)}
              onClick={() => (selected ? tryPair(selected, r.id) : setMessage("Wähle zuerst links eine Karte aus."))}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>
      <p aria-live="polite" className="small" style={{ minHeight: "1.5em", margin: 0 }}>
        {message}
      </p>
      <DragGhost drag={drag}>
        <div className="draggable-card">{drag ? rt.entities.get(drag.id)?.name : ""}</div>
      </DragGhost>
    </div>
  );
}

type Face = { type: "field"; field: string } | { type: "flag" };
interface MemoryConfig {
  pool: { kinds: string[]; ids?: string[] };
  faceA: Face;
  faceB: Face;
  objective: string;
  pairs: number;
}

interface MemCard {
  key: string;
  entityId: string;
  face: Face;
}

function faceText(e: Entity, f: Face): string {
  return f.type === "flag" ? `Flagge` : attrText(e, f.field);
}

export function MemoryGame(props: GameProps<MemoryConfig>) {
  const { rt, config, profile, activity, settings } = props;
  const rng = useRoundRng(activity.id);
  const rec = useOutcomeRecorder(rt.module.id);
  const uniqueField = config.faceB.type === "field" ? config.faceB.field : config.faceA.type === "field" ? config.faceA.field : "name";
  const entities = useMemo(
    () => pickEntities(rt, config.pool, config.objective, config.pairs, progressOf(profile.id, rt.module.id), rng, Date.now(), uniqueField),
    [rt, config, profile.id, rng, uniqueField],
  );
  const cards = useMemo<MemCard[]>(
    () => shuffle(entities.flatMap((e) => [{ key: `${e.id}-a`, entityId: e.id, face: config.faceA }, { key: `${e.id}-b`, entityId: e.id, face: config.faceB }]), rng),
    [entities, config.faceA, config.faceB, rng],
  );
  const [open, setOpen] = useState<string[]>([]);
  const [found, setFound] = useState<Set<string>>(new Set());
  const [seenCards, setSeenCards] = useState<Set<string>>(new Set());
  const [misses, setMisses] = useState<Record<string, number>>({});
  const [busy, setBusy] = useState(false);

  const flip = (c: MemCard) => {
    if (busy || open.includes(c.key) || found.has(c.entityId)) return;
    sfx("tap");
    const nowOpen = [...open, c.key];
    setOpen(nowOpen);
    if (nowOpen.length < 2) return;
    const [a, b] = nowOpen.map((k) => cards.find((x) => x.key === k) as MemCard) as [MemCard, MemCard];
    if (a.entityId === b.entityId) {
      sfx("correct");
      // Selbstständig: Paar gefunden, ohne dass beide Karten zuvor schon falsch kombiniert wurden
      const m = misses[a.entityId] ?? 0;
      rec.record({ objectiveId: rt.objectiveId(config.objective, a.entityId), mechanic: "memory", correct: true, firstTry: m === 0, hintsUsed: 0, at: Date.now() });
      const next = new Set([...found, a.entityId]);
      setFound(next);
      setOpen([]);
      if (next.size === entities.length) setTimeout(() => props.onFinish({ ...rec.result(), stars: undefined }), 700);
    } else {
      setBusy(true);
      // Nur Verwechslungen bereits gesehener Karten zählen als Fehler (Raten am Anfang ist normal)
      const known = (k: string) => seenCards.has(k);
      if (known(a.key) && known(b.key)) setMisses({ ...misses, [a.entityId]: (misses[a.entityId] ?? 0) + 1, [b.entityId]: (misses[b.entityId] ?? 0) + 1 });
      setTimeout(() => {
        setOpen([]);
        setBusy(false);
      }, 1100);
    }
    setSeenCards(new Set([...seenCards, a.key, b.key]));
  };

  return (
    <div className="card stack">
      <p className="small muted" style={{ margin: 0 }}>
        Finde die Paare. Gefunden: {found.size} von {entities.length}
      </p>
      <div className="memory-grid">
        {cards.map((c, i) => {
          const e = rt.entities.get(c.entityId) as Entity;
          const isOpen = open.includes(c.key) || found.has(c.entityId);
          return (
            <button
              key={c.key}
              type="button"
              className={`memory-card ${isOpen ? "is-open" : ""} ${found.has(c.entityId) ? "is-found" : ""}`}
              onClick={() => flip(c)}
              aria-label={isOpen ? (c.face.type === "flag" ? `Flagge${settings.accessibleColors ? "" : ""}` : faceText(e, c.face)) : `Karte ${i + 1}, verdeckt`}
              data-memory={c.entityId}
            >
              {isOpen ? c.face.type === "flag" && e.flag ? <Flag flag={e.flag} width={86} accessible={settings.accessibleColors} /> : faceText(e, c.face) : <span aria-hidden="true">?</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export type { ModuleRuntime };
