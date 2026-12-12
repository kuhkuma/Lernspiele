/**
 * Zentraler Anwendungszustand (Zustand). Alles wird lokal in IndexedDB gespeichert.
 * Lernlogik steckt in src/engine – der Store verbindet sie nur mit den Profildaten.
 */
import { create } from "zustand";
import type { Outcome } from "../engine/assessment/evaluate";
import { applyOutcome, markSeen } from "../engine/adaptive/mastery";
import { grantActivityRewards, grantStamp, noGain, type RewardGain } from "../engine/rewards/rewards";
import { createRuntime, type ModuleRuntime } from "../engine/runtime";
import { BUILTIN_IDS, BUILTIN_MODULES, SAMPLE_RAW } from "../modules/registry";
import { validateModule } from "../engine/validation";
import type { LearningModule } from "../schemas/module";
import { idbClear, idbGet, idbSet } from "../storage/idb";
import { exportFile, parseSave, serializeState } from "../storage/saveFormat";
import {
  DEFAULT_SETTINGS,
  emptyModuleProgress,
  emptyRewards,
  HUT_SLOTS,
  todayKey,
  type AppState,
  type CustomMission,
  type JourneyState,
  type ModuleProgress,
  type Profile,
  type Settings,
} from "./types";

const STORAGE_KEY = "app";

export interface Store extends AppState {
  loaded: boolean;
  init(): Promise<void>;
  // Profile
  createProfile(p: Pick<Profile, "name" | "avatar" | "grade" | "ageGroup">): string;
  updateProfile(id: string, patch: Partial<Pick<Profile, "name" | "avatar" | "grade" | "ageGroup">>): void;
  deleteProfile(id: string): void;
  setActiveProfile(id: string | null): void;
  updateSettings(patch: Partial<Settings>, profileId?: string): void;
  // Lernen
  recordOutcome(moduleId: string, o: Outcome): void;
  markSeen(moduleId: string, objectiveIds: string[]): void;
  completeActivity(moduleId: string, activityId: string, stars: number): RewardGain;
  grantStamp(moduleId: string, entityId: string): boolean;
  setJourney(moduleId: string, activityId: string, j: JourneyState): void;
  setLastActivity(moduleId: string, activityId: string): void;
  addTime(seconds: number): void;
  countMission(): void;
  placeInHut(slot: number, itemKey: string | null): void;
  addCustomMission(m: Omit<CustomMission, "id" | "createdAt">, profileId?: string): void;
  removeCustomMission(id: string, profileId?: string): void;
  // Module
  importModule(m: LearningModule): void;
  approveModule(id: string): void;
  removeModule(id: string): void;
  // Elternbereich
  setPin(pin: string | null): Promise<void>;
  checkPin(pin: string): Promise<boolean>;
  exportData(profileId?: string): string;
  importData(json: string): void;
  resetAll(): Promise<void>;
}

function uid(): string {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `p${Date.now()}${Math.random().toString(16).slice(2)}`;
}

