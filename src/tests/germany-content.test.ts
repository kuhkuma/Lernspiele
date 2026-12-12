import { describe, expect, it } from "vitest";
import { BUILTIN_MODULES, BUILTIN_RAW } from "../modules/registry";
import { validateModule } from "../engine/validation";
import { createRuntime } from "../engine/runtime";

const germany = BUILTIN_MODULES.find((m) => m.id === "deutschland")!;
const rt = createRuntime(germany);

const STATES: [string, string][] = [
  ["Baden-Württemberg", "Stuttgart"], ["Bayern", "München"], ["Berlin", "Berlin"], ["Brandenburg", "Potsdam"],
  ["Bremen", "Bremen"], ["Hamburg", "Hamburg"], ["Hessen", "Wiesbaden"], ["Mecklenburg-Vorpommern", "Schwerin"],
  ["Niedersachsen", "Hannover"], ["Nordrhein-Westfalen", "Düsseldorf"], ["Rheinland-Pfalz", "Mainz"], ["Saarland", "Saarbrücken"],
  ["Sachsen", "Dresden"], ["Sachsen-Anhalt", "Magdeburg"], ["Schleswig-Holstein", "Kiel"], ["Thüringen", "Erfurt"],
];
const NEIGHBORS: [string, string, string][] = [
  ["Dänemark", "Kopenhagen", "Norden"], ["Polen", "Warschau", "Osten"], ["Tschechien", "Prag", "Osten"], ["Österreich", "Wien", "Süden"],
  ["Schweiz", "Bern", "Süden"], ["Frankreich", "Paris", "Westen"], ["Luxemburg", "Luxemburg", "Westen"], ["Belgien", "Brüssel", "Westen"],
  ["Niederlande", "Amsterdam", "Westen"],
];

describe("Deutschland-Modul: Pflichtinhalte", () => {
  it("ist ein gültiges Lernmodul ohne Fehler", () => {
    const res = validateModule(BUILTIN_RAW[0]);
    expect(res.errors).toEqual([]);
    expect(res.ok).toBe(true);
  });

  it("enthält genau die 16 Bundesländer mit korrekter Landeshauptstadt", () => {
    const states = germany.entities.filter((e) => e.kind === "bundesland");
    expect(states).toHaveLength(16);
    for (const [name, capital] of STATES) {
      const e = states.find((s) => s.name === name);
      expect(e, name).toBeDefined();
      expect(e!.attributes["capital"], name).toBe(capital);
      expect(e!.marker?.label).toBe(capital);
    }
  });

  it("enthält genau die 9 Nachbarländer mit Hauptstadt und Himmelsrichtung", () => {
    const n = germany.entities.filter((e) => e.kind === "nachbarland");
    expect(n).toHaveLength(9);
    for (const [name, capital, dir] of NEIGHBORS) {
      const e = n.find((s) => s.name === name)!;
      expect(e.attributes["capital"]).toBe(capital);
      expect(e.attributes["direction"]).toBe(dir);
      expect(e.attributes["bordersGermany"]).toBe(true);
      expect(e.flag, `${name} braucht eine Flagge`).toBeDefined();
    }
  });

  it("Nicht-Nachbarn grenzen nicht an Deutschland", () => {
    for (const e of germany.entities.filter((x) => x.kind === "land")) expect(e.attributes["bordersGermany"]).toBe(false);
  });

  it("verknüpft jedes Land mit einem existierenden Kartengebiet", () => {
    for (const e of germany.entities.filter((x) => x.kind === "bundesland" || x.kind === "nachbarland")) {
      const map = rt.maps.get(e.map!.mapId)!;
      expect(map.regions.some((r) => r.id === e.map!.regionId), e.name).toBe(true);
    }
  });

  it("Hauptstadt-Markierungen liegen innerhalb des Kartenausschnitts", () => {
    for (const e of germany.entities.filter((x) => x.kind === "bundesland" || x.kind === "nachbarland")) {
      const map = rt.maps.get(e.map!.mapId)!;
      const [, , w, h] = map.viewBox.split(" ").map(Number);
      const x = (e.marker!.lon - map.projection.lon0) * map.projection.kx;
      const y = (map.projection.lat0 - e.marker!.lat) * map.projection.ky;
      expect(x).toBeGreaterThan(0);
      expect(x).toBeLessThan(w!);
      expect(y).toBeGreaterThan(0);
      expect(y).toBeLessThan(h!);
    }
  });

  it("Nachbarschaften der Bundesländer sind symmetrisch", () => {
    const states = germany.entities.filter((e) => e.kind === "bundesland");
    for (const s of states) {
      for (const n of s.attributes["neighbors"] as string[]) {
        const other = states.find((x) => x.id === n)!;
        expect(other.attributes["neighbors"], `${s.name} ↔ ${other.name}`).toContain(s.id);
      }
    }
  });

  it("Stadtstaaten sind genau Berlin, Hamburg und Bremen", () => {
    const city = germany.entities.filter((e) => e.tags.includes("stadtstaat")).map((e) => e.name).sort();
    expect(city).toEqual(["Berlin", "Bremen", "Hamburg"]);
  });

  it("häufige Verwechslungen sind als Ablenker hinterlegt (Frankfurt, Köln)", () => {
    expect(germany.entities.find((e) => e.id === "DE-HE")!.confusions["capital"]).toContain("Frankfurt am Main");
    expect(germany.entities.find((e) => e.id === "DE-NW")!.confusions["capital"]).toContain("Köln");
  });

  it("Pflichtlernstoff und Zusatzwissen sind getrennt", () => {
    expect(germany.chapters.filter((c) => !c.required).map((c) => c.id)).toEqual(["k10"]);
    const optionalGroups = germany.objectiveGroups.filter((g) => !g.core).map((g) => g.id);
    expect(optionalGroups).toEqual(["physisch", "zusatz"]);
  });
});

describe("Mathematik-Referenzmodul", () => {
  const math = BUILTIN_MODULES.find((m) => m.id === "einmaleins-schatz")!;
  it("ist gültig", () => {
    const res = validateModule(BUILTIN_RAW[1]);
    expect(res.errors).toEqual([]);
  });
  it("hat mindestens zwei Kapitel und drei verschiedene Spielarten", () => {
    expect(math.chapters.length).toBeGreaterThanOrEqual(2);
    const types = new Set(math.chapters.flatMap((c) => c.activities.map((a) => a.gameType)));
    expect(types.size).toBeGreaterThanOrEqual(3);
  });
  it("alle Ergebnisse stimmen", () => {
    for (const e of math.entities.filter((x) => x.kind !== "trick")) {
      const [a, b] = e.name.split(" · ").map(Number);
      expect(Number(e.attributes["ergebnis"])).toBe(a! * b!);
    }
  });
});
