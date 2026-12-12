import { describe, expect, it } from "vitest";
import { BUILTIN_MODULES, BUILTIN_RAW } from "../modules/registry";
import { createRuntime, fill } from "../engine/runtime";
import { createRng } from "../engine/random";
import { taskFromTemplate, taskFromRiddle, type ChoiceTask, type MapTask } from "../engine/tasks";
import { evaluateChoice, evaluateMap, evaluateText, normalizeAnswer, type Outcome } from "../engine/assessment/evaluate";
import { applyOutcome, difficultyFor, statusOf, DAY, INTERVAL_DAYS, type ObjectiveProgress } from "../engine/adaptive/mastery";
import { scheduleTasks } from "../engine/adaptive/scheduler";
import { riddleSolutions } from "../engine/riddles";
import { grantActivityRewards, grantStamp, groupSummary } from "../engine/rewards/rewards";
import { emptyRewards, emptyModuleProgress } from "../platform/types";
import { chapterUnlocked, nextActivity, moduleCompletion } from "../engine/progression/progression";
import { validateModule, validateModuleText } from "../engine/validation";

const germany = BUILTIN_MODULES[0]!;
const rt = createRuntime(germany);
const T0 = new Date("2026-03-02T09:00:00").getTime();
const out = (o: Partial<Outcome> & { objectiveId: string }): Outcome => ({ mechanic: "choice", correct: true, firstTry: true, hintsUsed: 0, at: T0, ...o });

describe("Laufzeit und Aufgaben", () => {
  it("expandiert Lernziel-Vorlagen je Objekt", () => {
    expect(rt.objectives.get("hauptstadt:DE-BY")?.label).toBe("Landeshauptstadt von Bayern kennen");
    expect(rt.objectives.get("flagge:CH")?.label).toBe("Flagge der Schweiz erkennen");
    expect([...rt.objectives.values()].filter((o) => o.group === "laender-karte" && o.entityId)).toHaveLength(16);
  });

  it("füllt Platzhalter grammatikalisch passend", () => {
    const sl = rt.entities.get("DE-SL")!;
    expect(fill("Wie heißt die Landeshauptstadt {attr.von}?", sl)).toBe("Wie heißt die Landeshauptstadt vom Saarland?");
    expect(fill("Finde {nameWithArticle}.", rt.entities.get("NL")!)).toBe("Finde die Niederlande.");
  });

  it("Hauptstadt-Aufgabe enthält die richtige Antwort genau einmal", () => {
    const tpl = rt.templates.get("hauptstadt-auswahl")!;
    for (const e of rt.entitiesOfPool(tpl.pool)) {
      for (const d of ["anfaenger", "fortgeschritten", "experte"] as const) {
        const t = taskFromTemplate(rt, tpl, e, d, createRng(7)) as ChoiceTask;
        expect(t.options.filter((o) => o.label === e.attributes["capital"])).toHaveLength(1);
        expect(new Set(t.options.map((o) => o.label)).size).toBe(t.options.length);
        expect(t.options.length).toBe(d === "anfaenger" ? 3 : 4);
      }
    }
  });

  it("Fortgeschrittene bekommen plausible Verwechslungen (Frankfurt bei Hessen)", () => {
    const tpl = rt.templates.get("hauptstadt-auswahl")!;
    const t = taskFromTemplate(rt, tpl, rt.entities.get("DE-HE")!, "experte", createRng(1)) as ChoiceTask;
    const labels = t.options.map((o) => o.label);
    expect(labels).toContain("Wiesbaden");
    expect(labels.some((l) => l === "Frankfurt am Main" || l === "Kassel")).toBe(true);
  });

  it("Anfänger bekommen keine fiesen Verwechslungen, solange genug andere Antworten da sind", () => {
    const tpl = rt.templates.get("hauptstadt-auswahl")!;
    const t = taskFromTemplate(rt, tpl, rt.entities.get("DE-HE")!, "anfaenger", createRng(3)) as ChoiceTask;
    expect(t.options.map((o) => o.label)).not.toContain("Frankfurt am Main");
  });

  it("Kartenaufgabe 'Land im Westen' akzeptiert alle westlichen Nachbarn", () => {
    const t = taskFromTemplate(rt, rt.templates.get("richtung-karte")!, rt.entities.get("FR")!, "anfaenger", createRng(1)) as MapTask;
    expect(t.targets.sort()).toEqual(["BE", "FR", "LU", "NL"]);
    expect(evaluateMap(t, "NL")).toBe(true);
    expect(evaluateMap(t, "PL")).toBe(false);
  });

  it("Rätsel haben genau eine Lösung", () => {
    for (const r of germany.riddles) {
      const sol = riddleSolutions(r, rt.entitiesOfPool(r.pool));
      expect(sol.map((e) => e.id), r.id).toEqual([r.answer]);
      const task = taskFromRiddle(rt, r, "fortgeschritten", createRng(2));
      if (task.kind === "choice") expect(evaluateChoice(task, r.answer)).toBe(true);
    }
  });
});

