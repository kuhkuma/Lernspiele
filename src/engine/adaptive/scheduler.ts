/**
 * Dynamische Aufgabenverteilung: unsichere Lernziele häufiger, sichere gelegentlich,
 * nie zweimal hintereinander dasselbe Lernziel, Spielart möglichst wechseln.
 */
import type { ModuleRuntime } from "../runtime";
import { buildTask, taskOptionsForObjective, type Difficulty, type Task } from "../tasks";
import { shuffle, type Rng } from "../random";
import { difficultyFor, statusOf, type MasteryStatus, type ObjectiveProgress } from "./mastery";

const PRIORITY: Record<MasteryStatus, number> = {
  wiederholen: 6,
  uebung: 5,
  kennengelernt: 4,
  neu: 2,
  gut: 1.5,
  sicher: 0.5,
};

export interface ScheduleOptions {
  count: number;
  now: number;
  rng: Rng;
  /** Nur diese Lernziele (z. B. Elternauswahl) */
  objectiveIds?: string[];
  /** Nur Pflichtlernziele */
  coreOnly?: boolean;
  /** Erlaubte Aufgabenarten (z. B. nur Karte) */
  mechanics?: string[];
  /** Fester Schwierigkeitsgrad statt automatischer Anpassung */
  difficulty?: Difficulty | "auto";
  /** Noch nie gesehene Lernziele einbeziehen? */
  includeNew?: boolean;
}

export function objectivePriority(p: ObjectiveProgress | undefined, now: number): number {
  const s = statusOf(p, now);
  let score = PRIORITY[s];
  if (p) {
    const recentWrong = p.history.slice(-4).filter((q) => q === 0).length;
    score += recentWrong * 0.8;
    if (p.due && now > p.due) score += Math.min(2, (now - p.due) / (7 * 24 * 3600 * 1000));
  }
  return score;
}

export function rankObjectives(rt: ModuleRuntime, progress: Record<string, ObjectiveProgress>, opts: ScheduleOptions): string[] {
  let ids = opts.objectiveIds ?? [...rt.objectives.keys()];
  ids = ids.filter((id) => {
    const def = rt.objectives.get(id);
    if (!def) return false;
    if (opts.coreOnly && !def.core) return false;
    if (!opts.includeNew && !opts.objectiveIds && statusOf(progress[id], opts.now) === "neu") return false;
    return taskOptionsForObjective(rt, id).some((o) => !opts.mechanics || opts.mechanics.includes(o.mechanic));
  });
  // Zufall nur als Gleichstandsbrecher, damit die Reihenfolge abwechslungsreich bleibt
  const jitter = new Map(ids.map((id) => [id, opts.rng() * 0.9]));
  return ids.sort(
    (a, b) => objectivePriority(progress[b], opts.now) + (jitter.get(b) ?? 0) - (objectivePriority(progress[a], opts.now) + (jitter.get(a) ?? 0)),
  );
}

/** Stellt eine Folge von Aufgaben zusammen (Tagesmission, Wiederholung, Elternset). */
export function scheduleTasks(rt: ModuleRuntime, progress: Record<string, ObjectiveProgress>, opts: ScheduleOptions): Task[] {
  const ranked = rankObjectives(rt, progress, opts);
  if (!ranked.length) return [];
  const tasks: Task[] = [];
  let lastObjective = "";
  let lastMechanic = "";
  // Bei wenigen Lernzielen werden sie mehrfach eingeplant – aber nie direkt hintereinander.
  const queue = [...ranked.slice(0, Math.max(opts.count, 1))];
  while (queue.length < opts.count) queue.push(...shuffle(ranked, opts.rng).slice(0, opts.count - queue.length));
  for (let i = 0; i < queue.length && tasks.length < opts.count; i++) {
    let id = queue[i] as string;
    if (id === lastObjective) {
      const swap = queue.findIndex((x, j) => j > i && x !== lastObjective);
      if (swap > 0) {
        queue[i] = queue[swap] as string;
        queue[swap] = id;
        id = queue[i] as string;
      } else continue;
    }
    const p = progress[id];
    const options = taskOptionsForObjective(rt, id).filter((o) => !opts.mechanics || opts.mechanics.includes(o.mechanic));
    // Spielart wechseln: nicht dieselbe wie zuletzt bei diesem Lernziel und möglichst nicht wie die vorige Aufgabe
    const preferred = options.filter((o) => o.mechanic !== p?.lastMechanic && o.mechanic !== lastMechanic);
    const fallback = options.filter((o) => o.mechanic !== lastMechanic);
    const choiceList = preferred.length ? preferred : fallback.length ? fallback : options;
    const option = shuffle(choiceList, opts.rng)[0];
    if (!option) continue;
    const difficulty = !opts.difficulty || opts.difficulty === "auto" ? difficultyFor(p) : opts.difficulty;
    const task = buildTask(rt, option, id, difficulty, opts.rng);
    if (!task) continue;
    tasks.push(task);
    lastObjective = id;
    lastMechanic = task.mechanic;
  }
  return tasks;
}
