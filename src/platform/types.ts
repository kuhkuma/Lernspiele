/** Datenmodell für Profile, Einstellungen und Spielstände (lokal gespeichert). */
import type { ObjectiveProgress } from "../engine/adaptive/mastery";
import type { LearningModule } from "../schemas/module";

export type Difficulty = "auto" | "anfaenger" | "fortgeschritten" | "experte";

export interface Settings {
  speech: boolean;
  speechRate: number;
  sfx: boolean;
  music: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  /** Barrierefreier Modus: Flaggenfarben mit Namen/Mustern, stärkere Kontraste auf Karten */
  accessibleColors: boolean;
  difficulty: Difficulty;
  showMapLabels: boolean;
  /** Empfohlene tägliche Lernzeit in Minuten (0 = keine) */
  dailyMinutes: number;
}

export const DEFAULT_SETTINGS: Settings = {
  speech: true,
  speechRate: 0.95,
  sfx: true,
  music: false,
  reducedMotion: false,
  largeText: false,
  accessibleColors: false,
  difficulty: "auto",
  showMapLabels: true,
  dailyMinutes: 20,
};

export interface ActivityProgress {
  completedAt?: number;
  plays: number;
  bestStars: number;
}

export interface JourneyState {
  index: number;
  visited: string[];
}

export interface ModuleProgress {
  objectives: Record<string, ObjectiveProgress>;
  activities: Record<string, ActivityProgress>;
  journeys: Record<string, JourneyState>;
  /** Zuletzt gespieltes Abenteuer, um es fortsetzen zu können */
  lastActivityId?: string;
}

export interface Rewards {
  /** "<modulId>/<objektId>" */
  stamps: string[];
  /** "<modulId>/<itemId>" */
  items: string[];
  badges: string[];
  certificates: { moduleId: string; at: number }[];
}

export interface DaySession {
  date: string;
  seconds: number;
  tasks: number;
  independent: number;
  missions: number;
}

export interface Confusion {
  moduleId: string;
  objectiveId: string;
  chosen: string;
  at: number;
}

export interface CustomMission {
  id: string;
  moduleId: string;
  title: string;
  objectiveIds: string[];
  minutes: number;
  createdAt: number;
}

export interface Profile {
  id: string;
  name: string;
  avatar: string;
  grade: number;
  ageGroup: string;
  createdAt: number;
  settings: Settings;
  progress: Record<string, ModuleProgress>;
  rewards: Rewards;
  /** Entdeckerhütte: Regalplätze mit Sammelstücken */
  hut: (string | null)[];
  sessions: DaySession[];
  confusions: Confusion[];
  customMissions: CustomMission[];
  /** Freigeschaltete Lernwelten (leer = alle freigegebenen) */
  unlockedModules: string[];
}

export type ModuleStatus = "valid" | "approved";

export interface ImportedModule {
  module: LearningModule;
  status: ModuleStatus;
  importedAt: number;
  approvedAt?: number;
}

export interface AppState {
  activeProfileId: string | null;
  profiles: Profile[];
  importedModules: ImportedModule[];
  parentPin: { salt: string; hash: string } | null;
}

export const HUT_SLOTS = 12;

export function emptyModuleProgress(): ModuleProgress {
  return { objectives: {}, activities: {}, journeys: {} };
}

export function emptyRewards(): Rewards {
  return { stamps: [], items: [], badges: [], certificates: [] };
}

export function todayKey(at: number): string {
  const d = new Date(at);
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}