describe("Antwortauswertung", () => {
  const task = { id: "t", objectiveId: "o", mechanic: "text", prompt: "", explanation: "", hints: [], kind: "text" as const, accepted: ["Düsseldorf"], answerDisplay: "Düsseldorf" };
  it("Groß-/Kleinschreibung und Umlaute sind egal", () => {
    expect(evaluateText(task, "duesseldorf")).toBe("correct");
    expect(evaluateText(task, " DÜSSELDORF ")).toBe("correct");
    expect(normalizeAnswer("Saarbrücken")).toBe("saarbruecken");
  });
  it("ein Tippfehler zählt als 'fast richtig'", () => {
    expect(evaluateText(task, "Düseldorf")).toBe("almost");
  });
  it("falsche Antworten werden erkannt", () => {
    expect(evaluateText(task, "Köln")).toBe("wrong");
    expect(evaluateText(task, "")).toBe("wrong");
  });
});

describe("Lernstatus und Wiederholungsintervalle", () => {
  const id = "hauptstadt:DE-BY";
  it("eine richtige Auswahlantwort reicht nicht für 'sicher beherrscht'", () => {
    const p = applyOutcome(undefined, out({ objectiveId: id }));
    expect(statusOf(p, T0)).toBe("uebung");
  });

  it("Antworten mit Hilfe zählen weniger als selbstständige", () => {
    let p: ObjectiveProgress | undefined;
    for (let i = 0; i < 3; i++) p = applyOutcome(p, out({ objectiveId: id, hintsUsed: 1, at: T0 + i * DAY * 2 }));
    expect(p!.independent).toBe(0);
    expect(p!.assisted).toBe(3);
    expect(statusOf(p, T0 + 6 * DAY)).toBe("uebung");
  });

  it("am selben Tag steigt ein Lernziel höchstens bis 'gut gelernt'", () => {
    let p: ObjectiveProgress | undefined;
    for (let i = 0; i < 6; i++) p = applyOutcome(p, out({ objectiveId: id, mechanic: i % 2 ? "map" : "choice", at: T0 + i * 60_000 }));
    expect(p!.box).toBe(2);
    expect(statusOf(p, T0 + 10 * 60_000)).toBe("gut");
  });

  it("Intervalle 1, 3, 7, 14 Tage führen zu 'sicher beherrscht' (mit zwei Spielarten)", () => {
    let p: ObjectiveProgress | undefined;
    let t = T0;
    const mech = ["choice", "map", "text", "choice", "map"];
    for (let i = 0; i < 5; i++) {
      p = applyOutcome(p, out({ objectiveId: id, mechanic: mech[i]!, at: t }));
      expect(p.due - t).toBe((INTERVAL_DAYS[p.box] ?? 0) * DAY);
      t = p.due + 1000;
    }
    expect(p!.box).toBe(5);
    expect(statusOf(p, p!.due - 1000)).toBe("sicher");
    expect(statusOf(p, p!.due + DAY)).toBe("wiederholen");
  });

  it("mit nur einer Spielart wird nichts 'sicher'", () => {
    let p: ObjectiveProgress | undefined;
    let t = T0;
    for (let i = 0; i < 6; i++) {
      p = applyOutcome(p, out({ objectiveId: id, at: t }));
      t = p.due + 1000;
    }
    expect(statusOf(p, p!.due - 1)).toBe("gut");
  });

  it("Fehler senken die Stufe, aber nie unter null", () => {
    let p = applyOutcome(undefined, out({ objectiveId: id, correct: false, firstTry: false }));
    expect(p.box).toBe(0);
    expect(p.wrong).toBe(1);
    p = { ...p, box: 4 };
    p = applyOutcome(p, out({ objectiveId: id, correct: false, firstTry: false }));
    expect(p.box).toBe(2);
  });

  it("Schwierigkeit passt sich dem Lernstand an", () => {
    expect(difficultyFor(undefined)).toBe("anfaenger");
    expect(difficultyFor({ ...applyOutcome(undefined, out({ objectiveId: id })), box: 2 })).toBe("fortgeschritten");
    expect(difficultyFor({ ...applyOutcome(undefined, out({ objectiveId: id })), box: 4 })).toBe("experte");
  });
});

