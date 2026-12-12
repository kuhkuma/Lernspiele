/**
 * Versioniertes Spielstandformat inkl. Migration älterer Stände.
 * Version 1: frühe Testversion (ohne Hütte, Sitzungen, Urkunden, Musik-Einstellung).
 * Version 2: aktuelles Format.
 */
import { z } from "zod";
import { DEFAULT_SETTINGS, HUT_SLOTS, type AppState, type Profile } from "../platform/types";
import { LearningModuleSchema } from "../schemas/module";

export const SAVE_FORMAT = "lerniversum-save";
export const SAVE_VERSION = 2;

const ProgressSchema = z.object({
  seenAt: z.number().optional(),
  attempts: z.number().default(0),
  independent: z.number().default(0),
  assisted: z.number().default(0),
  wrong: z.number().default(0),
  box: z.number().int().min(0).max(5).default(0),
  due: z.number().default(0),
  lastAt: z.number().optional(),
  mechanics: z.array(z.string()).default([]),
  lastMechanic: z.string().optional(),
  history: z.array(z.number()).default([]),
});

const SettingsSchema = z.object({
  speech: z.boolean().default(DEFAULT_SETTINGS.speech),
  speechRate: z.number().min(0.5).max(1.5).default(DEFAULT_SETTINGS.speechRate),
  sfx: z.boolean().default(DEFAULT_SETTINGS.sfx),
  music: z.boolean().default(DEFAULT_SETTINGS.music),
  reducedMotion: z.boolean().default(DEFAULT_SETTINGS.reducedMotion),
  largeText: z.boolean().default(DEFAULT_SETTINGS.largeText),
  accessibleColors: z.boolean().default(DEFAULT_SETTINGS.accessibleColors),
  difficulty: z.enum(["auto", "anfaenger", "fortgeschritten", "experte"]).default("auto"),
  showMapLabels: z.boolean().default(DEFAULT_SETTINGS.showMapLabels),
  dailyMinutes: z.number().int().min(0).max(180).default(DEFAULT_SETTINGS.dailyMinutes),
});

export const ProfileSchema = z.object({
  id: z.string().min(1).max(64),
  name: z.string().trim().min(1).max(24),
  avatar: z.string().max(32).default("igel"),
  grade: z.number().int().min(1).max(13).default(4),
  ageGroup: z.string().max(20).default("8-10"),
  createdAt: z.number().default(0),
  settings: SettingsSchema.default(SettingsSchema.parse({})),
  progress: z
    .record(
      z.string(),
      z.object({
        objectives: z.record(z.string(), ProgressSchema).default({}),
        activities: z.record(z.string(), z.object({ completedAt: z.number().optional(), plays: z.number().default(0), bestStars: z.number().default(0) })).default({}),
        journeys: z.record(z.string(), z.object({ index: z.number().int().min(0), visited: z.array(z.string()) })).default({}),
        lastActivityId: z.string().optional(),
      }),
    )
    .default({}),
  rewards: z
    .object({
      stamps: z.array(z.string()).default([]),
      items: z.array(z.string()).default([]),
      badges: z.array(z.string()).default([]),
      certificates: z.array(z.object({ moduleId: z.string(), at: z.number() })).default([]),
    })
    .default({ stamps: [], items: [], badges: [], certificates: [] }),
  hut: z.array(z.string().nullable()).default(Array(HUT_SLOTS).fill(null)),
  sessions: z.array(z.object({ date: z.string(), seconds: z.number(), tasks: z.number(), independent: z.number(), missions: z.number().default(0) })).default([]),
  confusions: z.array(z.object({ moduleId: z.string(), objectiveId: z.string(), chosen: z.string(), at: z.number() })).default([]),
  customMissions: z
    .array(z.object({ id: z.string(), moduleId: z.string(), title: z.string(), objectiveIds: z.array(z.string()), minutes: z.number(), createdAt: z.number() }))
    .default([]),
  unlockedModules: z.array(z.string()).default([]),
});

const ImportedModuleSchema = z.object({
  module: LearningModuleSchema,
  status: z.enum(["valid", "approved"]),
  importedAt: z.number(),
  approvedAt: z.number().optional(),
});

/** Migration: altes Format → aktuelles Format. Jede Stufe ist eine reine Funktion. */
const MIGRATIONS: Record<number, (d: Record<string, unknown>) => Record<string, unknown>> = {
  1: (d) => {
    const profiles = (d["profiles"] as Record<string, unknown>[] | undefined) ?? [];
    return {
      ...d,
      version: 2,
      profiles: profiles.map((p) => {
        const r = (p["rewards"] as Record<string, unknown> | undefined) ?? {};
        // v1 speicherte Stempel als "stempel", Musik gab es noch nicht
        return { ...p, rewards: { stamps: r["stempel"] ?? r["stamps"] ?? [], items: r["items"] ?? [], badges: r["badges"] ?? [], certificates: [] } };
      }),
    };
  },
};

export function migrate(data: Record<string, unknown>): Record<string, unknown> {
  let d = data;
  let v = typeof d["version"] === "number" ? (d["version"] as number) : 1;
  while (v < SAVE_VERSION) {
    const step = MIGRATIONS[v];
    if (!step) throw new Error(`Keine Migration von Version ${v}`);
    d = step(d);
    v = d["version"] as number;
  }
  return d;
}

export interface ParsedSave {
  profiles: Profile[];
  importedModules: AppState["importedModules"];
  activeProfileId: string | null;
  parentPin: AppState["parentPin"];
}

/** Liest einen gespeicherten oder exportierten Spielstand. Wirft verständliche Fehler. */
export function parseSave(raw: unknown): ParsedSave {
  if (!raw || typeof raw !== "object") throw new Error("Die Datei enthält keinen Spielstand.");
  const obj = raw as Record<string, unknown>;
  if (obj["format"] !== SAVE_FORMAT) throw new Error("Das ist keine LERNIVERSUM-Spielstanddatei.");
  if (typeof obj["version"] === "number" && obj["version"] > SAVE_VERSION) throw new Error("Der Spielstand stammt aus einer neueren Version. Bitte die App aktualisieren.");
  const d = migrate(obj);
  const profiles = z.array(ProfileSchema).parse(d["profiles"] ?? []) as Profile[];
  const mods = z.array(ImportedModuleSchema).safeParse(d["importedModules"] ?? []);
  const pin = z.object({ salt: z.string(), hash: z.string() }).nullable().safeParse(d["parentPin"] ?? null);
  return {
    profiles,
    importedModules: mods.success ? (mods.data as AppState["importedModules"]) : [],
    activeProfileId: typeof d["activeProfileId"] === "string" ? (d["activeProfileId"] as string) : null,
    parentPin: pin.success ? pin.data : null,
  };
}

export function serializeState(s: Pick<AppState, "profiles" | "importedModules" | "activeProfileId" | "parentPin">) {
  return { format: SAVE_FORMAT, version: SAVE_VERSION, savedAt: Date.now(), ...s };
}

/** Export für Eltern: ohne PIN. Optional nur ein Profil. */
export function exportFile(s: Pick<AppState, "profiles" | "importedModules">, profileId?: string) {
  return {
    format: SAVE_FORMAT,
    version: SAVE_VERSION,
    exportedAt: new Date().toISOString(),
    profiles: profileId ? s.profiles.filter((p) => p.id === profileId) : s.profiles,
    importedModules: s.importedModules,
  };
}
