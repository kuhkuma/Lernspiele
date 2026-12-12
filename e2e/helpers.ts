import { expect, type Page } from "@playwright/test";

export async function createProfile(page: Page, name = "Testkind") {
  await page.goto("./");
  await page.getByText("Neues Profil").click();
  await page.locator("#pname").fill(name);
  await page.getByRole("button", { name: /Los geht/ }).click();
  await expect(page.getByTestId("continue")).toBeVisible();
}

/** Löst die gerade sichtbare Aufgabe (Auswahl/Karte richtig; Text über die Hilfekette) und klickt auf Weiter. */
export async function solveTask(page: Page, opts: { next?: boolean } = {}) {
  const task = page.locator("[data-task][data-phase='answer']").first();
  await expect(task).toBeVisible();
  const correct = task.locator("[data-correct='true']").first();
  const mapWrap = task.locator("[data-map-targets]").first();
  if (await correct.count()) {
    await correct.click();
  } else if (await mapWrap.count()) {
    const target = ((await mapWrap.getAttribute("data-map-targets")) ?? "").split(",")[0];
    const region = task.locator(`[data-region="${target}"], [data-feature="${target}"]`).last();
    await region.dispatchEvent("click");
  } else {
    const input = task.locator("input.input");
    for (let i = 0; i < 3; i++) {
      await input.fill(`xyz${i}`);
      await task.getByRole("button", { name: "Prüfen" }).click();
      if ((await page.locator("[data-task][data-phase='revealed']").count()) > 0) break;
    }
  }
  await expect(page.locator("[data-task]:not([data-phase='answer'])").first()).toBeVisible();
  if (opts.next !== false) await page.locator("[data-task] .btn-sun").first().click();
}

export async function exportSave(page: Page): Promise<any> {
  await page.goto("./#/eltern/daten");
  await unlockParent(page);
  const [dl] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Alles exportieren" }).click()]);
  const path = await dl.path();
  const fs = await import("node:fs");
  return JSON.parse(fs.readFileSync(path!, "utf8"));
}

export async function importSave(page: Page, save: unknown) {
  await page.goto("./#/eltern/daten");
  await unlockParent(page);
  await page.locator("input[type=file]").setInputFiles({ name: "save.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(save)) });
  await expect(page.getByText("Sicherung wurde eingelesen.")).toBeVisible();
}

export async function unlockParent(page: Page) {
  const q = page.getByText(/Wie viel ist (\d+) × (\d+)\?/);
  if (await q.count()) {
    const m = (await q.textContent())!.match(/(\d+) × (\d+)/)!;
    await page.getByLabel("Ergebnis").fill(String(Number(m[1]) * Number(m[2])));
    await page.getByRole("button", { name: "Weiter" }).click();
  }
}

/** Markiert alle Abenteuer einer Lernwelt als gespielt, damit alle Kapitel offen sind (über Export/Import). */
export async function unlockAll(page: Page, moduleId: string, activityIds: string[]) {
  const save = await exportSave(page);
  const p = save.profiles[0];
  p.progress[moduleId] = p.progress[moduleId] ?? { objectives: {}, activities: {}, journeys: {} };
  for (const a of activityIds) p.progress[moduleId].activities[a] = { completedAt: Date.now(), plays: 1, bestStars: 2 };
  await importSave(page, save);
}

/** Wartet, bis der entprellte Speichervorgang in IndexedDB sicher abgeschlossen ist. */
export async function settle(page: Page) {
  await page.waitForTimeout(600);
}
