/**
 * Erzeugt konkrete Aufgaben aus Aufgabenvorlagen, festen Aufgaben und Rätseln.
 * Rein funktional und deterministisch (mit übergebenem Zufallsgenerator) → gut testbar.
 */
import type { Entity, Flag, FixedTask, Riddle, TaskTemplate } from "../schemas/module";
import { attr, attrText, capitalize, fill, type ModuleRuntime } from "./runtime";
import { matchesCheck } from "./riddles";
import { shuffle, type Rng } from "./random";

export type Difficulty = "anfaenger" | "fortgeschritten" | "experte";

export interface ChoiceOption {
  id: string;
  label: string;
  flag?: Flag;
}

export interface TaskBase {
  id: string;
  objectiveId: string;
  /** Art der Aufgabe für die Auswertung im Lernsystem (choice, map, text, riddle, match, …) */
  mechanic: string;
  prompt: string;
  story?: string;
  explanation: string;
  hints: string[];
  entityId?: string;
  media?: { type: "flag"; flag: Flag } | { type: "illustration"; id: string };
}

export interface ChoiceTask extends TaskBase {
  kind: "choice";
  options: ChoiceOption[];
  correct: string[];
  optionsAs: "text" | "flag";
}

export interface MapTask extends TaskBase {
  kind: "map";
  mapId: string;
  /** Region-IDs, die als richtig gelten */
  targets: string[];
  /** Region-IDs, die angetippt werden können */
  selectable: string[];
  regionToEntity: Record<string, string>;
}

export interface TextTask extends TaskBase {
  kind: "text";
  accepted: string[];
  answerDisplay: string;
}

export type Task = ChoiceTask | MapTask | TextTask;

const OPTION_COUNT: Record<Difficulty, number> = { anfaenger: 3, fortgeschritten: 4, experte: 4 };

function uniq<T>(xs: T[]): T[] {
  return [...new Set(xs)];
}

function neighborIds(entity: Entity): string[] {
  const n = entity.attributes["neighbors"];
  return Array.isArray(n) ? n : [];
}

/** Ähnlichkeit zweier Flaggen (für Experten-Ablenker): gleiche Form und gemeinsame Farben. */
export function flagSimilarity(a: Flag, b: Flag): number {
  const colors = (f: Flag) =>
    f.layout === "horizontal" || f.layout === "vertical"
      ? f.colors.map((c) => c.name)
      : f.layout === "hoist-triangle"
        ? [f.top.name, f.bottom.name, f.triangle.name]
        : [f.field.name, f.cross.name];
  const ca = new Set(colors(a));
  const shared = colors(b).filter((c) => ca.has(c)).length;
  return (a.layout === b.layout ? 2 : 0) + shared;
}

/** Wählt Ablenker: Anfänger zufällig, Fortgeschrittene/Experten bevorzugt plausible Verwechslungen. */
function pickDistractors(correct: string, candidates: string[], preferred: string[], count: number, difficulty: Difficulty, rng: Rng): string[] {
  const clean = (xs: string[]) => uniq(xs.filter((x) => x && x !== correct));
  const pool = clean(candidates);
  const pref = clean(preferred);
  if (difficulty === "anfaenger") {
    // Leicht: keine fiesen Verwechslungen, sondern gut unterscheidbare Antworten
    const easy = shuffle(pool.filter((x) => !pref.includes(x)), rng);
    return [...easy, ...shuffle(pref, rng)].slice(0, count);
  }
  const prefCount = difficulty === "experte" ? count : Math.ceil(count / 2);
  const chosen = shuffle(pref, rng).slice(0, prefCount);
  const rest = shuffle(pool.filter((x) => !chosen.includes(x)), rng);
  return [...chosen, ...rest].slice(0, count);
}

