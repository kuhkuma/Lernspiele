import { expect, test, type Page } from "@playwright/test";
import { createProfile, exportSave, importSave, settle, solveTask, unlockAll, unlockParent } from "./helpers";
import { EXAMPLE_MODULE } from "../src/features/studio/promptGenerator";
import germany from "../src/modules/germany/content.json" with { type: "json" };

const ALL_DE = germany.chapters.flatMap((c) => c.activities.map((a) => a.id));
const errors: string[] = [];

test.beforeEach(async ({ page }) => {
  errors.length = 0;
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
});
test.afterEach(() => {
  expect(errors, "Keine Fehler in der Konsole").toEqual([]);
});

async function expectResult(page: Page) {
  await expect(page.getByTestId("result")).toBeVisible({ timeout: 15_000 });
}

test("Navigation, Profil und Speichern über Neuladen", async ({ page }) => {
  await createProfile(page, "Mira");
  await page.locator("[data-world='deutschland']").click();
  await expect(page.getByRole("heading", { name: "Die große Deutschlandreise" }).first()).toBeVisible();
  await settle(page);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Die große Deutschlandreise" }).first()).toBeVisible();
  await page.goto("./");
  await expect(page.locator("[data-profile='Mira']")).toBeVisible();
  await page.locator("[data-profile='Mira']").click();
  await expect(page.getByText("Hallo Mira!")).toBeVisible();
});

test("Karte erkunden mit Tippen und Belohnung", async ({ page }) => {
  await createProfile(page);
  await page.goto("./#/spiel/deutschland/entdecken-laender");
  for (const id of ["DE-BY", "DE-HB", "DE-BE", "DE-HH", "DE-SL", "DE-NW", "DE-HE", "DE-SN"]) {
    await page.locator(`[data-region-hit='${id}'], [data-region='${id}']`).first().dispatchEvent("click");
    await expect(page.locator(`[data-entity-card='${id}']`)).toBeVisible();
  }
  await expect(page.locator("[data-entity-card='DE-SN']")).toContainText("Dresden");
  await page.getByRole("button", { name: "Fertig erkundet" }).click();
  await expectResult(page);
  await expect(page.getByText("für deine Hütte")).toBeVisible();
});

test("Zoom-Knöpfe und kleine Gebiete auf der Karte", async ({ page }) => {
  await createProfile(page);
  await page.goto("./#/spiel/deutschland/entdecken-laender");
  const svg = page.locator(".mapview svg").first();
  const before = await svg.getAttribute("viewBox");
  await page.getByRole("button", { name: "Hineinzoomen" }).click();
  await expect.poll(async () => svg.getAttribute("viewBox")).not.toBe(before);
  // Bremen hat eine vergrößerte Tippfläche
  await page.getByRole("button", { name: "Ganze Karte zeigen" }).click();
  await page.waitForTimeout(600);
  await page.locator("[data-region-hit='DE-HB']").click();
  await expect(page.locator("[data-entity-card='DE-HB']")).toContainText("Bremerhaven");
});

test("Quiz mit Hilfekette und Ergebnis", async ({ page }) => {
  await createProfile(page);
  await page.goto("./#/spiel/deutschland/start-wissen");
  // erste Aufgabe absichtlich falsch → Tipp erscheint
  const wrong = page.locator("[data-task] .option:not([data-correct])").first();
  await wrong.click();
  await expect(page.getByText(/Tipp:/)).toBeVisible();
  await solveTask(page);
  for (let i = 1; i < 5; i++) await solveTask(page);
  await expectResult(page);
});