describe("Dynamische Aufgabenverteilung", () => {
  it("bevorzugt unsichere Lernziele und wiederholt nie direkt dasselbe", () => {
    const progress: Record<string, ObjectiveProgress> = {};
    // Hessen wurde verwechselt, Bayern ist gut gelernt
    progress["hauptstadt:DE-HE"] = applyOutcome(undefined, out({ objectiveId: "hauptstadt:DE-HE", correct: false, firstTry: false }));
    let by: ObjectiveProgress | undefined;
    for (let i = 0; i < 3; i++) by = applyOutcome(by, out({ objectiveId: "hauptstadt:DE-BY", at: T0 - 20 * DAY + i * 60_000 }));
    progress["hauptstadt:DE-BY"] = { ...by!, due: T0 + 5 * DAY };
    for (const st of ["DE-SH", "DE-HH", "DE-NI"]) progress[`lage-land:${st}`] = { ...applyOutcome(undefined, out({ objectiveId: `lage-land:${st}` })), due: T0 + DAY };
    const tasks = scheduleTasks(rt, progress, { count: 6, now: T0, rng: createRng(4) });
    expect(tasks.length).toBe(6);
    expect(tasks[0]!.objectiveId).toBe("hauptstadt:DE-HE");
    for (let i = 1; i < tasks.length; i++) expect(tasks[i]!.objectiveId).not.toBe(tasks[i - 1]!.objectiveId);
  });

  it("wechselt die Spielart gegenüber dem letzten Versuch", () => {
    const p = applyOutcome(undefined, out({ objectiveId: "hauptstadt:DE-HE", correct: false, firstTry: false, mechanic: "choice" }));
    const tasks = scheduleTasks(rt, { "hauptstadt:DE-HE": p }, { count: 1, now: T0, rng: createRng(9) });
    expect(tasks[0]!.objectiveId).toBe("hauptstadt:DE-HE");
    expect(tasks[0]!.mechanic).not.toBe("choice");
  });

  it("Elternauswahl beschränkt die Lernziele", () => {
    const ids = ["hauptstadt:DE-HE", "land-zur-hauptstadt:DE-HE"];
    const tasks = scheduleTasks(rt, {}, { count: 5, now: T0, rng: createRng(5), objectiveIds: ids });
    expect(tasks.length).toBe(5);
    for (const t of tasks) expect(ids).toContain(t.objectiveId);
  });
});

