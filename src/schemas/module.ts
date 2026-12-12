/**
 * Lernmodul-Schema (Version 1).
 * Ein Lernmodul ist rein deklarativ: Daten, keine ausführbaren Inhalte.
 * Dokumentation: docs/MODULE_SCHEMA.md
 */
import { z } from "zod";

export const MODULE_SCHEMA_VERSION = 1;
export const MAX_MODULE_BYTES = 3 * 1024 * 1024;

export const IdSchema = z
  .string()
  .regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/, "IDs dürfen nur Buchstaben, Ziffern, Punkt, Unterstrich und Bindestrich enthalten");
/** Verweis auf ein Lernziel; konkrete Lernziele aus Vorlagen heißen "vorlage:objekt", z. B. "hauptstadt:DE-BY". */
export const ObjectiveRefSchema = z.string().regex(/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}(:[A-Za-z0-9][A-Za-z0-9_.-]{0,63})?$/, "Ungültiger Lernziel-Verweis");
const Text = z.string().trim().min(1).max(800);
const ShortText = z.string().trim().min(1).max(160);
const SvgPath = z
  .string()
  .max(400_000)
  .regex(/^[MLHVCSQTAZmlhvcsqtaz0-9.,\s-]+$/, "Ungültige Kartenform (nur SVG-Pfaddaten erlaubt)");
const Hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Farbe als #RRGGBB");

export const ColorSchema = z.object({ name: ShortText, hex: Hex });
export type FlagColor = z.infer<typeof ColorSchema>;

/** Flaggen werden aus wenigen Grundformen beschrieben und von der Plattform gezeichnet. */
export const FlagSchema = z.discriminatedUnion("layout", [
  z.object({ layout: z.literal("horizontal"), ratio: z.tuple([z.number().positive(), z.number().positive()]), colors: z.array(ColorSchema).min(2).max(4) }),
  z.object({ layout: z.literal("vertical"), ratio: z.tuple([z.number().positive(), z.number().positive()]), colors: z.array(ColorSchema).min(2).max(4) }),
  z.object({ layout: z.literal("nordic-cross"), ratio: z.tuple([z.number().positive(), z.number().positive()]), field: ColorSchema, cross: ColorSchema }),
  z.object({ layout: z.literal("centered-cross"), ratio: z.tuple([z.number().positive(), z.number().positive()]), field: ColorSchema, cross: ColorSchema }),
  z.object({ layout: z.literal("hoist-triangle"), ratio: z.tuple([z.number().positive(), z.number().positive()]), top: ColorSchema, bottom: ColorSchema, triangle: ColorSchema }),
]);
export type Flag = z.infer<typeof FlagSchema>;

const AttrValue = z.union([z.string().max(300), z.number(), z.boolean(), z.array(z.string().max(160)).max(40)]);

export const FactSchema = z.object({
  text: Text,
  optional: z.boolean().default(false),
  source: IdSchema.optional(),
});

export const EntitySchema = z.object({
  id: IdSchema,
  kind: IdSchema,
  name: ShortText,
  /** z. B. "das Saarland" – für natürliche Sätze */
  nameWithArticle: ShortText.optional(),
  attributes: z.record(z.string(), AttrValue).default({}),
  tags: z.array(IdSchema).default([]),
  /** Häufige Verwechslungen pro Feld, z. B. { capital: ["Frankfurt am Main"] } */
  confusions: z.record(z.string(), z.array(ShortText)).default({}),
  map: z.object({ mapId: IdSchema, regionId: z.string().max(40) }).optional(),
  marker: z.object({ lat: z.number().min(-90).max(90), lon: z.number().min(-180).max(180), label: ShortText }).optional(),
  flag: FlagSchema.optional(),
  illustration: IdSchema.optional(),
  locationHint: Text.optional(),
  facts: z.array(FactSchema).default([]),
});
export type Entity = z.infer<typeof EntitySchema>;

export const ObjectiveGroupSchema = z.object({
  id: IdSchema,
  label: ShortText,
  /** Kurzform für die Statistik, z. B. "sicher erkannt" */
  masteryVerb: ShortText.default("sicher gelernt"),
  core: z.boolean().default(true),
});

export const ObjectiveTemplateSchema = z.object({
  id: IdSchema,
  group: IdSchema,
  /** Platzhalter {name}, {attr.xyz} */
  label: ShortText,
  appliesTo: z.object({ kinds: z.array(IdSchema).min(1), ids: z.array(IdSchema).optional() }),
  core: z.boolean().default(true),
});

export const ObjectiveSchema = z.object({ id: IdSchema, group: IdSchema, label: ShortText, core: z.boolean().default(true) });