test("Entdeckerzug: Stationen, Stempel und Fortsetzen nach Neuladen", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ["entdecken-laender", "start-wissen"]);
  await page.goto("./#/spiel/deutschland/zugreise");
  await page.getByRole("button", { name: /Einsteigen/ }).click();
  for (let s = 0; s < 2; s++) {
    await page.getByRole("button", { name: /Zur Stationsaufgabe/ }).click({ timeout: 10_000 });
    await solveTask(page);
    await expect(page.getByText(/Stempel/).first()).toBeVisible();
    await page.getByRole("button", { name: /Weiterfahren/ }).click();
  }
  await settle(page);
  await page.reload();
  await expect(page.getByText("Station 3 von 16")).toBeVisible();
  await page.goto("./#/pass");
  await expect(page.locator(".stamp.got")).toHaveCount(2);
});

test("Deutschlandpuzzle per Antippen", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE.slice(0, 3));
  await page.goto("./#/spiel/deutschland/deutschlandpuzzle");
  const pieces = page.locator("[data-piece]");
  await expect(pieces).toHaveCount(16);
  // falsches Teil auf falschen Platz → springt zurück
  const first = await pieces.first().getAttribute("data-piece");
  await pieces.first().click();
  const other = first === "DE-BY" ? "DE-NI" : "DE-BY";
  await page.locator(`path[data-slot='${other}']`).dispatchEvent("click");
  await expect(pieces).toHaveCount(16);
  while ((await pieces.count()) > 0) {
    const id = await pieces.first().getAttribute("data-piece");
    await pieces.first().click();
    await page.locator(`path[data-slot='${id}']`).dispatchEvent("click");
  }
  await expectResult(page);
});

test("Puzzle per Ziehen mit Magnet", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE.slice(0, 3));
  await page.goto("./#/spiel/deutschland/deutschlandpuzzle");
  const piece = page.locator("[data-piece='DE-BY']");
  const slot = page.locator("path[data-slot='DE-BY']");
  await piece.scrollIntoViewIfNeeded();
  const from = (await piece.boundingBox())!;
  const to = (await slot.boundingBox())!;
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(from.x + 40, from.y + 80, { steps: 5 });
  await page.mouse.move(to.x + to.width * 0.55, to.y + to.height * 0.55, { steps: 10 });
  await page.mouse.up();
  await expect(page.locator("[data-piece='DE-BY']")).toHaveCount(0);
  await expect(page.getByText("Bayern sitzt!")).toBeVisible();
});

test("Hauptstädte zuordnen, Memory, Schreiben, Reihenfolge", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE);
  await page.goto("./#/spiel/deutschland/hauptstadt-zuordnen");
  const lefts = page.locator("[data-left]");
  await expect(lefts).toHaveCount(5);
  for (const id of await lefts.evaluateAll((els) => els.map((e) => e.getAttribute("data-left")))) {
    await page.locator(`[data-left='${id}']`).click();
    await page.locator(`[data-right='${id}']`).click();
  }
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/hauptstadt-memory");
  const ids = [...new Set(await page.locator("[data-memory]").evaluateAll((els) => els.map((e) => e.getAttribute("data-memory"))))];
  expect(ids).toHaveLength(6);
  for (const id of ids) {
    const cards = page.locator(`[data-memory='${id}']`);
    await cards.nth(0).click();
    await cards.nth(1).click();
  }
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/hauptstadt-schreiben");
  for (let i = 0; i < 6; i++) await solveTask(page);
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/nord-sued");
  for (let i = 0; i < 3; i++) {
    const b = page.getByRole("button", { name: "Prüfen" });
    if (await b.count()) await b.click();
  }
  await page.getByRole("button", { name: /Fertig/ }).click();
  await expectResult(page);
});

test("Postbote und Abschlussreise mit Urkunde", async ({ page }) => {
  await createProfile(page, "Urkundenkind");
  await unlockAll(page, "deutschland", ALL_DE.filter((a) => a !== "abschlussreise"));
  for (const id of ["postbote", "abschlussreise"]) {
    await page.goto(`./#/spiel/deutschland/${id}`);
    await page.getByRole("button", { name: "Mission starten →" }).click();
    await expect(page.locator("[data-task]")).toBeVisible();
    while (await page.locator("[data-task]").count()) await solveTask(page);
    await page.getByRole("button", { name: /Belohnung abholen/ }).click();
    await expectResult(page);
  }
  await page.getByRole("link", { name: /Entdeckerurkunde/ }).click();
  await expect(page.getByTestId("certificate")).toContainText("Urkundenkind");
});