describe("Belohnungen und Fortschritt", () => {
  it("Stempel werden nur einmal vergeben", () => {
    let r = emptyRewards();
    let res = grantStamp(r, "deutschland", "DE-BY");
    expect(res.gained).toBe(true);
    r = res.rewards;
    res = grantStamp(r, "deutschland", "DE-BY");
    expect(res.gained).toBe(false);
    expect(res.rewards.stamps).toEqual(["deutschland/DE-BY"]);
  });

  it("Aktivitäten vergeben Sammelstücke und die Urkunde", () => {
    const { rewards, gain } = grantActivityRewards(emptyRewards(), germany, "abschlussreise", T0);
    expect(gain.certificate).toBe(true);
    expect(rewards.items).toContain("deutschland/stern");
    const again = grantActivityRewards(rewards, germany, "abschlussreise", T0 + 1);
    expect(again.gain.items).toEqual([]);
    expect(again.rewards.certificates).toHaveLength(1);
  });

  it("Gruppenübersicht zählt gelernte Lernziele", () => {
    const progress: Record<string, ObjectiveProgress> = {};
    let p: ObjectiveProgress | undefined;
    for (let i = 0; i < 2; i++) p = applyOutcome(p, out({ objectiveId: "hauptstadt:DE-BY", at: T0 + i }));
    progress["hauptstadt:DE-BY"] = p!;
    const g = groupSummary(rt, progress, T0 + 10).find((x) => x.group.id === "hauptstaedte")!;
    expect(g.total).toBe(16);
    expect(g.learned).toBe(1);
  });

  it("Kapitel werden schrittweise freigeschaltet", () => {
    const mp = emptyModuleProgress();
    const k2 = germany.chapters.find((c) => c.id === "k2")!;
    expect(chapterUnlocked(germany, mp, k2)).toBe(false);
    mp.activities["entdecken-laender"] = { completedAt: T0, plays: 1, bestStars: 3 };
    expect(chapterUnlocked(germany, mp, k2)).toBe(true);
    expect(nextActivity(germany, mp)?.activity.id).toBe("start-wissen");
    expect(moduleCompletion(germany, mp).done).toBe(1);
  });
});

describe("Modulvalidierung lehnt fehlerhafte Module ab", () => {
  const base = () => JSON.parse(JSON.stringify(BUILTIN_RAW[1])) as Record<string, any>;
  const msgs = (m: unknown) => validateModule(m).errors.map((e) => e.message).join("\n");

  it("kein JSON", () => expect(validateModuleText("{kaputt").ok).toBe(false));
  it("falsche Schema-Version", () => {
    const m = base();
    m.schemaVersion = 99;
    expect(msgs(m)).toMatch(/Schema-Version 99 wird nicht unterstützt/);
  });
  it("doppelte IDs", () => {
    const m = base();
    m.entities.push({ ...m.entities[0] });
    expect(msgs(m)).toMatch(/doppelt/);
  });
  it("unbekannte Spielart", () => {
    const m = base();
    m.chapters[0].activities[0].gameType = "egoshooter";
    expect(msgs(m)).toMatch(/Spielart "egoshooter" wird nicht unterstützt/);
  });
  it("ungültige Referenz auf Aufgabenvorlage", () => {
    const m = base();
    m.chapters[0].activities[1].config.templates = ["gibt-es-nicht"];
    expect(msgs(m)).toMatch(/Aufgabenvorlage "gibt-es-nicht" fehlt/);
  });
  it("Skript-Code im Text", () => {
    const m = base();
    m.description = "Hallo <script>alert(1)</script>";
    expect(msgs(m)).toMatch(/Skript-Code/);
  });
  it("externe Links außerhalb der Quellen", () => {
    const m = base();
    m.entities[0].facts = [{ text: "Mehr auf https://example.com" }];
    expect(msgs(m)).toMatch(/Externe Links/);
  });
  it("richtige Antwort fehlt in den Optionen", () => {
    const m = base();
    m.tasks[0].correct = ["99"];
    expect(msgs(m)).toMatch(/steht nicht in den Optionen/);
  });
  it("mehrdeutiges Rätsel", () => {
    const m = base();
    m.riddles[0].clues = [m.riddles[0].clues[0]];
    expect(msgs(m)).toMatch(/nicht eindeutig/);
  });
  it("unbekannte Illustration (keine externen Bilder)", () => {
    const m = base();
    m.theme.illustration = "https-bild";
    expect(msgs(m)).toMatch(/Unbekannte Illustration/);
  });
  it("fehlende Quellen", () => {
    const m = base();
    m.sources = [];
    expect(validateModule(m).ok).toBe(false);
  });
  it("nicht erreichbares Pflicht-Lernziel", () => {
    const m = base();
    m.objectives.push({ id: "verwaist", group: "einmaleins", label: "Wird nie geübt" });
    expect(msgs(m)).toMatch(/kann in keiner Aufgabe geübt werden/);
  });
  it("Kapitelverknüpfung auf unbekanntes Kapitel", () => {
    const m = base();
    m.chapters[1].unlockAfter = ["zzz"];
    expect(msgs(m)).toMatch(/Kapitel "zzz"/);
  });
});