export function taskFromTemplate(rt: ModuleRuntime, tpl: TaskTemplate, entity: Entity, difficulty: Difficulty, rng: Rng): Task {
  const pool = rt.entitiesOfPool(tpl.pool);
  const objectiveId = rt.objectiveId(tpl.objective, entity.id);
  const base: TaskBase = {
    id: `${tpl.id}:${entity.id}`,
    objectiveId,
    mechanic: tpl.kind,
    prompt: capitalize(fill(tpl.prompt, entity)),
    explanation: capitalize(fill(tpl.explanation, entity)),
    hints: tpl.hints.map((h) => capitalize(fill(h, entity))),
    entityId: entity.id,
    ...(tpl.story ? { story: capitalize(fill(tpl.story, entity)) } : {}),
  };
  if (tpl.media === "flag" && entity.flag) base.media = { type: "flag", flag: entity.flag };
  if (tpl.media === "illustration" && entity.illustration) base.media = { type: "illustration", id: entity.illustration };
  const n = OPTION_COUNT[difficulty] - 1;

  if (tpl.kind === "map") {
    const mapId = tpl.mapId ?? entity.map?.mapId ?? "";
    const onMap = pool.filter((e) => e.map && e.map.mapId === mapId);
    const regionToEntity: Record<string, string> = {};
    for (const e of onMap) if (e.map) regionToEntity[e.map.regionId] = e.id;
    let targetsEntities: Entity[] = [entity];
    if (tpl.answer.type === "same-field") {
      const field = tpl.answer.field;
      targetsEntities = onMap.filter((e) => attrText(e, field) === attrText(entity, field));
    }
    return {
      ...base,
      kind: "map",
      mapId,
      targets: targetsEntities.flatMap((e) => (e.map ? [e.map.regionId] : [])),
      selectable: Object.keys(regionToEntity),
      regionToEntity,
    };
  }

  if (tpl.kind === "text") {
    const value = tpl.answer.type === "field" ? attrText(entity, tpl.answer.field) : entity.name;
    return { ...base, kind: "text", accepted: [value], answerDisplay: value };
  }

  // choice
  const a = tpl.answer;
  if (a.type === "field") {
    const correct = attrText(entity, a.field);
    const candidates = pool.map((e) => attrText(e, a.field));
    const neighborValues = neighborIds(entity).flatMap((id) => {
      const e = rt.entities.get(id);
      return e ? [attrText(e, a.field)] : [];
    });
    const preferred = [...(entity.confusions[a.field] ?? []), ...neighborValues];
    const distractors = pickDistractors(correct, candidates, preferred, n, difficulty, rng);
    const options = shuffle([correct, ...distractors], rng).map((label) => ({ id: label, label }));
    return { ...base, kind: "choice", options, correct: [correct], optionsAs: "text" };
  }
  if (a.type === "boolean") {
    const v = attr(entity, a.field) === true;
    return { ...base, kind: "choice", options: [{ id: "ja", label: "Ja" }, { id: "nein", label: "Nein" }], correct: [v ? "ja" : "nein"], optionsAs: "text" };
  }
  if (a.type === "fixed-options") {
    const value = attrText(entity, a.field);
    return { ...base, kind: "choice", options: a.options.map((o) => ({ id: o, label: o })), correct: [value], optionsAs: "text" };
  }
  // entity / same-field als Auswahl: Namen (oder Flaggen) der Objekte
  const others = pool.filter((e) => e.id !== entity.id);
  let preferredIds = neighborIds(entity);
  if (tpl.optionsAs === "flag" && entity.flag) {
    const f = entity.flag;
    preferredIds = others
      .filter((e) => e.flag)
      .sort((x, y) => flagSimilarity(f, y.flag as Flag) - flagSimilarity(f, x.flag as Flag))
      .slice(0, 3)
      .map((e) => e.id);
  }
  const distractorIds = pickDistractors(entity.id, others.map((e) => e.id), preferredIds, n, difficulty, rng);
  const opts = shuffle([entity.id, ...distractorIds], rng).map((id) => {
    const e = rt.entities.get(id) as Entity;
    return { id, label: e.name, ...(e.flag ? { flag: e.flag } : {}) };
  });
  return { ...base, kind: "choice", options: opts, correct: [entity.id], optionsAs: tpl.optionsAs };
}