test("Nachbarländer: Reise, Kartensuche, Himmelsrichtungen, Ja/Nein", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE);
  await page.goto("./#/spiel/deutschland/nachbarn-finden");
  for (let i = 0; i < 8; i++) await solveTask(page);
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/himmelsrichtungen");
  for (let i = 0; i < 40 && !(await page.getByTestId("result").count()); i++) {
    await page.locator(".bin").first().click();
    await page.waitForTimeout(60);
  }
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/grenzt-an");
  for (let i = 0; i < 8; i++) await solveTask(page);
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/nachbar-reise");
  await page.getByRole("button", { name: /Einsteigen/ }).click();
  await page.getByRole("button", { name: /Zur Stationsaufgabe/ }).click({ timeout: 10_000 });
  await solveTask(page);
  await page.getByRole("button", { name: /Weiterfahren/ }).click();
  await expect(page.getByText("Station 2 von 9")).toBeVisible();
});

test("Flaggenlabor und Detektiv", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE);
  await page.goto("./#/spiel/deutschland/flaggen-bauen");
  for (let r = 0; r < 5; r++) {
    for (let a = 0; a < 3; a++) {
      if (!(await page.getByRole("button", { name: "Prüfen" }).count())) break;
      await page.getByRole("button", { name: "3 Querstreifen" }).click();
      for (let k = 0; k < 3; k++) await page.locator(".swatch").nth(k).click();
      await page.getByRole("button", { name: "Prüfen" }).click();
    }
    const next = page.getByRole("button", { name: /Nächste Flagge|Fertig/ });
    await next.click();
  }
  await expectResult(page);

  await page.goto("./#/spiel/deutschland/detektiv");
  await expect(page.getByText("Wer bin ich?")).toBeVisible();
  for (let i = 0; i < 8; i++) await solveTask(page);
  await expectResult(page);
});

test("Flüsse auf der Karte finden (Zusatzwissen)", async ({ page }) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", ALL_DE.slice(0, 2));
  await page.goto("./#/spiel/deutschland/physisch-finden");
  for (let i = 0; i < 6; i++) await solveTask(page);
  await expectResult(page);
});

test("Mathe-Modul nutzt dieselbe Architektur", async ({ page }) => {
  await createProfile(page);
  await page.locator("[data-world='einmaleins-schatz']").click();
  await page.locator("[data-activity='quiz-1']").click();
  for (let i = 0; i < 8; i++) await solveTask(page);
  await expectResult(page);
});

test("Kurze Mission und Wiederholung", async ({ page }) => {
  await createProfile(page);
  await page.getByTestId("daily").click();
  await expect(page.locator("[data-task]")).toBeVisible();
  while (await page.locator("[data-task]").count()) await solveTask(page);
  await expect(page.getByTestId("practice-done")).toBeVisible();
});

