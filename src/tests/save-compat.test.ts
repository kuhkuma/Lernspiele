/**
 * Abwärtskompatibilität der Spielstände (verbindlich, siehe AGENTS.md und docs/SAVE_FORMAT.md).
 * Für jede Spielstand-Version liegt eine eingefrorene Datei in fixtures/ – diese Dateien dürfen nie geändert werden.
 * Wird SAVE_VERSION erhöht, muss eine neue Datei save-v<neu>.json hinzukommen und eine Migration existieren.
 */
import { describe, expect, it } from "vitest";
import { parseSave, SAVE_VERSION, serializeState } from "../storage/saveFormat";

const FIXTURES = import.meta.glob<{ default: unknown }>("./fixtures/save-v*.json", { eager: true });
const hasFixture = (v: number) => `./fixtures/save-v${v}.json` in FIXTURES;
/** Liefert eine frische Kopie der eingefrorenen Datei (Tests dürfen sie nicht verändern). */
const load = (v: number): any => JSON.parse(JSON.stringify(FIXTURES[`./fixtures/save-v${v}.json`]?.default ?? null)); // any: Rohdaten aus der Datei, Prüfung übernimmt parseSave

describe("Spielstand-Kompatibilität", () => {
  it("für jede Version bis zur aktuellen gibt es eine eingefrorene Beispieldatei", () => {
    for (let v = 1; v <= SAVE_VERSION; v++) expect(hasFixture(v), `fixtures/save-v${v}.json fehlt`).toBe(true);
  });

  it("alle alten Spielstände lassen sich laden", () => {
    for (let v = 1; v <= SAVE_VERSION; v++) {
      const parsed = parseSave(load(v));
      expect(parsed.profiles.length).toBeGreaterThan(0);
    }
  });

  it("Version 1: Stempel und Lernstand bleiben nach der Migration erhalten", () => {
    const p = parseSave(load(1)).profiles[0]!;
    expect(p.rewards.stamps).toEqual(["deutschland/DE-HH", "deutschland/DE-BY"]);
    expect(p.progress["deutschland"]?.objectives["hauptstadt:DE-BY"]?.box).toBe(1);
    expect(p.progress["deutschland"]?.activities["start-wissen"]?.bestStars).toBe(2);
    expect(p.settings.dailyMinutes).toBeGreaterThan(0);
  });

  it("Version 2: alle Felder bleiben unverändert erhalten", () => {
    const raw = load(2);
    const parsed = parseSave(raw);
    const p = parsed.profiles[0]!;
    expect(parsed.activeProfileId).toBe("fixture-v2");
    expect(p.settings).toEqual(raw.profiles[0].settings);
    expect(p.progress).toEqual(raw.profiles[0].progress);
    expect(p.rewards).toEqual(raw.profiles[0].rewards);
    expect(p.hut).toEqual(raw.profiles[0].hut);
    expect(p.sessions).toEqual(raw.profiles[0].sessions);
    expect(p.confusions).toEqual(raw.profiles[0].confusions);
    expect(p.customMissions).toEqual(raw.profiles[0].customMissions);
  });

  it("Speichern und erneutes Laden verliert nichts (Rundlauf)", () => {
    const first = parseSave(load(SAVE_VERSION));
    const again = parseSave(JSON.parse(JSON.stringify(serializeState(first))));
    expect(again.profiles).toEqual(first.profiles);
  });
});
