/**
 * Zuordnung Spielart → React-Komponente. Die Konfiguration wird vor dem Start mit dem Schema
 * der Spielart geprüft (src/games/definitions.ts). Neue Spielart: Definition + Komponente + Eintrag hier.
 */
import type { ComponentType } from "react";
import { GAME_TYPE_MAP } from "./definitions";
import type { GameProps } from "./common";
import { QuizGame } from "./QuizGame";
import { ExploreGame, KnowledgeCardsGame } from "./ExploreGames";
import { MatchingGame, MemoryGame } from "./PairGames";
import { CategorizeGame, OrderingGame } from "./SortGames";
import { FlagBuilderGame } from "./FlagBuilderGame";
import { PuzzleGame } from "./PuzzleGame";
import { JourneyGame } from "./JourneyGame";
import { MissionGame } from "./MissionGame";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const GAME_COMPONENTS: Record<string, ComponentType<GameProps<any>>> = {
  explore: ExploreGame,
  "knowledge-cards": KnowledgeCardsGame,
  "multiple-choice": QuizGame,
  "map-find": QuizGame,
  "text-input": QuizGame,
  riddle: QuizGame,
  "map-puzzle": PuzzleGame,
  matching: MatchingGame,
  memory: MemoryGame,
  ordering: OrderingGame,
  categorize: CategorizeGame,
  mission: MissionGame,
  journey: JourneyGame,
  "flag-builder": FlagBuilderGame,
};

export function parseConfig(gameType: string, config: unknown): { ok: true; config: unknown } | { ok: false; error: string } {
  const def = GAME_TYPE_MAP.get(gameType);
  if (!def) return { ok: false, error: `Unbekannte Spielart "${gameType}"` };
  const r = def.configSchema.safeParse(config);
  return r.success ? { ok: true, config: r.data } : { ok: false, error: r.error.issues.map((i) => i.message).join("; ") };
}