test("Elternbereich: PIN, Übungsauftrag, Export/Import", async ({ page }) => {
  await createProfile(page, "Elternkind");
  await page.goto("./#/eltern/einstellungen");
  await unlockParent(page);
  await page.getByLabel("Neuer PIN").fill("4321");
  await page.getByRole("button", { name: "Festlegen" }).click();
  await expect(page.getByText("PIN gespeichert.")).toBeVisible();
  await page.goto("./#/eltern/auftraege");
  await page.getByText("Landeshauptstädte", { exact: true }).click();
  await page.getByRole("button", { name: /Auftrag anlegen/ }).click();
  await expect(page.getByText(/Übung: Landeshauptstädte/)).toBeVisible();
  const save = await exportSave(page);
  expect(save.format).toBe("lerniversum-save");
  expect(JSON.stringify(save)).not.toMatch(/"4321"|pinHash|"salt"/);
  expect(save.parentPin).toBeUndefined();
  // nach dem Neuladen ist der PIN nötig
  await settle(page);
  await page.reload();
  await expect(page.getByLabel("PIN")).toBeVisible();
  await page.getByLabel("PIN").fill("0000");
  await page.getByRole("button", { name: "Öffnen" }).click();
  await expect(page.getByText("Der PIN stimmt nicht.")).toBeVisible();
  await page.getByLabel("PIN").fill("4321");
  await page.getByRole("button", { name: "Öffnen" }).click();
  await expect(page.getByRole("tab", { name: "Überblick" })).toBeVisible();
  // Übungsauftrag beim Kind sichtbar
  await page.goto("./#/home");
  await page.getByText(/Übung: Landeshauptstädte/).click();
  await solveTask(page);
  // Import: Profil umbenennen und wieder einspielen
  save.profiles[0].name = "Importiert";
  await importSave(page, save);
  await settle(page);
  await page.goto("./");
  await expect(page.locator("[data-profile='Importiert']")).toBeVisible();
});

test("Lernstudio: Prompt, Prüfung, Ablehnung von Skripten, Freigabe", async ({ page }) => {
  await createProfile(page);
  await page.goto("./#/eltern/studio");
  await unlockParent(page);
  await page.goto("./#/eltern/studio");
  await page.locator("#st-topic").fill("Planeten");
  await page.getByRole("button", { name: "Prompt erzeugen" }).click();
  await expect(page.locator("#st-prompt")).toHaveValue(/THEMA: Planeten/);
  // Schadcode wird abgelehnt
  const evil = { ...EXAMPLE_MODULE, description: "<img src=x onerror=alert(1)>" };
  await page.getByLabel("Modul-JSON").fill(JSON.stringify(evil));
  await page.getByRole("button", { name: "Prüfen", exact: true }).click();
  await expect(page.getByText(/kann so nicht übernommen werden/)).toBeVisible();
  // Gültiges Modul
  await page.getByLabel("Modul-JSON").fill(JSON.stringify(EXAMPLE_MODULE));
  await page.getByRole("button", { name: "Prüfen", exact: true }).click();
  await expect(page.getByText(/Technisch gültig/)).toBeVisible();
  await page.getByRole("button", { name: /Modul übernehmen/ }).click();
  const row = page.locator("[data-module='tierkinder']");
  await expect(row.getByText("inhaltlich ungeprüft")).toBeVisible();
  // vor der Freigabe nicht für Kinder sichtbar
  await page.goto("./#/home");
  await expect(page.locator("[data-world='tierkinder']")).toHaveCount(0);
  await page.goto("./#/eltern/studio");
  await row.getByRole("button", { name: /Prüfen & freigeben/ }).click();
  for (const box of await page.locator(".dialog input[type=checkbox]").all()) await box.check();
  await page.getByRole("button", { name: "Freigeben", exact: true }).click();
  await expect(row.getByText("freigegeben")).toBeVisible();
  await page.goto("./#/home");
  await page.locator("[data-world='tierkinder']").click();
  await page.locator("[data-activity='quiz']").click();
  for (let i = 0; i < 5; i++) await solveTask(page);
  await expectResult(page);
});

test("Offline nach dem ersten Laden", async ({ page, context }) => {
  await createProfile(page);
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await settle(page);
  await page.reload();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await context.setOffline(true);
  await settle(page);
  await page.reload();
  await expect(page.getByTestId("continue")).toBeVisible();
  await page.locator("[data-world='deutschland']").click();
  await page.locator("[data-activity='start-wissen']").click();
  await solveTask(page);
  await context.setOffline(false);
});
