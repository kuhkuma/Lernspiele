/**
 * Spielarten-Definitionen ohne Darstellung (für Validierung, Lernstudio und Prompt-Generator).
 * Die React-Komponenten werden in src/games/registry.tsx zugeordnet.
 * Neue Spielart registrieren: siehe docs/ARCHITECTURE.md → "Neue Spielmechanik".
 */
import { z } from "zod";
import { IdSchema } from "../schemas/module";

const Pool = z.object({ kinds: z.array(IdSchema).min(1), ids: z.array(IdSchema).optional() });
const Field = z.object({ field: z.string(), label: z.string().min(1).max(60) });
const Face = z.discriminatedUnion("type", [z.object({ type: z.literal("field"), field: z.string() }), z.object({ type: z.literal("flag") })]);

export interface References {
  templates?: string[];
  tasks?: string[];
  riddles?: string[];
  entities?: string[];
  maps?: string[];
  objectiveTemplates?: string[];
  objectives?: string[];
  pools?: { kinds: string[]; ids?: string[] | undefined }[];
  fields?: { pool: { kinds: string[]; ids?: string[] | undefined }; field: string }[];
}

export interface GameTypeDefinition<C = unknown> {
  type: string;
  name: string;
  /** Kurzbeschreibung für Lernstudio und KI-Prompt */
  description: string;
  /** Welche Antwortarten die Spielart auswertet */
  answers: string;
  configSchema: z.ZodType<C>;
  references(config: C): References;
  /** Beispielkonfiguration für den KI-Prompt */
  example: Record<string, unknown>;
}

function def<S extends z.ZodType>(d: Omit<GameTypeDefinition<z.infer<S>>, "configSchema"> & { configSchema: S }): GameTypeDefinition<z.infer<S>> {
  return d as GameTypeDefinition<z.infer<S>>;
}

