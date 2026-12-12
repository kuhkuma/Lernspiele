/** Kapitel-Fortschritt: freigeschaltete Kapitel, Abschluss, Empfehlung für die nächste Aktivität. */
import type { Activity, Chapter, LearningModule } from "../../schemas/module";
import type { ModuleProgress } from "../../platform/types";

export function isActivityDone(p: ModuleProgress | undefined, activityId: string): boolean {
  return Boolean(p?.activities[activityId]?.completedAt);
}

export function chapterDone(p: ModuleProgress | undefined, c: Chapter): boolean {
  return c.activities.every((a) => isActivityDone(p, a.id));
}

export function chapterUnlocked(m: LearningModule, p: ModuleProgress | undefined, c: Chapter): boolean {
  return c.unlockAfter.every((id) => {
    const prev = m.chapters.find((x) => x.id === id);
    // Ein Kapitel wird frei, sobald im vorigen Kapitel mindestens die Hälfte geschafft ist – so bleibt Abwechslung möglich.
    if (!prev) return true;
    const done = prev.activities.filter((a) => isActivityDone(p, a.id)).length;
    return done >= Math.ceil(prev.activities.length / 2);
  });
}

export function moduleCompletion(m: LearningModule, p: ModuleProgress | undefined): { done: number; total: number; requiredDone: boolean } {
  const required = m.chapters.filter((c) => c.required);
  const acts = required.flatMap((c) => c.activities);
  const done = acts.filter((a) => isActivityDone(p, a.id)).length;
  return { done, total: acts.length, requiredDone: done === acts.length };
}

/** Nächste sinnvolle Aktivität: begonnene fortsetzen, sonst erste offene im ersten freigeschalteten Pflichtkapitel. */
export function nextActivity(m: LearningModule, p: ModuleProgress | undefined): { chapter: Chapter; activity: Activity } | null {
  if (p?.lastActivityId && !isActivityDone(p, p.lastActivityId)) {
    for (const c of m.chapters) {
      const a = c.activities.find((x) => x.id === p.lastActivityId);
      if (a) return { chapter: c, activity: a };
    }
  }
  const ordered = [...m.chapters.filter((c) => c.required), ...m.chapters.filter((c) => !c.required)];
  for (const c of ordered) {
    if (!chapterUnlocked(m, p, c)) continue;
    const a = c.activities.find((x) => !isActivityDone(p, x.id));
    if (a) return { chapter: c, activity: a };
  }
  return null;
}