const Pool = z.object({ kinds: z.array(IdSchema).min(1), ids: z.array(IdSchema).optional() });

export const AnswerSchema = z.discriminatedUnion("type", [
  /** Gesucht ist das Objekt selbst (Name auswählen oder auf der Karte tippen). */
  z.object({ type: z.literal("entity") }),
  /** Gesucht ist ein Feldwert des Objekts (z. B. die Hauptstadt). */
  z.object({ type: z.literal("field"), field: z.string() }),
  /** Alle Objekte mit gleichem Feldwert sind richtig (z. B. "ein Land westlich von Deutschland"). */
  z.object({ type: z.literal("same-field"), field: z.string() }),
  /** Ja/Nein anhand eines Wahrheitswerts. */
  z.object({ type: z.literal("boolean"), field: z.string() }),
  /** Feste Auswahlliste, richtig ist der Feldwert des Objekts (z. B. Himmelsrichtungen). */
  z.object({ type: z.literal("fixed-options"), field: z.string(), options: z.array(ShortText).min(2).max(6) }),
]);

export const TaskKindSchema = z.enum(["choice", "map", "text"]);
export type TaskKind = z.infer<typeof TaskKindSchema>;

export const TaskTemplateSchema = z.object({
  id: IdSchema,
  objective: IdSchema,
  kind: TaskKindSchema,
  /** Aufgabentext mit Platzhaltern {name}, {nameWithArticle}, {attr.feld} */
  prompt: Text,
  answer: AnswerSchema,
  pool: Pool,
  /** Antwortoptionen als Flaggen statt Text (nur bei answer.type = entity). */
  optionsAs: z.enum(["text", "flag"]).default("text"),
  /** Bild zur Frage: Flagge oder Illustration des Objekts */
  media: z.enum(["none", "flag", "illustration"]).default("none"),
  mapId: IdSchema.optional(),
  explanation: Text,
  hints: z.array(Text).min(1).max(4),
  /** Für Spielhandlungen: Story-Satz, z. B. "Ein Paket muss nach {attr.capital}." */
  story: Text.optional(),
});
export type TaskTemplate = z.infer<typeof TaskTemplateSchema>;

export const FixedTaskSchema = z.discriminatedUnion("kind", [
  z.object({
    id: IdSchema,
    kind: z.literal("choice"),
    objective: ObjectiveRefSchema,
    prompt: Text,
    options: z.array(ShortText).min(2).max(6),
    correct: z.array(ShortText).min(1),
    explanation: Text,
    hints: z.array(Text).min(1).max(4),
    illustration: IdSchema.optional(),
  }),
  z.object({
    id: IdSchema,
    kind: z.literal("text"),
    objective: ObjectiveRefSchema,
    prompt: Text,
    accepted: z.array(ShortText).min(1),
    explanation: Text,
    hints: z.array(Text).min(1).max(4),
    illustration: IdSchema.optional(),
  }),
]);
export type FixedTask = z.infer<typeof FixedTaskSchema>;

export const ClueCheckSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("eq"), field: z.string(), value: z.union([z.string(), z.number(), z.boolean()]) }),
  z.object({ op: z.literal("includes"), field: z.string(), value: z.string() }),
  z.object({ op: z.literal("tag"), value: IdSchema }),
  z.object({ op: z.literal("kind"), value: IdSchema }),
]);
export type ClueCheck = z.infer<typeof ClueCheckSchema>;

export const RiddleSchema = z.object({
  id: IdSchema,
  objective: ObjectiveRefSchema,
  answer: IdSchema,
  pool: Pool,
  mode: z.enum(["choice", "map"]).default("choice"),
  mapId: IdSchema.optional(),
  /** Jeder Hinweis trägt eine maschinenprüfbare Bedingung, damit die Lösung nachweislich eindeutig ist. */
  clues: z.array(z.object({ text: Text, check: ClueCheckSchema })).min(1).max(5),
  explanation: Text,
});
export type Riddle = z.infer<typeof RiddleSchema>;

export const RewardItemSchema = z.object({ id: IdSchema, name: ShortText, illustration: IdSchema, description: Text });
export const BadgeSchema = z.object({ id: IdSchema, name: ShortText, illustration: IdSchema, description: Text });

export const ActivitySchema = z.object({
  id: IdSchema,
  title: ShortText,
  subtitle: ShortText.optional(),
  gameType: IdSchema,
  illustration: IdSchema.optional(),
  estimatedMinutes: z.number().int().min(1).max(60).default(5),
  /** Spielart-spezifische Einstellungen, geprüft vom Schema der Spielart */
  config: z.record(z.string(), z.unknown()),
  rewards: z.object({ items: z.array(IdSchema).default([]), badges: z.array(IdSchema).default([]), certificate: z.boolean().default(false) }).default({ items: [], badges: [], certificate: false }),
});
export type Activity = z.infer<typeof ActivitySchema>;

