import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { availableModules, flushSave, getRuntime, useStore } from "../platform/store";
import { BUILTIN_RAW, BUILTIN_MODULES, SAMPLE_RAW } from "../modules/registry";
import { validateModule } from "../engine/validation";
import { parseSave, migrate, SAVE_VERSION } from "../storage/saveFormat";
import { scheduleTasks } from "../engine/adaptive/scheduler";
import { createRng } from "../engine/random";
import { moduleCompletion } from "../engine/progression/progression";

const S = () => useStore.getState();

beforeEach(async () => {
  await S().resetAll();
  useStore.setState({ loaded: true });
});

function mathModule() {
  const m = JSON.parse(JSON.stringify(SAMPLE_RAW[0]));
  m.id = "einmaleins-kopie";
  m.title = "Importiertes Einmaleins";
  return m;
}

describe("Profile", () => {
  it("mehrere Profile speichern unabhängig voneinander", () => {
    const a = S().createProfile({ name: "Kind A", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().recordOutcome("deutschland", { objectiveId: "hauptstadt:DE-BY", mechanic: "choice", correct: true, firstTry: true, hintsUsed: 0, at: 1 });
    const b = S().createProfile({ name: "Kind B", avatar: "fuchs", grade: 2, ageGroup: "6-8" });
    expect(S().activeProfileId).toBe(b);
    const pa = S().profiles.find((p) => p.id === a)!;
    const pb = S().profiles.find((p) => p.id === b)!;
    expect(pa.progress["deutschland"]?.objectives["hauptstadt:DE-BY"]?.independent).toBe(1);
    expect(pb.progress["deutschland"]).toBeUndefined();
  });

  it("Einstellungen gelten pro Profil", () => {
    S().createProfile({ name: "A", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().updateSettings({ speechRate: 1.2, music: true });
    const id2 = S().createProfile({ name: "B", avatar: "igel", grade: 4, ageGroup: "8-10" });
    expect(S().profiles.find((p) => p.id === id2)!.settings.speechRate).toBe(0.95);
    expect(S().profiles[0]!.settings.music).toBe(true);
  });

  it("Profile lassen sich löschen", () => {
    const id = S().createProfile({ name: "Weg", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().deleteProfile(id);
    expect(S().profiles).toHaveLength(0);
    expect(S().activeProfileId).toBeNull();
  });
});

describe("Speicherung und Wiederaufnahme", () => {
  it("Fortschritt übersteht ein Neuladen", async () => {
    S().createProfile({ name: "Test", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().setJourney("deutschland", "zugreise", { index: 5, visited: ["DE-SH", "DE-HH"] });
    S().grantStamp("deutschland", "DE-SH");
    await flushSave();
    useStore.setState({ profiles: [], activeProfileId: null, loaded: false });
    await S().init();
    const p = S().profiles[0]!;
    expect(p.name).toBe("Test");
    expect(p.progress["deutschland"]?.journeys["zugreise"]?.index).toBe(5);
    expect(p.rewards.stamps).toEqual(["deutschland/DE-SH"]);
    expect(S().activeProfileId).toBe(p.id);
  });

  it("Kapitelabschluss vergibt Belohnungen nur einmal und stellt sie in die Hütte", () => {
    S().createProfile({ name: "Test", avatar: "igel", grade: 4, ageGroup: "8-10" });
    const g1 = S().completeActivity("deutschland", "postbote", 3);
    expect(g1.items.sort()).toEqual(["deutschland/brief", "deutschland/paket"]);
    const g2 = S().completeActivity("deutschland", "postbote", 2);
    expect(g2.items).toEqual([]);
    const p = S().profiles[0]!;
    expect(p.hut.filter(Boolean)).toHaveLength(2);
    expect(p.progress["deutschland"]?.activities["postbote"]?.bestStars).toBe(3);
    expect(moduleCompletion(BUILTIN_MODULES[0]!, p.progress["deutschland"]).done).toBe(1);
  });

  it("Export und Import eines Profils", () => {
    S().createProfile({ name: "Export", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().grantStamp("deutschland", "DE-BY");
    const json = S().exportData();
    expect(json).not.toContain("parentPin");
    useStore.setState({ profiles: [], activeProfileId: null });
    S().importData(json);
    expect(S().profiles[0]!.rewards.stamps).toContain("deutschland/DE-BY");
  });

  it("ältere Spielstände (Version 1) werden migriert", () => {
    const v1 = { format: "lerniversum-save", version: 1, profiles: [{ id: "x", name: "Alt", progress: {}, rewards: { stempel: ["deutschland/DE-HH"] } }] };
    expect(migrate(v1)["version"]).toBe(SAVE_VERSION);
    const parsed = parseSave(v1);
    expect(parsed.profiles[0]!.rewards.stamps).toEqual(["deutschland/DE-HH"]);
    expect(parsed.profiles[0]!.settings.music).toBe(false);
    expect(parsed.profiles[0]!.hut).toHaveLength(12);
  });

  it("fremde oder neuere Dateien werden abgelehnt", () => {
    expect(() => parseSave({ format: "anderes" })).toThrow(/keine LERNIVERSUM/);
    expect(() => parseSave({ format: "lerniversum-save", version: 99, profiles: [] })).toThrow(/neueren Version/);
  });
});

describe("Lernmodul-Import mit Elternfreigabe", () => {
  it("das Beispielmodul wird nach dem Zurücksetzen über die Import-Pipeline freigegeben installiert", () => {
    const sample = S().importedModules.find((m) => m.module.id === "einmaleins-schatz");
    expect(sample?.status).toBe("approved");
    expect(availableModules().map((m) => m.id)).toContain("einmaleins-schatz");
  });
  it("gültiges Modul wird erst nach Freigabe spielbar", () => {
    const res = validateModule(mathModule());
    expect(res.ok).toBe(true);
    S().importModule(res.module!);
    expect(S().importedModules.find((m) => m.module.id === "einmaleins-kopie")!.status).toBe("valid");
    expect(availableModules().some((m) => m.id === "einmaleins-kopie")).toBe(false);
    S().approveModule("einmaleins-kopie");
    expect(availableModules().some((m) => m.id === "einmaleins-kopie")).toBe(true);
  });

  it("ungültige Module werden nicht importiert", () => {
    const bad = mathModule();
    delete bad.chapters;
    const res = validateModule(bad);
    expect(res.ok).toBe(false);
    expect(res.module).toBeUndefined();
  });

  it("eingebaute Module können nicht überschrieben werden", () => {
    const res = validateModule(BUILTIN_RAW[0]);
    expect(() => S().importModule(res.module!)).toThrow(/eingebauten Modul/);
  });

  it("Wechsel zwischen Lernwelten: Fortschritt bleibt getrennt", () => {
    S().createProfile({ name: "Test", avatar: "igel", grade: 4, ageGroup: "8-10" });
    S().recordOutcome("einmaleins-schatz", { objectiveId: "ergebnis:m2x3", mechanic: "choice", correct: false, firstTry: false, hintsUsed: 0, at: 1, wrongChoices: ["8"] });
    const p = S().profiles[0]!;
    expect(Object.keys(p.progress)).toEqual(["einmaleins-schatz"]);
    expect(p.confusions[0]).toMatchObject({ objectiveId: "ergebnis:m2x3", chosen: "8" });
  });

  it("Aufgaben entstehen aus bekannten Lernzielen eines importierten Moduls", () => {
    const res = validateModule(mathModule());
    const rt = getRuntime(res.module!);
    const tasks = scheduleTasks(rt, {}, { count: 5, now: Date.now(), rng: createRng(1), includeNew: true });
    expect(tasks).toHaveLength(5);
  });
});
