/**
 * Aufgabenauswahl für eine einzelne Aktivität (Quiz, Kartensuche, Eintippen, Mission).
 * Nutzt den Lernstand: schwache und neue Lernziele zuerst, nie zweimal dasselbe Objekt hintereinander,
 * Vorlagen abwechselnd. Deterministisch mit übergebenem Zufallsgenerator.
 */
import type { ObjectiveProgress } from "./adaptive/mastery";
import { difficultyFor } from "./adaptive/mastery";
import { objectivePriority } from "./adaptive/scheduler";
import { shuffle, type Rng } from "./random";
import type { ModuleRuntime } from "./runtime";
import { taskFromFixed, taskFromRiddle, taskFromTemplate, type Difficulty, type Task } from "./tasks";

export interface ActivityTaskOptions {
  templates?: string[];
  tasks?: string[];
  riddles?: string[];
  rounds: number;
  difficulty: Difficulty | "auto";
  rng: Rng;
  now: number;
}

interface Candidate {
  key: string;
  objectiveId: string;
  entityId?: string;
  source: string;
  build(d: Difficulty): Task | null;
}

/** Neue Lernziele bekommen in Aktivitäten (anders als in Wiederholungen) hohe Priorität: Hier wird gelernt. */
function priority(p: ObjectiveProgress | undefined, now: number): number {
  if (!p || p.attempts === 0) return 3.2;
  return objectivePriority(p, now);
}

export function activityTasks(rt: ModuleRuntime, progress: Record<string, ObjectiveProgress>, o: ActivityTaskOptions): Task[] {
  const cands: Candidate[] = [];
  for (const tid of o.templates ?? []) {
    const tpl = rt.templates.get(tid);
    if (!tpl) continue;
    for (const e of rt.entitiesOfPool(tpl.pool)) {
      const objectiveId = rt.objectiveId(tpl.objective, e.id);
      if (!rt.objectives.has(objectiveId)) continue;
      if (tpl.kind === "map" && !e.map) continue;
      cands.push({ key: `${tid}:${e.id}`, objectiveId, entityId: e.id, source: tid, build: (d) => taskFromTemplate(rt, tpl, e, d, o.rng) });
    }
  }
  for (const id of o.tasks ?? []) {
    const t = rt.module.tasks.find((x) => x.id === id);
    if (t) cands.push({ key: `task:${id}`, objectiveId: t.objective, source: "fixed", build: () => taskFromFixed(t, o.rng) });
  }
  for (const id of o.riddles ?? []) {
    const r = rt.module.riddles.find((x) => x.id === id);
    if (r) cands.push({ key: `riddle:${id}`, objectiveId: r.objective, entityId: r.answer, source: "riddle", build: (d) => taskFromRiddle(rt, r, d, o.rng) });
  }
  if (!cands.length) return [];

  const jitter = new Map(cands.map((c) => [c.key, o.rng() * 1.2]));
  const score = (c: Candidate) => priority(progress[c.objectiveId], o.now) + (jitter.get(c.key) ?? 0);
  const ranked = [...cands].sort((a, b) => score(b) - score(a));

  // Mischung der Vorlagen: pro Durchgang jede Quelle einmal, damit z. B. Auswahl und Karte abwechseln
  const bySource = new Map<string, Candidate[]>();
  for (const c of ranked) bySource.set(c.source, [...(bySource.get(c.source) ?? []), c]);
  const order: Candidate[] = [];
  const usedObjectives = new Set<string>();
  const usedEntities = new Set<string>();
  const sources = shuffle([...bySource.keys()], o.rng);
  while (order.length < Math.min(o.rounds, cands.length)) {
    let progressed = false;
    for (const s of sources) {
      const list = bySource.get(s) ?? [];
      const last = order[order.length - 1]?.entityId;
      // Bevorzugt: neues Lernziel mit noch nicht vorgekommenem Objekt, sonst wenigstens nicht dasselbe Objekt wie eben
      const tests: ((c: Candidate) => boolean)[] = [
        (c) => !usedObjectives.has(c.objectiveId) && (!c.entityId || !usedEntities.has(c.entityId)),
        (c) => !usedObjectives.has(c.objectiveId) && (!c.entityId || c.entityId !== last),
        (c) => !c.entityId || c.entityId !== last,
      ];
      let idx = -1;
      for (const t of tests) {
        idx = list.findIndex(t);
        if (idx >= 0) break;
      }
      const c = idx >= 0 ? list.splice(idx, 1)[0] : undefined;
      if (!c) continue;
      usedObjectives.add(c.objectiveId);
      if (c.entityId) usedEntities.add(c.entityId);
      order.push(c);
      progressed = true;
      if (order.length >= o.rounds) break;
    }
    if (!progressed) break;
  }

  // Nicht zweimal dasselbe Objekt direkt hintereinander
  for (let i = 1; i < order.length; i++) {
    const prev = order[i - 1] as Candidate;
    const cur = order[i] as Candidate;
    if (cur.entityId && cur.entityId === prev.entityId) {
      const j = order.findIndex((x, k) => k > i && x.entityId !== prev.entityId);
      if (j > 0) [order[i], order[j]] = [order[j] as Candidate, cur];
    }
  }

  return order.flatMap((c) => {
    const d = o.difficulty === "auto" ? difficultyFor(progress[c.objectiveId]) : o.difficulty;
    const t = c.build(d);
    return t ? [t] : [];
  });
}

/** Sterne für eine Runde: Anteil selbstständig gelöster Aufgaben. Mindestens ein Stern fürs Durchhalten. */
export function starsFor(independent: number, total: number): number {
  if (total <= 0) return 3;
  const r = independent / total;
  return r >= 0.8 ? 3 : r >= 0.5 ? 2 : 1;
}

/**
 * Wählt Objekte für Paar- und Sortierspiele: schwache/neue Lernziele bevorzugt,
 * optional mit eindeutigen Werten in einem Feld (damit es nur eine richtige Zuordnung gibt).
 */
export function pickEntities(
  rt: ModuleRuntime,
  pool: { kinds: string[]; ids?: string[] | undefined },
  objectiveTemplate: string | null,
  count: number,
  progress: Record<string, ObjectiveProgress>,
  rng: Rng,
  now: number,
  uniqueField?: string,
): import("../schemas/module").Entity[] {
  const entities = rt.entitiesOfPool(pool);
  const scored = entities.map((e) => {
    const oid = objectiveTemplate ? rt.objectiveId(objectiveTemplate, e.id) : "";
    return { e, s: (objectiveTemplate ? priority(progress[oid], now) : 0) + rng() * 1.5 };
  });
  scored.sort((a, b) => b.s - a.s);
  const out: import("../schemas/module").Entity[] = [];
  const values = new Set<string>();
  for (const { e } of scored) {
    if (out.length >= count) break;
    if (uniqueField) {
      const v = uniqueField === "name" ? e.name : String(e.attributes[uniqueField] ?? "");
      if (!v || values.has(v)) continue;
      values.add(v);
    }
    out.push(e);
  }
  return shuffle(out, rng);
}
