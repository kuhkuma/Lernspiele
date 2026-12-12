/**
 * Adaptives Lernsystem: Lernstand pro Lernziel (Leitner-artige Boxen mit Wiederholungsintervallen).
 * Deterministisch, ohne KI. Siehe docs/LEARNING_DESIGN.md.
 */
import type { Outcome } from "../assessment/evaluate";

export const DAY = 24 * 60 * 60 * 1000;
/** Wiederholungsintervalle je Box in Tagen (Box 0 = sofort wieder üben). */
export const INTERVAL_DAYS = [0, 1, 3, 7, 14, 30] as const;
export const MAX_BOX = INTERVAL_DAYS.length - 1;

export interface ObjectiveProgress {
  seenAt?: number;
  attempts: number;
  /** Selbstständig gelöst: beim ersten Versuch ohne Hilfe */
  independent: number;
  /** Mit Hilfe oder im zweiten Versuch gelöst */
  assisted: number;
  wrong: number;
  box: number;
  due: number;
  lastAt?: number;
  /** Spielarten, mit denen das Lernziel selbstständig gelöst wurde */
  mechanics: string[];
  lastMechanic?: string;
  /** Kurzer Verlauf: 2 = selbstständig, 1 = mit Hilfe, 0 = noch nicht */
  history: number[];
}

export type MasteryStatus = "neu" | "kennengelernt" | "uebung" | "gut" | "sicher" | "wiederholen";

export const STATUS_LABEL: Record<MasteryStatus, string> = {
  neu: "Noch nicht entdeckt",
  kennengelernt: "Kennengelernt",
  uebung: "In Übung",
  gut: "Gut gelernt",
  sicher: "Sicher beherrscht",
  wiederholen: "Wiederholung empfohlen",
};

export function emptyProgress(): ObjectiveProgress {
  return { attempts: 0, independent: 0, assisted: 0, wrong: 0, box: 0, due: 0, mechanics: [], history: [] };
}

export function markSeen(p: ObjectiveProgress | undefined, at: number): ObjectiveProgress {
  const base = p ?? emptyProgress();
  return base.seenAt ? base : { ...base, seenAt: at };
}

/** Qualität einer Antwort: 2 = selbstständig, 1 = mit Hilfe/zweiter Versuch, 0 = nicht gelöst */
export function quality(o: Pick<Outcome, "correct" | "firstTry" | "hintsUsed">): 0 | 1 | 2 {
  if (!o.correct) return 0;
  return o.firstTry && o.hintsUsed === 0 ? 2 : 1;
}

export function applyOutcome(prev: ObjectiveProgress | undefined, o: Outcome): ObjectiveProgress {
  const p: ObjectiveProgress = { ...(prev ?? emptyProgress()) };
  p.seenAt = p.seenAt ?? o.at;
  p.attempts += 1;
  p.lastAt = o.at;
  p.lastMechanic = o.mechanic;
  const q = quality(o);
  p.history = [...p.history, q].slice(-12);
  if (q === 2) {
    p.independent += 1;
    if (!p.mechanics.includes(o.mechanic)) p.mechanics = [...p.mechanics, o.mechanic];
    const early = o.at < p.due;
    // Vor dem Fälligkeitstermin steigt das Lernziel höchstens bis Box 2:
    // Wiederholungen am selben Tag allein machen nichts "sicher".
    if (!early || p.box < 2) p.box = Math.min(MAX_BOX, p.box + 1);
    p.due = o.at + (INTERVAL_DAYS[p.box] ?? 1) * DAY;
  } else if (q === 1) {
    p.assisted += 1;
    p.box = Math.max(1, Math.min(p.box, 2));
    p.due = o.at + DAY;
  } else {
    p.wrong += 1;
    p.box = p.box >= 3 ? 2 : Math.max(0, p.box - 1);
    p.due = o.at + 10 * 60 * 1000;
  }
  return p;
}

export function statusOf(p: ObjectiveProgress | undefined, now: number): MasteryStatus {
  if (!p) return "neu";
  if (p.attempts === 0) return p.seenAt ? "kennengelernt" : "neu";
  const overdue = now > p.due;
  if (p.box >= 4 && p.independent >= 3 && p.mechanics.length >= 2) return overdue ? "wiederholen" : "sicher";
  if (p.box >= 2 && p.independent >= 2) return overdue ? "wiederholen" : "gut";
  return "uebung";
}

/** Gilt als "gelernt" für Fortschrittsanzeigen (gut, sicher oder nur fällig zur Wiederholung). */
export function isLearned(s: MasteryStatus): boolean {
  return s === "gut" || s === "sicher" || s === "wiederholen";
}

/** Schwierigkeitsgrad je Lernziel bei automatischer Anpassung. */
export function difficultyFor(p: ObjectiveProgress | undefined): "anfaenger" | "fortgeschritten" | "experte" {
  const box = p?.box ?? 0;
  if (box >= 4) return "experte";
  if (box >= 2) return "fortgeschritten";
  return "anfaenger";
}
