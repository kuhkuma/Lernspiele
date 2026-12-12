import type { ClueCheck, Entity, Riddle } from "../schemas/module";
import { attr } from "./runtime";

export function matchesCheck(e: Entity, c: ClueCheck): boolean {
  switch (c.op) {
    case "eq":
      return attr(e, c.field) === c.value;
    case "includes": {
      const v = attr(e, c.field);
      return Array.isArray(v) ? v.includes(c.value) : v === c.value;
    }
    case "tag":
      return e.tags.includes(c.value);
    case "kind":
      return e.kind === c.value;
  }
}

/** Alle Objekte des Pools, auf die sämtliche Hinweise zutreffen. Für ein gültiges Rätsel: genau die Lösung. */
export function riddleSolutions(riddle: Riddle, pool: Entity[]): Entity[] {
  return pool.filter((e) => riddle.clues.every((c) => matchesCheck(e, c.check)));
}
