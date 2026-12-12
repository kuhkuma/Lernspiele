/** Hilfsfunktionen für Startseite, Übungsmodus und Elternbereich. */
import { statusOf, type MasteryStatus } from "../../engine/adaptive/mastery";
import type { ModuleRuntime } from "../../engine/runtime";
import type { LearningModule } from "../../schemas/module";
import { todayKey, type Profile } from "../../platform/types";

/** Die Lernwelt, in der zuletzt gelernt wurde (sonst die erste). */
export function currentModuleId(profile: Profile, modules: LearningModule[]): string | undefined {
  let best: { id: string; at: number } | undefined;
  for (const m of modules) {
    const objs = profile.progress[m.id]?.objectives ?? {};
    for (const p of Object.values(objs)) {
      const at = p.lastAt ?? p.seenAt ?? 0;
      if (!best || at > best.at) best = { id: m.id, at };
    }
  }
  return best?.id ?? modules[0]?.id;
}

export function statusCounts(rt: ModuleRuntime, profile: Profile, now: number): Record<MasteryStatus, string[]> {
  const out: Record<MasteryStatus, string[]> = { neu: [], kennengelernt: [], uebung: [], gut: [], sicher: [], wiederholen: [] };
  const objs = profile.progress[rt.module.id]?.objectives ?? {};
  for (const o of rt.objectives.values()) out[statusOf(objs[o.id], now)].push(o.id);
  return out;
}

export function secondsToday(profile: Profile, now = Date.now()): number {
  return profile.sessions.find((s) => s.date === todayKey(now))?.seconds ?? 0;
}

/** Sanfter Pausenvorschlag, wenn die von Eltern eingestellte Lernzeit erreicht ist. */
export function shouldSuggestBreak(profile: Profile, now = Date.now()): boolean {
  const limit = profile.settings.dailyMinutes;
  return limit > 0 && secondsToday(profile, now) >= limit * 60;
}

export function formatMinutes(seconds: number): string {
  const m = Math.round(seconds / 60);
  return m < 1 ? "unter 1 Min." : `${m} Min.`;
}
