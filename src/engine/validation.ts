/**
 * Validierung von Lernmodulen: Schema (Zod) + inhaltliche Querverweise.
 * Achtung: Eine technische Prüfung beweist nicht, dass die Inhalte sachlich stimmen.
 */
import { z } from "zod";
import { LearningModuleSchema, MAX_MODULE_BYTES, MODULE_SCHEMA_VERSION, type LearningModule } from "../schemas/module";
import { GAME_TYPE_MAP, type References } from "../games/definitions";
import { ILLUSTRATION_SET } from "../assets/illustrations/ids";
import { createRuntime } from "./runtime";
import { riddleSolutions } from "./riddles";
import { taskOptionsForObjective } from "./tasks";

export interface Issue {
  path: string;
  message: string;
}

export interface ValidationResult {
  ok: boolean;
  module?: LearningModule;
  errors: Issue[];
  warnings: Issue[];
  stats?: { entities: number; objectives: number; chapters: number; activities: number; tasks: number };
}

const DANGEROUS = /<\s*(script|iframe|object|embed|img|svg|style|link)\b|javascript:|data:text\/html|\bon[a-z]+\s*=/i;
const URL_RE = /\bhttps?:\/\/|\bwww\./i;

function scanStrings(value: unknown, path: string, out: Issue[], allowUrl: (p: string) => boolean) {
  if (typeof value === "string") {
    if (DANGEROUS.test(value)) out.push({ path, message: "Enthält HTML oder Skript-Code. Lernmodule dürfen nur reinen Text enthalten." });
    else if (URL_RE.test(value) && !allowUrl(path)) out.push({ path, message: "Externe Links sind in Lerninhalten nicht erlaubt (nur in den Quellenangaben)." });
    return;
  }
  if (Array.isArray(value)) value.forEach((v, i) => scanStrings(v, `${path}[${i}]`, out, allowUrl));
  else if (value && typeof value === "object") for (const [k, v] of Object.entries(value)) scanStrings(v, path ? `${path}.${k}` : k, out, allowUrl);
}

function zodIssues(err: z.ZodError, prefix = ""): Issue[] {
  return err.issues.map((i) => ({ path: prefix + i.path.map(String).join("."), message: germanZodMessage(i) }));
}

function germanZodMessage(i: z.core.$ZodIssue): string {
  switch (i.code) {
    case "invalid_type":
      return i.input === undefined ? "Pflichtangabe fehlt." : `Falscher Datentyp (erwartet: ${i.expected}).`;
    case "too_small":
      return `Zu wenig/zu kurz (mindestens ${String(i.minimum)}).`;
    case "too_big":
      return `Zu viel/zu lang (höchstens ${String(i.maximum)}).`;
    case "invalid_value":
      return `Ungültiger Wert. Erlaubt: ${i.values.map(String).join(", ")}.`;
    case "invalid_union":
      return "Passt zu keiner erlaubten Variante.";
    case "unrecognized_keys":
      return `Unbekannte Felder: ${i.keys.join(", ")}.`;
    default:
      return i.message;
  }
}

export function validateModuleText(text: string): ValidationResult {
  if (new Blob([text]).size > MAX_MODULE_BYTES) {
    return { ok: false, errors: [{ path: "", message: `Die Datei ist zu groß (maximal ${MAX_MODULE_BYTES / 1024 / 1024} MB).` }], warnings: [] };
  }
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch (e) {
    return { ok: false, errors: [{ path: "", message: `Kein gültiges JSON: ${(e as Error).message}` }], warnings: [] };
  }
  return validateModule(data);
}