export const GAME_TYPES: GameTypeDefinition<any>[] = [
  def({
    type: "explore",
    name: "Freie Erkundung",
    description: "Objekte (optional auf einer Karte) antippen und Wissenskärtchen lesen. Markiert Lernziele als kennengelernt.",
    answers: "keine Bewertung – nur Entdecken",
    configSchema: z.object({ pool: Pool, mapId: IdSchema.optional(), fields: z.array(Field).default([]), showFlag: z.boolean().default(false) }),
    references: (c) => ({ pools: [c.pool], maps: c.mapId ? [c.mapId] : [], fields: c.fields.map((f) => ({ pool: c.pool, field: f.field })) }),
    example: { pool: { kinds: ["planet"] }, fields: [{ field: "position", label: "Platz ab der Sonne" }] },
  }),
  def({
    type: "knowledge-cards",
    name: "Wissenskarten",
    description: "Ein Kartenstapel mit Wissenskarten zum Umdrehen und Vorlesen.",
    answers: "keine Bewertung – nur Kennenlernen",
    configSchema: z.object({ pool: Pool, fields: z.array(Field).default([]), includeOptional: z.boolean().default(true) }),
    references: (c) => ({ pools: [c.pool], fields: c.fields.map((f) => ({ pool: c.pool, field: f.field })) }),
    example: { pool: { kinds: ["tier"] }, fields: [{ field: "lebensraum", label: "Lebensraum" }] },
  }),
  def({
    type: "multiple-choice",
    name: "Auswahl-Quiz",
    description: "Fragen mit mehreren Antworten. Aufgaben aus Vorlagen (für jedes Objekt) und festen Aufgaben.",
    answers: "eine richtige Option (Text oder Flagge)",
    configSchema: z.object({ templates: z.array(IdSchema).default([]), tasks: z.array(IdSchema).default([]), rounds: z.number().int().min(2).max(24).default(8) }),
    references: (c) => ({ templates: c.templates, tasks: c.tasks }),
    example: { templates: ["ergebnis-auswahl"], tasks: [], rounds: 8 },
  }),
  def({
    type: "map-find",
    name: "Wo liegt das?",
    description: "Suchmission auf einer Karte: das gesuchte Gebiet antippen. Bei Schwierigkeiten erst Tipp, dann kurze Hervorhebung, dann neuer Versuch.",
    answers: "Gebiet auf der Karte",
    configSchema: z.object({ templates: z.array(IdSchema).min(1), rounds: z.number().int().min(2).max(24).default(8) }),
    references: (c) => ({ templates: c.templates }),
    example: { templates: ["land-auf-karte"], rounds: 8 },
  }),
  def({
    type: "text-input",
    name: "Lückentext",
    description: "Die Antwort eintippen oder aus Buchstaben legen. Großzügige Prüfung (Groß-/Kleinschreibung, Umlaute, ein Tippfehler).",
    answers: "Text",
    configSchema: z.object({ templates: z.array(IdSchema).default([]), tasks: z.array(IdSchema).default([]), rounds: z.number().int().min(2).max(20).default(6) }),
    references: (c) => ({ templates: c.templates, tasks: c.tasks }),
    example: { templates: ["ergebnis-eintippen"], rounds: 6 },
  }),
  def({
    type: "map-puzzle",
    name: "Kartenpuzzle",
    description: "Gebiete als Puzzleteile per Drag-and-drop (oder Antippen) an die richtige Stelle setzen. Magneteffekt, Umrisse je nach Schwierigkeit.",
    answers: "Position der Puzzleteile",
    configSchema: z.object({ mapId: IdSchema, pool: Pool, objective: IdSchema }),
    references: (c) => ({ maps: [c.mapId], pools: [c.pool], objectiveTemplates: [c.objective] }),
    example: { mapId: "karte", pool: { kinds: ["land"] }, objective: "lage" },
  }),
  def({
    type: "matching",
    name: "Zuordnen",
    description: "Paare verbinden (z. B. Land ↔ Hauptstadt) per Ziehen oder Antippen.",
    answers: "Paare",
    configSchema: z.object({ pool: Pool, rightField: z.string(), objective: IdSchema, count: z.number().int().min(3).max(8).default(5), prompt: z.string().min(1).max(200) }),
    references: (c) => ({ pools: [c.pool], objectiveTemplates: [c.objective], fields: [{ pool: c.pool, field: c.rightField }] }),
    example: { pool: { kinds: ["aufgabe"] }, rightField: "ergebnis", objective: "ergebnis", count: 5, prompt: "Verbinde jede Aufgabe mit ihrem Ergebnis." },
  }),
  def({
    type: "memory",
    name: "Memory",
    description: "Paare aufdecken. Kartenseiten zeigen Namen, Feldwerte oder Flaggen.",
    answers: "Paare",
    configSchema: z.object({ pool: Pool, faceA: Face, faceB: Face, objective: IdSchema, pairs: z.number().int().min(3).max(10).default(6) }),
    references: (c) => ({
      pools: [c.pool],
      objectiveTemplates: [c.objective],
      fields: [c.faceA, c.faceB].flatMap((f) => (f.type === "field" ? [{ pool: c.pool, field: f.field }] : [])),
    }),
    example: { pool: { kinds: ["aufgabe"] }, faceA: { type: "field", field: "name" }, faceB: { type: "field", field: "ergebnis" }, objective: "ergebnis", pairs: 6 },
  }),
  def({
    type: "ordering",
    name: "Reihenfolge",
    description: "Elemente in die richtige Reihenfolge bringen (nach einem Zahlenwert sortiert).",
    answers: "Reihenfolge",
    configSchema: z.object({
      pool: Pool,
      sortField: z.string(),
      labelField: z.string().default("name"),
      /** Mindestabstand der Sortierwerte, damit die Reihenfolge eindeutig erkennbar ist */
      minGap: z.number().nonnegative().default(0),
      direction: z.enum(["asc", "desc"]).default("asc"),
      count: z.number().int().min(3).max(8).default(5),
      prompt: z.string().min(1).max(200),
      startLabel: z.string().min(1).max(40),
      endLabel: z.string().min(1).max(40),
      objective: IdSchema,
    }),
    references: (c) => ({ pools: [c.pool], objectives: [c.objective], fields: [{ pool: c.pool, field: c.sortField }, { pool: c.pool, field: c.labelField }] }),
    example: { pool: { kinds: ["aufgabe"] }, sortField: "ergebnis", direction: "asc", count: 5, prompt: "Sortiere nach dem Ergebnis.", startLabel: "klein", endLabel: "groß", objective: "ordnen" },
  }),
  def({
    type: "categorize",
    name: "Sortieren in Gruppen",
    description: "Elemente per Drag-and-drop (oder Antippen) in die passende Gruppe legen.",
    answers: "Gruppe",
    configSchema: z.object({
      pool: Pool,
      field: z.string(),
      categories: z.array(z.object({ value: z.string(), label: z.string().min(1).max(60) })).min(2).max(5),
      prompt: z.string().min(1).max(200),
      objective: IdSchema,
      count: z.number().int().min(3).max(12).default(8),
    }),
    references: (c) => ({ pools: [c.pool], objectiveTemplates: [c.objective], fields: [{ pool: c.pool, field: c.field }] }),
    example: { pool: { kinds: ["tier"] }, field: "klasse", categories: [{ value: "säugetier", label: "Säugetiere" }, { value: "vogel", label: "Vögel" }], prompt: "Wohin gehört das Tier?", objective: "klasse", count: 8 },
  }),
  def({
    type: "riddle",
    name: "Hinweis-Rätsel",
    description: "Detektivspiel: Hinweise nacheinander aufdecken und die Lösung finden. Weniger Hinweise = selbstständiger gelöst.",
    answers: "Auswahl oder Karte",
    configSchema: z.object({ riddles: z.array(IdSchema).min(1), rounds: z.number().int().min(1).max(20).default(6) }),
    references: (c) => ({ riddles: c.riddles }),
    example: { riddles: ["raetsel-1", "raetsel-2"], rounds: 2 },
  }),
  def({
    type: "mission",
    name: "Missionssequenz",
    description: "Eine kleine Geschichte mit mehreren Aufgaben hintereinander (z. B. Post ausliefern, Schatzsuche). Feste Schritte und/oder adaptive Schritte.",
    answers: "je nach Schritt",
    configSchema: z.object({
      theme: z.enum(["post", "journey", "treasure"]),
      intro: z.string().min(1).max(400),
      outro: z.string().min(1).max(400),
      steps: z
        .array(z.union([z.object({ template: IdSchema, entity: IdSchema }), z.object({ task: IdSchema }), z.object({ riddle: IdSchema })]))
        .default([]),
      adaptive: z.object({ templates: z.array(IdSchema).min(1), count: z.number().int().min(1).max(12) }).optional(),
    }),
    references: (c) => ({
      templates: [...c.steps.flatMap((s) => ("template" in s ? [s.template] : [])), ...(c.adaptive?.templates ?? [])],
      entities: c.steps.flatMap((s) => ("entity" in s ? [s.entity] : [])),
      tasks: c.steps.flatMap((s) => ("task" in s ? [s.task] : [])),
      riddles: c.steps.flatMap((s) => ("riddle" in s ? [s.riddle] : [])),
    }),
    example: { theme: "treasure", intro: "Hilf beim Schatz!", outro: "Geschafft!", steps: [{ template: "ergebnis-auswahl", entity: "3x4" }], adaptive: { templates: ["ergebnis-eintippen"], count: 3 } },
  }),
  def({
    type: "journey",
    name: "Virtuelle Reise",
    description: "Ein Zug fährt von Station zu Station über eine Karte. An jeder Station: Wissenskarte, kleine Aufgabe, Stempel für den Pass.",
    answers: "je Station eine Aufgabe",
    configSchema: z.object({
      mapId: IdSchema,
      stations: z.array(IdSchema).min(2),
      stationTemplates: z.array(IdSchema).min(1),
      fields: z.array(Field).default([]),
      intro: z.string().min(1).max(400),
    }),
    references: (c) => ({ maps: [c.mapId], entities: c.stations, templates: c.stationTemplates }),
    example: { mapId: "karte", stations: ["a", "b"], stationTemplates: ["vorlage"], fields: [], intro: "Los geht's!" },
  }),
  def({
    type: "flag-builder",
    name: "Flaggenlabor",
    description: "Eine Flagge aus Form und Farben nachbauen.",
    answers: "Form und Farben einer Flagge",
    configSchema: z.object({ pool: Pool, objective: IdSchema, rounds: z.number().int().min(1).max(12).default(5) }),
    references: (c) => ({ pools: [c.pool], objectiveTemplates: [c.objective] }),
    example: { pool: { kinds: ["land"] }, objective: "flagge", rounds: 5 },
  }),
];

export const GAME_TYPE_MAP = new Map(GAME_TYPES.map((g) => [g.type, g]));

/** Spielart als Ergebnismechanik für das Lernsystem */
export const MECHANIC_LABEL: Record<string, string> = {
  choice: "Auswahl",
  map: "Karte",
  text: "Eintippen",
  riddle: "Rätsel",
  match: "Zuordnen",
  memory: "Memory",
  puzzle: "Puzzle",
  order: "Reihenfolge",
  categorize: "Sortieren",
  "flag-build": "Flaggenlabor",
};