export const ChapterSchema = z.object({
  id: IdSchema,
  title: ShortText,
  description: Text,
  illustration: IdSchema.optional(),
  /** Pflichtkapitel zählen zum Abschluss der Lernwelt; freiwillige Kapitel sind Zusatzwissen. */
  required: z.boolean().default(true),
  unlockAfter: z.array(IdSchema).default([]),
  activities: z.array(ActivitySchema).min(1),
});
export type Chapter = z.infer<typeof ChapterSchema>;

export const MapRegionSchema = z.object({
  id: z.string().max(40),
  name: ShortText,
  d: SvgPath,
  labelPoint: z.tuple([z.number(), z.number()]).optional(),
  area: z.number().nonnegative().optional(),
});
export const MapAssetSchema = z.object({
  id: IdSchema,
  title: ShortText,
  viewBox: z.string().regex(/^-?\d+(\.\d+)? -?\d+(\.\d+)? \d+(\.\d+)? \d+(\.\d+)?$/),
  projection: z.object({ type: z.literal("equirectangular"), lon0: z.number(), lat0: z.number(), kx: z.number(), ky: z.number() }),
  regions: z.array(MapRegionSchema).min(1),
  background: z.array(z.object({ id: z.string().max(40), name: ShortText, d: SvgPath })).default([]),
  lines: z.array(z.object({ id: IdSchema, name: ShortText, kind: z.enum(["river"]), d: SvgPath })).default([]),
  areas: z.array(z.object({ id: IdSchema, name: ShortText, kind: z.enum(["mountains", "lake"]), d: SvgPath, labelPoint: z.tuple([z.number(), z.number()]).optional() })).default([]),
  seaLabels: z.array(z.object({ name: ShortText, lat: z.number(), lon: z.number() })).default([]),
});
export type MapAsset = z.infer<typeof MapAssetSchema>;

export const SourceSchema = z.object({
  id: IdSchema,
  title: ShortText,
  publisher: ShortText,
  url: z.string().url().max(400).optional(),
  license: ShortText.optional(),
  accessed: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export const LearningModuleSchema = z.object({
  format: z.literal("lerniversum-module"),
  schemaVersion: z.literal(MODULE_SCHEMA_VERSION),
  id: IdSchema,
  version: z.string().regex(/^\d+\.\d+\.\d+$/, "Version im Format 1.0.0"),
  title: ShortText,
  subtitle: ShortText.optional(),
  description: Text,
  subject: ShortText,
  language: z.literal("de"),
  audience: z.object({ ageMin: z.number().int().min(4).max(18), ageMax: z.number().int().min(4).max(18), grades: z.array(z.number().int().min(1).max(13)).min(1) }),
  estimatedMinutes: z.number().int().min(5).max(2000),
  theme: z.object({ color: Hex, illustration: IdSchema }),
  companionIntro: Text.optional(),
  difficultyLevels: z.array(z.enum(["anfaenger", "fortgeschritten", "experte"])).default(["anfaenger", "fortgeschritten", "experte"]),
  entities: z.array(EntitySchema).min(1),
  objectiveGroups: z.array(ObjectiveGroupSchema).min(1),
  objectiveTemplates: z.array(ObjectiveTemplateSchema).default([]),
  objectives: z.array(ObjectiveSchema).default([]),
  taskTemplates: z.array(TaskTemplateSchema).default([]),
  tasks: z.array(FixedTaskSchema).default([]),
  riddles: z.array(RiddleSchema).default([]),
  chapters: z.array(ChapterSchema).min(1),
  rewards: z.object({
    items: z.array(RewardItemSchema).default([]),
    badges: z.array(BadgeSchema).default([]),
    stampKinds: z.array(IdSchema).default([]),
    certificate: z.object({ title: ShortText, text: Text }).optional(),
  }),
  passport: z.object({ sections: z.array(z.object({ title: ShortText, kinds: z.array(IdSchema).min(1) })) }).optional(),
  maps: z.array(MapAssetSchema).default([]),
  sources: z.array(SourceSchema).min(1),
  license: z.object({ content: ShortText, maps: ShortText.optional(), author: ShortText }),
});
export type LearningModule = z.infer<typeof LearningModuleSchema>;
export type LearningModuleInput = z.input<typeof LearningModuleSchema>;
