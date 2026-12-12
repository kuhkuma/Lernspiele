import { describe, expect, it } from "vitest";
import { buildPrompt, EXAMPLE_MODULE } from "../features/studio/promptGenerator";
import { validateModule, validateModuleText } from "../engine/validation";
import { GAME_TYPES } from "../games/definitions";
import { recommendations, topConfusions } from "../features/parent/ParentArea";
import { createRuntime } from "../engine/runtime";
import { BUILTIN_MODULES } from "../modules/registry";
import { newProfile } from "../platform/store";

describe("Lernstudio", () => {
  it("das Beispielmodul im Prompt ist gültig", () => {
    const r = validateModule(JSON.parse(JSON.stringify(EXAMPLE_MODULE)));
    expect(r.errors).toEqual([]);
    expect(r.module?.id).toBe("tierkinder");
  });
  it("der Prompt enthält Thema, Regeln, Spielarten und Illustrationen", () => {
    const p = buildPrompt({ topic: "Planeten", subject: "Sachunterricht", ageMin: 8, ageMax: 10, grades: [3, 4], goals: "Reihenfolge der Planeten", scope: "klein", gameTypes: ["ordering"], notes: "" });
    expect(p).toContain("THEMA: Planeten");
    expect(p).toContain('"ordering"');
    expect(p).toContain('"multiple-choice"');
    expect(p).not.toContain('"journey"');
    expect(p).toContain("Antworte NUR mit dem JSON-Objekt");
    expect(p).toContain("calculator");
  });
  it("jede Spielart taucht bei Bedarf im Prompt auf", () => {
    const p = buildPrompt({ topic: "x", subject: "", ageMin: 6, ageMax: 8, grades: [1], goals: "", scope: "mittel", gameTypes: GAME_TYPES.map((g) => g.type), notes: "" });
    for (const g of GAME_TYPES) expect(p).toContain(`"${g.type}"`);
  });
  it("Import lehnt Skripte, HTML und fremde Formate ab", () => {
    const evil = JSON.parse(JSON.stringify(EXAMPLE_MODULE));
    evil.description = "Hallo <script>alert(1)</script>";
    expect(validateModule(evil).errors.length).toBeGreaterThan(0);
    const evil2 = JSON.parse(JSON.stringify(EXAMPLE_MODULE));
    evil2.entities[0].facts[0].text = "Klick hier: https://example.com";
    expect(validateModule(evil2).errors.length).toBeGreaterThan(0);
    expect(validateModuleText("kein json").errors.length).toBeGreaterThan(0);
    expect(validateModuleText(JSON.stringify({ format: "anderes" })).errors.length).toBeGreaterThan(0);
  });
  it("Import erkennt doppelte IDs und fehlende Verweise", () => {
    const m = JSON.parse(JSON.stringify(EXAMPLE_MODULE));
    m.entities.push({ ...m.entities[0] });
    m.chapters[0].activities[1].config.templates = ["gibt-es-nicht"];
    const msgs = validateModule(m).errors.map((e) => e.message).join("\n");
    expect(msgs).toMatch(/doppelt|mehrfach/i);
    expect(msgs).toMatch(/gibt-es-nicht/);
  });
});

describe("Elternbereich-Auswertung", () => {
  it("Empfehlungen und Verwechslungen", () => {
    const rt = createRuntime(BUILTIN_MODULES[0]!);
    const p = newProfile({ name: "Test", avatar: "fuchs", grade: 3, ageGroup: "8–9 Jahre" });
    p.confusions = [
      { moduleId: rt.module.id, objectiveId: "hauptstadt:DE-HE", chosen: "Frankfurt am Main", at: 1 },
      { moduleId: rt.module.id, objectiveId: "hauptstadt:DE-HE", chosen: "Frankfurt am Main", at: 2 },
    ];
    const c = topConfusions(p, rt.module.id, rt);
    expect(c[0]?.count).toBe(2);
    expect(c[0]?.chosen).toBe("Frankfurt am Main");
    const r = recommendations(p, rt, Date.now());
    expect(r.some((x) => x.text.includes("Frankfurt am Main"))).toBe(true);
  });
});