export function validateModule(data: unknown): ValidationResult {
  const errors: Issue[] = [];
  const warnings: Issue[] = [];
  if (!data || typeof data !== "object" || Array.isArray(data)) return { ok: false, errors: [{ path: "", message: "Ein Lernmodul muss ein JSON-Objekt sein." }], warnings };
  const raw = data as Record<string, unknown>;
  if (raw["format"] !== "lerniversum-module") errors.push({ path: "format", message: 'Feld "format" muss "lerniversum-module" sein.' });
  if (typeof raw["schemaVersion"] === "number" && raw["schemaVersion"] !== MODULE_SCHEMA_VERSION) {
    return { ok: false, errors: [{ path: "schemaVersion", message: `Schema-Version ${String(raw["schemaVersion"])} wird nicht unterstützt (unterstützt: ${MODULE_SCHEMA_VERSION}).` }], warnings };
  }
  scanStrings(data, "", errors, (p) => /^sources\[\d+\]\.url$/.test(p));

  const parsed = LearningModuleSchema.safeParse(data);
  if (!parsed.success) return { ok: false, errors: [...errors, ...zodIssues(parsed.error)], warnings };
  const m = parsed.data;

  // ---------- Doppelte IDs ----------
  const dup = (label: string, path: string, ids: string[]) => {
    const seen = new Set<string>();
    for (const id of ids) {
      if (seen.has(id)) errors.push({ path, message: `${label} "${id}" ist doppelt vergeben.` });
      seen.add(id);
    }
  };
  const activities = m.chapters.flatMap((c) => c.activities);
  dup("Objekt-ID", "entities", m.entities.map((e) => e.id));
  dup("Lernziel-ID", "objectives", [...m.objectiveTemplates.map((o) => o.id), ...m.objectives.map((o) => o.id)]);
  dup("Gruppen-ID", "objectiveGroups", m.objectiveGroups.map((g) => g.id));
  dup("Aufgabenvorlagen-ID", "taskTemplates", m.taskTemplates.map((t) => t.id));
  dup("Aufgaben-ID", "tasks", m.tasks.map((t) => t.id));
  dup("Rätsel-ID", "riddles", m.riddles.map((r) => r.id));
  dup("Kapitel-ID", "chapters", m.chapters.map((c) => c.id));
  dup("Aktivitäts-ID", "chapters.activities", activities.map((a) => a.id));
  dup("Sammelstück-ID", "rewards.items", m.rewards.items.map((i) => i.id));
  dup("Abzeichen-ID", "rewards.badges", m.rewards.badges.map((i) => i.id));
  dup("Quellen-ID", "sources", m.sources.map((s) => s.id));
  dup("Karten-ID", "maps", m.maps.map((x) => x.id));

  const kinds = new Set(m.entities.map((e) => e.kind));
  const entityIds = new Set(m.entities.map((e) => e.id));
  const groupIds = new Set(m.objectiveGroups.map((g) => g.id));
  const objTplIds = new Set(m.objectiveTemplates.map((o) => o.id));
  const objIds = new Set(m.objectives.map((o) => o.id));
  const sourceIds = new Set(m.sources.map((s) => s.id));
  const maps = new Map(m.maps.map((x) => [x.id, x]));
  const templateIds = new Set(m.taskTemplates.map((t) => t.id));
  const taskIds = new Set(m.tasks.map((t) => t.id));
  const riddleIds = new Set(m.riddles.map((r) => r.id));
  const itemIds = new Set(m.rewards.items.map((i) => i.id));
  const badgeIds = new Set(m.rewards.badges.map((i) => i.id));
  const rt = createRuntime(m);
  const poolEntities = (pool: { kinds: string[]; ids?: string[] | undefined }, path: string) => {
    for (const k of pool.kinds) if (!kinds.has(k)) errors.push({ path, message: `Unbekannte Objektart "${k}".` });
    for (const id of pool.ids ?? []) if (!entityIds.has(id)) errors.push({ path, message: `Unbekanntes Objekt "${id}".` });
    const list = rt.entitiesOfPool(pool);
    if (!list.length) errors.push({ path, message: "Die Auswahl enthält keine Objekte." });
    return list;
  };
  const checkField = (pool: { kinds: string[]; ids?: string[] | undefined }, field: string, path: string) => {
    if (field === "name" || field === "id") return;
    const missing = rt.entitiesOfPool(pool).filter((e) => e.attributes[field] === undefined);
    if (missing.length) errors.push({ path, message: `Feld "${field}" fehlt bei: ${missing.slice(0, 5).map((e) => e.name).join(", ")}${missing.length > 5 ? " …" : ""}.` });
  };
  const illu = (id: string | undefined, path: string) => {
    if (id && !ILLUSTRATION_SET.has(id)) errors.push({ path, message: `Unbekannte Illustration "${id}". Erlaubt sind nur eingebaute Illustrationen.` });
  };

  illu(m.theme.illustration, "theme.illustration");

  // ---------- Objekte ----------
  m.entities.forEach((e, i) => {
    const p = `entities[${i}] (${e.name})`;
    illu(e.illustration, `${p}.illustration`);
    if (e.map) {
      const mp = maps.get(e.map.mapId);
      if (!mp) errors.push({ path: `${p}.map`, message: `Karte "${e.map.mapId}" existiert nicht.` });
      else if (![...mp.regions, ...mp.lines, ...mp.areas].some((r) => r.id === e.map?.regionId)) errors.push({ path: `${p}.map`, message: `Gebiet "${e.map.regionId}" gibt es auf der Karte "${mp.id}" nicht.` });
    }
    e.facts.forEach((f, j) => {
      if (f.source && !sourceIds.has(f.source)) errors.push({ path: `${p}.facts[${j}]`, message: `Quelle "${f.source}" ist nicht angegeben.` });
    });
    const neighbors = e.attributes["neighbors"];
    if (Array.isArray(neighbors)) for (const n of neighbors) if (!entityIds.has(n)) errors.push({ path: `${p}.attributes.neighbors`, message: `Nachbar "${n}" ist kein Objekt.` });
  });
  const factCount = m.entities.reduce((s, e) => s + e.facts.length, 0);
  if (factCount > 0 && m.entities.every((e) => e.facts.every((f) => !f.source))) warnings.push({ path: "entities", message: "Keine Fakten verweisen auf eine Quelle." });

  // ---------- Lernziele ----------
  m.objectiveTemplates.forEach((o, i) => {
    if (!groupIds.has(o.group)) errors.push({ path: `objectiveTemplates[${i}]`, message: `Lernziel-Gruppe "${o.group}" fehlt.` });
    poolEntities(o.appliesTo, `objectiveTemplates[${i}].appliesTo`);
  });
  m.objectives.forEach((o, i) => {
    if (!groupIds.has(o.group)) errors.push({ path: `objectives[${i}]`, message: `Lernziel-Gruppe "${o.group}" fehlt.` });
  });

  // ---------- Aufgabenvorlagen ----------
  m.taskTemplates.forEach((t, i) => {
    const p = `taskTemplates[${i}] (${t.id})`;
    if (!objTplIds.has(t.objective)) errors.push({ path: p, message: `Lernziel-Vorlage "${t.objective}" existiert nicht.` });
    const pool = poolEntities(t.pool, `${p}.pool`);
    const a = t.answer;
    if (a.type !== "entity") checkField(t.pool, a.field, `${p}.answer`);
    if (a.type === "fixed-options") {
      for (const e of pool) {
        const v = String(e.attributes[a.field] ?? "");
        if (!a.options.includes(v)) errors.push({ path: `${p}.answer`, message: `Wert "${v}" von ${e.name} fehlt in den Antwortoptionen.` });
      }
    }
    if (t.kind === "map") {
      const mapId = t.mapId;
      if (!mapId || !maps.has(mapId)) errors.push({ path: p, message: "Kartenaufgaben brauchen eine vorhandene Karte (mapId)." });
      else for (const e of pool) if (e.map?.mapId !== mapId) errors.push({ path: p, message: `${e.name} ist nicht auf der Karte "${mapId}" eingezeichnet.` });
    }
    if (t.optionsAs === "flag" || t.media === "flag") for (const e of pool) if (!e.flag) errors.push({ path: p, message: `${e.name} hat keine Flagge.` });
    if (t.kind === "choice" && a.type !== "boolean" && a.type !== "fixed-options" && pool.length < 3) errors.push({ path: p, message: "Für Auswahlaufgaben braucht die Auswahl mindestens 3 Objekte." });
    // Mehrdeutigkeit: Wird nach dem Objekt gefragt und der Text verrät nur ein Feld, muss dieses Feld eindeutig sein.
    if (a.type === "entity") {
      const fields = [...t.prompt.matchAll(/\{attr\.([A-Za-z0-9_]+)\}/g)].map((x) => x[1] as string);
      for (const f of fields) {
        const values = pool.map((e) => String(e.attributes[f] ?? ""));
        const d = values.filter((v, j) => values.indexOf(v) !== j);
        if (d.length) errors.push({ path: p, message: `Mehrdeutig: Mehrere Objekte haben bei "${f}" denselben Wert (${[...new Set(d)].join(", ")}).` });
      }
      if (t.media === "none" && fields.length === 0 && !t.prompt.includes("{name}") && t.kind !== "map") warnings.push({ path: p, message: "Die Frage verrät nicht, welches Objekt gemeint ist." });
    }
    if (a.type === "field" && t.kind === "choice") {
      const names = pool.map((e) => String(e.attributes[a.field] ?? ""));
      if (new Set(names).size < 3) errors.push({ path: p, message: "Zu wenige verschiedene Antworten für eine Auswahl." });
    }
  });

  // ---------- Feste Aufgaben ----------
  m.tasks.forEach((t, i) => {
    const p = `tasks[${i}] (${t.id})`;
    if (!rt.objectives.has(t.objective)) errors.push({ path: p, message: `Lernziel "${t.objective}" ist nicht definiert.` });
    illu(t.illustration, `${p}.illustration`);
    if (t.kind === "choice") {
      const norm = t.options.map((o) => o.trim().toLowerCase());
      if (new Set(norm).size !== norm.length) errors.push({ path: p, message: "Antwortoptionen sind doppelt (mehrdeutig)." });
      for (const c of t.correct) if (!t.options.includes(c)) errors.push({ path: p, message: `Richtige Antwort "${c}" steht nicht in den Optionen.` });
      if (t.correct.length >= t.options.length) errors.push({ path: p, message: "Alle Optionen sind richtig – das ist keine Aufgabe." });
    }
  });

  // ---------- Rätsel: Eindeutigkeit ----------
  m.riddles.forEach((r, i) => {
    const p = `riddles[${i}] (${r.id})`;
    if (!objIds.has(r.objective) && !rt.objectives.has(r.objective)) errors.push({ path: p, message: `Lernziel "${r.objective}" existiert nicht.` });
    const pool = poolEntities(r.pool, `${p}.pool`);
    if (!pool.some((e) => e.id === r.answer)) errors.push({ path: p, message: `Lösung "${r.answer}" ist nicht in der Auswahl.` });
    else {
      const sol = riddleSolutions(r, pool);
      if (sol.length !== 1 || sol[0]?.id !== r.answer)
        errors.push({ path: p, message: `Die Hinweise sind nicht eindeutig: Sie passen auf ${sol.map((e) => e.name).join(", ") || "nichts"}.` });
    }
    if (r.mode === "map" && (!r.mapId || !maps.has(r.mapId))) errors.push({ path: p, message: "Karten-Rätsel brauchen eine vorhandene Karte." });
  });

  // ---------- Kapitel & Aktivitäten ----------
  const usedObjectives = new Set<string>();
  const seenChapters = new Set<string>();
  m.chapters.forEach((c, ci) => {
    const cp = `chapters[${ci}] (${c.title})`;
    illu(c.illustration, `${cp}.illustration`);
    for (const u of c.unlockAfter) if (!seenChapters.has(u)) errors.push({ path: cp, message: `Kapitel "${u}" muss vorher existieren (unlockAfter).` });
    seenChapters.add(c.id);
    c.activities.forEach((a, ai) => {
      const ap = `${cp}.activities[${ai}] (${a.title})`;
      illu(a.illustration, `${ap}.illustration`);
      const gt = GAME_TYPE_MAP.get(a.gameType);
      if (!gt) {
        errors.push({ path: ap, message: `Spielart "${a.gameType}" wird nicht unterstützt.` });
        return;
      }
      const cfg = gt.configSchema.safeParse(a.config);
      if (!cfg.success) {
        errors.push(...zodIssues(cfg.error, `${ap}.config.`));
        return;
      }
      const refs: References = gt.references(cfg.data);
      for (const id of refs.templates ?? []) if (!templateIds.has(id)) errors.push({ path: ap, message: `Aufgabenvorlage "${id}" fehlt.` });
      for (const id of refs.tasks ?? []) if (!taskIds.has(id)) errors.push({ path: ap, message: `Aufgabe "${id}" fehlt.` });
      for (const id of refs.riddles ?? []) if (!riddleIds.has(id)) errors.push({ path: ap, message: `Rätsel "${id}" fehlt.` });
      for (const id of refs.entities ?? []) if (!entityIds.has(id)) errors.push({ path: ap, message: `Objekt "${id}" fehlt.` });
      for (const id of refs.maps ?? []) if (!maps.has(id)) errors.push({ path: ap, message: `Karte "${id}" fehlt.` });
      for (const id of refs.objectiveTemplates ?? []) if (!objTplIds.has(id)) errors.push({ path: ap, message: `Lernziel-Vorlage "${id}" fehlt.` });
      for (const id of refs.objectives ?? []) if (!objIds.has(id)) errors.push({ path: ap, message: `Lernziel "${id}" fehlt.` });
      for (const pool of refs.pools ?? []) poolEntities(pool, `${ap}.config`);
      for (const f of refs.fields ?? []) checkField(f.pool, f.field, `${ap}.config`);
      if (a.gameType === "multiple-choice" || a.gameType === "text-input") {
        const c2 = cfg.data as { templates: string[]; tasks: string[] };
        if (!c2.templates.length && !c2.tasks.length) errors.push({ path: ap, message: "Keine Aufgaben angegeben." });
      }
      if (a.gameType === "mission") {
        const c3 = cfg.data as { steps: unknown[]; adaptive?: unknown };
        if (!c3.steps.length && !c3.adaptive) errors.push({ path: ap, message: "Die Mission hat keine Schritte." });
      }
      // Objekte in Pools mit Lernziel-Vorlage gelten als "erreichbar"
      for (const tplId of refs.objectiveTemplates ?? []) for (const pool of refs.pools ?? []) for (const e of rt.entitiesOfPool(pool)) usedObjectives.add(`${tplId}:${e.id}`);
      for (const id of refs.objectives ?? []) usedObjectives.add(id);
      for (const id of a.rewards.items) if (!itemIds.has(id)) errors.push({ path: ap, message: `Sammelstück "${id}" fehlt.` });
      for (const id of a.rewards.badges) if (!badgeIds.has(id)) errors.push({ path: ap, message: `Abzeichen "${id}" fehlt.` });
      if (a.rewards.certificate && !m.rewards.certificate) errors.push({ path: ap, message: "Urkunde vergeben, aber rewards.certificate fehlt." });
    });
  });
  m.rewards.items.forEach((x, i) => illu(x.illustration, `rewards.items[${i}]`));
  m.rewards.badges.forEach((x, i) => illu(x.illustration, `rewards.badges[${i}]`));
  for (const k of m.rewards.stampKinds) if (!kinds.has(k)) errors.push({ path: "rewards.stampKinds", message: `Unbekannte Objektart "${k}".` });

  // ---------- Erreichbarkeit der Lernziele ----------
  for (const o of rt.objectives.values()) {
    const practicable = taskOptionsForObjective(rt, o.id).length > 0 || usedObjectives.has(o.id);
    if (!practicable) (o.core ? errors : warnings).push({ path: "objectives", message: `Lernziel "${o.label}" kann in keiner Aufgabe geübt werden.` });
  }
  if (!m.sources.length) errors.push({ path: "sources", message: "Quellenangaben fehlen." });

  return {
    ok: errors.length === 0,
    ...(errors.length === 0 ? { module: m } : {}),
    errors,
    warnings,
    stats: { entities: m.entities.length, objectives: rt.objectives.size, chapters: m.chapters.length, activities: activities.length, tasks: m.taskTemplates.length + m.tasks.length + m.riddles.length },
  };
}