export function taskFromFixed(t: FixedTask, rng: Rng): Task {
  const base: TaskBase = {
    id: t.id,
    objectiveId: t.objective,
    mechanic: t.kind,
    prompt: t.prompt,
    explanation: t.explanation,
    hints: t.hints,
    ...(t.illustration ? { media: { type: "illustration" as const, id: t.illustration } } : {}),
  };
  if (t.kind === "text") return { ...base, kind: "text", accepted: t.accepted, answerDisplay: t.accepted[0] ?? "" };
  return { ...base, kind: "choice", options: shuffle(t.options, rng).map((o) => ({ id: o, label: o })), correct: t.correct, optionsAs: "text" };
}

/** Rätsel als Auswahl- oder Kartenaufgabe; Ablenker erfüllen bevorzugt schon einige Hinweise. */
export function taskFromRiddle(rt: ModuleRuntime, r: Riddle, difficulty: Difficulty, rng: Rng): Task {
  const answer = rt.entities.get(r.answer) as Entity;
  const pool = rt.entitiesOfPool(r.pool);
  const base: TaskBase = {
    id: `riddle:${r.id}`,
    objectiveId: r.objective,
    mechanic: "riddle",
    prompt: "Wer bin ich?",
    explanation: r.explanation,
    hints: r.clues.map((c) => c.text),
    entityId: answer.id,
  };
  if (r.mode === "map") {
    const mapId = r.mapId ?? answer.map?.mapId ?? "";
    const regionToEntity: Record<string, string> = {};
    for (const e of pool) if (e.map?.mapId === mapId) regionToEntity[e.map.regionId] = e.id;
    return { ...base, kind: "map", mapId, targets: answer.map ? [answer.map.regionId] : [], selectable: Object.keys(regionToEntity), regionToEntity };
  }
  const score = (e: Entity) => r.clues.filter((c) => matchesCheck(e, c.check)).length;
  const others = pool.filter((e) => e.id !== answer.id);
  const preferred = [...others].sort((a, b) => score(b) - score(a)).slice(0, 3).map((e) => e.id);
  const ids = pickDistractors(answer.id, others.map((e) => e.id), preferred, OPTION_COUNT[difficulty] - 1, difficulty, rng);
  const options = shuffle([answer.id, ...ids], rng).map((id) => ({ id, label: (rt.entities.get(id) as Entity).name }));
  return { ...base, kind: "choice", options, correct: [answer.id], optionsAs: "text" };
}

/** Alle Möglichkeiten, ein Lernziel zu üben – für das adaptive System. */
export function taskOptionsForObjective(rt: ModuleRuntime, objectiveId: string): { source: "template" | "fixed" | "riddle"; id: string; mechanic: string }[] {
  const out: { source: "template" | "fixed" | "riddle"; id: string; mechanic: string }[] = [];
  for (const t of rt.templatesForObjective(objectiveId)) out.push({ source: "template", id: t.id, mechanic: t.kind });
  for (const t of rt.fixedTasksForObjective(objectiveId)) out.push({ source: "fixed", id: t.id, mechanic: t.kind });
  for (const r of rt.riddlesForObjective(objectiveId)) out.push({ source: "riddle", id: r.id, mechanic: "riddle" });
  return out;
}

export function buildTask(
  rt: ModuleRuntime,
  option: { source: "template" | "fixed" | "riddle"; id: string },
  objectiveId: string,
  difficulty: Difficulty,
  rng: Rng,
): Task | null {
  if (option.source === "template") {
    const tpl = rt.templates.get(option.id);
    const entityId = rt.objectives.get(objectiveId)?.entityId;
    const entity = entityId ? rt.entities.get(entityId) : undefined;
    return tpl && entity ? taskFromTemplate(rt, tpl, entity, difficulty, rng) : null;
  }
  if (option.source === "fixed") {
    const t = rt.module.tasks.find((x) => x.id === option.id);
    return t ? taskFromFixed(t, rng) : null;
  }
  const r = rt.module.riddles.find((x) => x.id === option.id);
  return r ? taskFromRiddle(rt, r, difficulty, rng) : null;
}
