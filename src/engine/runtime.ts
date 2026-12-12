/**
 * Laufzeitmodell eines Lernmoduls: expandiert Lernziel-Vorlagen zu konkreten Lernzielen
 * und stellt Nachschlagefunktionen für Spiele und das adaptive System bereit.
 */
import type { Entity, LearningModule, MapAsset, TaskTemplate } from "../schemas/module";

export interface ObjectiveDef {
  id: string;
  group: string;
  label: string;
  core: boolean;
  /** Vorlage, aus der das Lernziel entstanden ist (oder die eigene ID bei festen Lernzielen) */
  templateId: string;
  entityId?: string;
}

export interface ModuleRuntime {
  module: LearningModule;
  entities: Map<string, Entity>;
  objectives: Map<string, ObjectiveDef>;
  templates: Map<string, TaskTemplate>;
  maps: Map<string, MapAsset>;
  entitiesOfPool(pool: { kinds: string[]; ids?: string[] | undefined }): Entity[];
  /** Vorlagen, die ein bestimmtes Lernziel üben */
  templatesForObjective(objectiveId: string): TaskTemplate[];
  fixedTasksForObjective(objectiveId: string): LearningModule["tasks"];
  riddlesForObjective(objectiveId: string): LearningModule["riddles"];
  objectiveId(templateObjective: string, entityId: string): string;
}

export function attr(entity: Entity, field: string): unknown {
  if (field === "name") return entity.name;
  if (field === "id") return entity.id;
  return entity.attributes[field];
}

export function attrText(entity: Entity, field: string): string {
  const v = attr(entity, field);
  if (Array.isArray(v)) return v.join(", ");
  return v === undefined || v === null ? "" : String(v);
}

/** Ersetzt {name}, {nameWithArticle}, {locationHint} und {attr.feld} in einem Text. */
export function fill(text: string, entity?: Entity): string {
  if (!entity) return text;
  return text.replace(/\{(nameWithArticle|name|locationHint|attr\.([A-Za-z0-9_]+))\}/g, (_m, key: string, field?: string) => {
    if (key === "name") return entity.name;
    if (key === "locationHint") return entity.locationHint ?? "";
    if (key === "nameWithArticle") return entity.nameWithArticle ?? entity.name;
    return field ? attrText(entity, field) : "";
  });
}

/** Satzanfang groß schreiben (z. B. "das Saarland liegt …" → "Das Saarland liegt …"). */
export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function createRuntime(module: LearningModule): ModuleRuntime {
  const entities = new Map(module.entities.map((e) => [e.id, e]));
  const objectives = new Map<string, ObjectiveDef>();
  for (const t of module.objectiveTemplates) {
    for (const e of module.entities) {
      if (!t.appliesTo.kinds.includes(e.kind)) continue;
      if (t.appliesTo.ids && !t.appliesTo.ids.includes(e.id)) continue;
      const id = `${t.id}:${e.id}`;
      objectives.set(id, { id, group: t.group, label: fill(t.label, e), core: t.core, templateId: t.id, entityId: e.id });
    }
  }
  for (const o of module.objectives) objectives.set(o.id, { ...o, templateId: o.id });

  const templates = new Map(module.taskTemplates.map((t) => [t.id, t]));
  const maps = new Map(module.maps.map((m) => [m.id, m]));

  const entitiesOfPool = (pool: { kinds: string[]; ids?: string[] | undefined }) =>
    module.entities.filter((e) => pool.kinds.includes(e.kind) && (!pool.ids || pool.ids.includes(e.id)));

  const objectiveId = (templateObjective: string, entityId: string) => `${templateObjective}:${entityId}`;

  return {
    module,
    entities,
    objectives,
    templates,
    maps,
    entitiesOfPool,
    objectiveId,
    templatesForObjective(objId) {
      const def = objectives.get(objId);
      if (!def || !def.entityId) return [];
      const entity = entities.get(def.entityId);
      return module.taskTemplates.filter(
        (t) => t.objective === def.templateId && entity !== undefined && entitiesOfPool(t.pool).some((e) => e.id === entity.id),
      );
    },
    fixedTasksForObjective: (objId) => module.tasks.filter((t) => t.objective === objId),
    riddlesForObjective: (objId) => module.riddles.filter((r) => r.objective === objId),
  };
}
