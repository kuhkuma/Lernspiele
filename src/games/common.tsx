/** Gemeinsame Bausteine für alle Spielarten. */
import { useMemo, useRef } from "react";
import type { Outcome } from "../engine/assessment/evaluate";
import { createRng, type Rng } from "../engine/random";
import type { ModuleRuntime } from "../engine/runtime";
import type { Activity, Chapter } from "../schemas/module";
import { useStore } from "../platform/store";
import type { Profile, Settings } from "../platform/types";

export interface GameResult {
  /** Anzahl bewerteter Aufgaben und davon selbstständig gelöst */
  total: number;
  independent: number;
  /** Explizite Sterne (sonst aus total/independent berechnet) */
  stars?: number;
}

export interface GameProps<C = Record<string, unknown>> {
  rt: ModuleRuntime;
  chapter: Chapter;
  activity: Activity;
  config: C;
  profile: Profile;
  settings: Settings;
  onFinish: (r: GameResult) => void;
}

/** Zählt Ergebnisse und schreibt sie in den Lernstand. */
export function useOutcomeRecorder(moduleId: string) {
  const record = useStore((s) => s.recordOutcome);
  const stats = useRef({ total: 0, independent: 0 });
  return {
    stats,
    record(o: Outcome) {
      record(moduleId, o);
      stats.current.total += 1;
      if (o.correct && o.firstTry && o.hintsUsed === 0) stats.current.independent += 1;
    },
    result(): GameResult {
      return { ...stats.current };
    },
  };
}

/** Ein Zufallsgenerator pro Spielrunde (stabil während der Runde). */
export function useRoundRng(key: string): Rng {
  return useMemo(() => createRng(Math.floor(Math.random() * 1e9) ^ key.length), [key]);
}

export function StepDots({ total, current }: { total: number; current: number }) {
  return (
    <div className="steps" aria-label={`Aufgabe ${Math.min(current + 1, total)} von ${total}`} role="img">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} className={i < current ? "done" : i === current ? "now" : ""} />
      ))}
    </div>
  );
}

export function difficultySetting(s: Settings): "auto" | "anfaenger" | "fortgeschritten" | "experte" {
  return s.difficulty;
}
