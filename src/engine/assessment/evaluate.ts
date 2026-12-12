/** Antwortauswertung – unabhängig von der Darstellung. */
import type { ChoiceTask, MapTask, TextTask } from "../tasks";

/** Kleinschreibung, Umlaute vereinheitlichen, Satzzeichen und doppelte Leerzeichen entfernen. */
export function normalizeAnswer(s: string): string {
  return s
    .toLowerCase()
    .replace(/ä/g, "ae")
    .replace(/ö/g, "oe")
    .replace(/ü/g, "ue")
    .replace(/ß/g, "ss")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function levenshtein(a: string, b: string): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0] as number;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = dp[j] as number;
      dp[j] = Math.min((dp[j] as number) + 1, (dp[j - 1] as number) + 1, prev + (a[i - 1] === b[j - 1] ? 0 : 1));
      prev = tmp;
    }
  }
  return dp[b.length] as number;
}

export type TextVerdict = "correct" | "almost" | "wrong";

/**
 * Text wird großzügig bewertet: Groß-/Kleinschreibung und Umlaut-Schreibweise egal.
 * Ein einzelner Tippfehler bei längeren Wörtern gilt als "fast richtig" (zählt als richtig, mit Hinweis auf die Schreibweise).
 */
export function evaluateText(task: TextTask, input: string): TextVerdict {
  const given = normalizeAnswer(input);
  if (!given) return "wrong";
  for (const acc of task.accepted) {
    const want = normalizeAnswer(acc);
    if (given === want) return "correct";
    if (want.length >= 5 && levenshtein(given, want) <= 1) return "almost";
  }
  return "wrong";
}

export function evaluateChoice(task: ChoiceTask, optionId: string): boolean {
  return task.correct.includes(optionId);
}

export function evaluateMap(task: MapTask, regionId: string): boolean {
  return task.targets.includes(regionId);
}

/** Ergebnis einer Aufgabe, wie es das adaptive System verarbeitet. */
export interface Outcome {
  objectiveId: string;
  mechanic: string;
  correct: boolean;
  /** Beim ersten Versuch richtig? */
  firstTry: boolean;
  /** Anzahl genutzter Hilfen (Tipp-Text, Hervorhebung, …) */
  hintsUsed: number;
  at: number;
  /** Was wurde fälschlich gewählt? (für Verwechslungs-Statistik) */
  wrongChoices?: string[];
}