async function sha256(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const buf = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function newProfile(p: Pick<Profile, "name" | "avatar" | "grade" | "ageGroup">, now = Date.now()): Profile {
  return {
    id: uid(),
    name: p.name.trim().slice(0, 24),
    avatar: p.avatar,
    grade: p.grade,
    ageGroup: p.ageGroup,
    createdAt: now,
    settings: { ...DEFAULT_SETTINGS },
    progress: {},
    rewards: emptyRewards(),
    hut: Array(HUT_SLOTS).fill(null),
    sessions: [],
    confusions: [],
    customMissions: [],
    unlockedModules: [],
  };
}

export const useStore = create<Store>((set, get) => {
  /** Ändert das aktive Profil unveränderlich. */
  const updateActive = (fn: (p: Profile) => Profile, profileId?: string) => {
    const { activeProfileId, profiles } = get();
    const id = profileId ?? activeProfileId;
    if (!id) return;
    set({ profiles: profiles.map((p) => (p.id === id ? fn(p) : p)) });
  };
  const withModule = (p: Profile, moduleId: string, fn: (mp: ModuleProgress) => ModuleProgress): Profile => ({
    ...p,
    progress: { ...p.progress, [moduleId]: fn(p.progress[moduleId] ?? emptyModuleProgress()) },
  });
  const today = (p: Profile, fn: (d: Profile["sessions"][number]) => Profile["sessions"][number]): Profile => {
    const key = todayKey(Date.now());
    const existing = p.sessions.find((s) => s.date === key) ?? { date: key, seconds: 0, tasks: 0, independent: 0, missions: 0 };
    const updated = fn(existing);
    return { ...p, sessions: [...p.sessions.filter((s) => s.date !== key), updated].slice(-90) };
  };

  return {
    activeProfileId: null,
    profiles: [],
    importedModules: [],
    parentPin: null,
    loaded: false,

    async init() {
      try {
        const raw = await idbGet<unknown>(STORAGE_KEY);
        if (raw) {
          const parsed = parseSave(raw);
          set({ ...parsed, loaded: true });
          return;
        }
      } catch (e) {
        console.warn("Spielstand konnte nicht geladen werden", e);
      }
      // Erster Start: Beispielmodule über die normale Import-Pipeline installieren und freigeben
      set({ importedModules: sampleModules(), loaded: true });
    },

    createProfile(p) {
      const profile = newProfile(p);
      set({ profiles: [...get().profiles, profile], activeProfileId: profile.id });
      return profile.id;
    },
    updateProfile(id, patch) {
      set({ profiles: get().profiles.map((p) => (p.id === id ? { ...p, ...patch, name: (patch.name ?? p.name).trim().slice(0, 24) || p.name } : p)) });
    },
    deleteProfile(id) {
      const profiles = get().profiles.filter((p) => p.id !== id);
      set({ profiles, activeProfileId: get().activeProfileId === id ? null : get().activeProfileId });
    },
    setActiveProfile(id) {
      set({ activeProfileId: id });
    },
    updateSettings(patch, profileId) {
      updateActive((p) => ({ ...p, settings: { ...p.settings, ...patch } }), profileId);
    },

    recordOutcome(moduleId, o) {
      updateActive((p) => {
        let next = withModule(p, moduleId, (mp) => ({ ...mp, objectives: { ...mp.objectives, [o.objectiveId]: applyOutcome(mp.objectives[o.objectiveId], o) } }));
        next = today(next, (d) => ({ ...d, tasks: d.tasks + 1, independent: d.independent + (o.correct && o.firstTry && o.hintsUsed === 0 ? 1 : 0) }));
        if (o.wrongChoices?.length) {
          const conf = o.wrongChoices.map((chosen) => ({ moduleId, objectiveId: o.objectiveId, chosen, at: o.at }));
          next = { ...next, confusions: [...next.confusions, ...conf].slice(-300) };
        }
        return next;
      });
    },
    markSeen(moduleId, ids) {
      const now = Date.now();
      updateActive((p) =>
        withModule(p, moduleId, (mp) => {
          const objectives = { ...mp.objectives };
          for (const id of ids) objectives[id] = markSeen(objectives[id], now);
          return { ...mp, objectives };
        }),
      );
    },
    completeActivity(moduleId, activityId, stars) {
      const module = getModule(moduleId);
      let gain = noGain();
      updateActive((p) => {
        const next = withModule(p, moduleId, (mp) => {
          const prev = mp.activities[activityId] ?? { plays: 0, bestStars: 0 };
          return {
            ...mp,
            activities: { ...mp.activities, [activityId]: { completedAt: prev.completedAt ?? Date.now(), plays: prev.plays + 1, bestStars: Math.max(prev.bestStars, stars) } },
          };
        });
        if (!module) return next;
        const res = grantActivityRewards(next.rewards, module, activityId, Date.now());
        gain = res.gain;
        // Neue Sammelstücke automatisch in freie Regalplätze der Entdeckerhütte stellen
        const hut = [...next.hut];
        for (const item of res.gain.items) {
          const free = hut.indexOf(null);
          if (free >= 0) hut[free] = item;
        }
        return { ...next, rewards: res.rewards, hut };
      });
      return gain;
    },
    grantStamp(moduleId, entityId) {
      let gained = false;
      updateActive((p) => {
        const r = grantStamp(p.rewards, moduleId, entityId);
        gained = r.gained;
        return { ...p, rewards: r.rewards };
      });
      return gained;
    },
    setJourney(moduleId, activityId, j) {
      updateActive((p) => withModule(p, moduleId, (mp) => ({ ...mp, journeys: { ...mp.journeys, [activityId]: j } })));
    },
    setLastActivity(moduleId, activityId) {
      updateActive((p) => withModule(p, moduleId, (mp) => ({ ...mp, lastActivityId: activityId })));
    },
    addTime(seconds) {
      updateActive((p) => today(p, (d) => ({ ...d, seconds: d.seconds + seconds })));
    },
    countMission() {
      updateActive((p) => today(p, (d) => ({ ...d, missions: d.missions + 1 })));
    },
    placeInHut(slot, itemKey) {
      updateActive((p) => {
        const hut = p.hut.map((x) => (itemKey && x === itemKey ? null : x));
        hut[slot] = itemKey;
        return { ...p, hut };
      });
    },
    addCustomMission(m, profileId) {
      updateActive((p) => ({ ...p, customMissions: [...p.customMissions, { ...m, id: uid(), createdAt: Date.now() }] }), profileId);
    },
    removeCustomMission(id, profileId) {
      updateActive((p) => ({ ...p, customMissions: p.customMissions.filter((m) => m.id !== id) }), profileId);
    },

    importModule(m) {
      if (BUILTIN_IDS.has(m.id)) throw new Error(`Die ID "${m.id}" gehört zu einem eingebauten Modul.`);
      const rest = get().importedModules.filter((x) => x.module.id !== m.id);
      set({ importedModules: [...rest, { module: m, status: "valid", importedAt: Date.now() }] });
    },
    approveModule(id) {
      set({ importedModules: get().importedModules.map((x) => (x.module.id === id ? { ...x, status: "approved", approvedAt: Date.now() } : x)) });
    },
    removeModule(id) {
      set({ importedModules: get().importedModules.filter((x) => x.module.id !== id) });
    },

    async setPin(pin) {
      if (!pin) {
        set({ parentPin: null });
        return;
      }
      const salt = uid();
      set({ parentPin: { salt, hash: await sha256(salt + pin) } });
    },
    async checkPin(pin) {
      const p = get().parentPin;
      if (!p) return true;
      return (await sha256(p.salt + pin)) === p.hash;
    },
    exportData(profileId) {
      return JSON.stringify(exportFile(get(), profileId), null, 1);
    },
    importData(json) {
      const parsed = parseSave(JSON.parse(json));
      // Bestehende Profile mit gleicher ID werden ersetzt, andere bleiben erhalten
      const ids = new Set(parsed.profiles.map((p) => p.id));
      const mods = new Map(get().importedModules.map((m) => [m.module.id, m]));
      for (const m of parsed.importedModules) if (!BUILTIN_IDS.has(m.module.id)) mods.set(m.module.id, m);
      set({ profiles: [...get().profiles.filter((p) => !ids.has(p.id)), ...parsed.profiles], importedModules: [...mods.values()] });
    },
    async resetAll() {
      await idbClear();
      set({ profiles: [], activeProfileId: null, importedModules: sampleModules(), parentPin: null });
    },
  };
});

/** Beispielmodule validieren und als "vom LERNIVERSUM-Team geprüft" freigeben. */
export function sampleModules(): AppState["importedModules"] {
  const now = Date.now();
  return SAMPLE_RAW.flatMap((raw) => {
    const res = validateModule(raw);
    return res.module ? [{ module: res.module, status: "approved" as const, importedAt: now, approvedAt: now }] : [];
  });
}

// ---------- Speichern (entprellt) ----------
let saveTimer: ReturnType<typeof setTimeout> | undefined;
export function flushSave(): Promise<void> {
  const s = useStore.getState();
  if (!s.loaded) return Promise.resolve();
  return idbSet(STORAGE_KEY, serializeState({ profiles: s.profiles, importedModules: s.importedModules, activeProfileId: s.activeProfileId, parentPin: s.parentPin }));
}
useStore.subscribe((s, prev) => {
  if (!s.loaded || (s.profiles === prev.profiles && s.importedModules === prev.importedModules && s.activeProfileId === prev.activeProfileId && s.parentPin === prev.parentPin)) return;
  clearTimeout(saveTimer);
  // Wichtige Änderungen (Profile anlegen/löschen, PIN, Module, Import) sofort sichern, Lernfortschritt kurz gebündelt
  const critical = s.profiles.length !== prev.profiles.length || s.parentPin !== prev.parentPin || s.importedModules !== prev.importedModules;
  saveTimer = setTimeout(() => void flushSave(), critical ? 0 : 120);
});
if (typeof window !== "undefined") {
  window.addEventListener("pagehide", () => void flushSave());
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") void flushSave();
  });
}

// ---------- Module & Laufzeit ----------
const runtimeCache = new Map<string, ModuleRuntime>();

export function availableModules(state: Pick<AppState, "importedModules"> = useStore.getState()): LearningModule[] {
  return [...BUILTIN_MODULES, ...state.importedModules.filter((m) => m.status === "approved").map((m) => m.module)];
}

export function getModule(id: string): LearningModule | undefined {
  return availableModules().find((m) => m.id === id) ?? useStore.getState().importedModules.find((m) => m.module.id === id)?.module;
}

export function getRuntime(m: LearningModule): ModuleRuntime {
  const key = `${m.id}@${m.version}`;
  let rt = runtimeCache.get(key);
  if (!rt) {
    rt = createRuntime(m);
    runtimeCache.set(key, rt);
  }
  return rt;
}

export function useActiveProfile(): Profile | undefined {
  return useStore((s) => s.profiles.find((p) => p.id === s.activeProfileId));
}
