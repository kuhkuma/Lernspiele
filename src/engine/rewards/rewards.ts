/**
 * Belohnungen entstehen nur aus Lernfortschritt und Entdeckungen.
 * Belohnungen werden nie wieder entzogen – auch nicht bei falschen Antworten.
 */
import type { LearningModule } from "../../schemas/module";
import type { ModuleRuntime } from "../runtime";
import type { Rewards } from "../../platform/types";
import { isLearned, statusOf, type ObjectiveProgress } from "../adaptive/mastery";

export interface RewardGain {
  stamps: string[];
  items: string[];
  badges: string[];
  certificate: boolean;
}

export const noGain = (): RewardGain => ({ stamps: [], items: [], badges: [], certificate: false });

export function grantStamp(r: Rewards, moduleId: string, entityId: string): { rewards: Rewards; gained: boolean } {
  const key = `${moduleId}/${entityId}`;
  if (r.stamps.includes(key)) return { rewards: r, gained: false };
  return { rewards: { ...r, stamps: [...r.stamps, key] }, gained: true };
}

/** Belohnungen für den Abschluss einer Aktivität (nur beim ersten Mal neu). */
export function grantActivityRewards(r: Rewards, module: LearningModule, activityId: string, at: number): { rewards: Rewards; gain: RewardGain } {
  const gain = noGain();
  const activity = module.chapters.flatMap((c) => c.activities).find((a) => a.id === activityId);
  if (!activity) return { rewards: r, gain };
  let next = r;
  for (const item of activity.rewards.items) {
    const key = `${module.id}/${item}`;
    if (!next.items.includes(key)) {
      next = { ...next, items: [...next.items, key] };
      gain.items.push(key);
    }
  }
  for (const badge of activity.rewards.badges) {
    const key = `${module.id}/${badge}`;
    if (!next.badges.includes(key)) {
      next = { ...next, badges: [...next.badges, key] };
      gain.badges.push(key);
    }
  }
  if (activity.rewards.certificate && !next.certificates.some((c) => c.moduleId === module.id)) {
    next = { ...next, certificates: [...next.certificates, { moduleId: module.id, at }] };
    gain.certificate = true;
  }
  return { rewards: next, gain };
}

/** Lernstand einer Lernziel-Gruppe, z. B. "Landeshauptstädte: 8 von 16 gut gelernt". */
export function groupSummary(rt: ModuleRuntime, progress: Record<string, ObjectiveProgress>, now: number) {
  return rt.module.objectiveGroups.map((g) => {
    const objs = [...rt.objectives.values()].filter((o) => o.group === g.id);
    const statuses = objs.map((o) => statusOf(progress[o.id], now));
    return {
      group: g,
      total: objs.length,
      learned: statuses.filter(isLearned).length,
      secure: statuses.filter((s) => s === "sicher").length,
      due: statuses.filter((s) => s === "wiederholen").length,
      practicing: statuses.filter((s) => s === "uebung").length,
    };
  });
}
