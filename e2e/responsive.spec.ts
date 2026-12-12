import { expect, test } from "@playwright/test";
import { createProfile, solveTask, unlockAll } from "./helpers";
import germany from "../src/modules/germany/content.json" with { type: "json" };

test("Bildschirmgrößen: Start, Karte und Aufgabe bedienbar, keine horizontale Scrollleiste", async ({ page }, info) => {
  await createProfile(page);
  const noOverflow = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
  await noOverflow();
  await page.screenshot({ path: `test-results/screens/${info.project.name}-home.png`, fullPage: false });
  await page.goto("./#/spiel/deutschland/entdecken-laender");
  await page.locator("[data-region-hit='DE-BE']").click();
  await expect(page.locator("[data-entity-card='DE-BE']")).toBeVisible();
  await noOverflow();
  await page.screenshot({ path: `test-results/screens/${info.project.name}-karte.png` });
  await page.goto("./#/spiel/deutschland/start-wissen");
  await solveTask(page, { next: false });
  await page.screenshot({ path: `test-results/screens/${info.project.name}-quiz.png` });
  await noOverflow();
});

test("Touch: Puzzleteil antippen und Platz antippen", async ({ page }, info) => {
  await createProfile(page);
  await unlockAll(page, "deutschland", germany.chapters.flatMap((c) => c.activities.map((a) => a.id)).slice(0, 3));
  await page.goto("./#/spiel/deutschland/deutschlandpuzzle");
  const touch = Boolean(info.project.use.hasTouch);
  const piece = page.locator("[data-piece='DE-NI']");
  const slot = page.locator("path[data-slot='DE-NI']");
  if (touch) await piece.tap();
  else await piece.click();
  await slot.scrollIntoViewIfNeeded();
  if (touch) await slot.tap();
  else await slot.click();
  await expect(page.locator("[data-piece='DE-NI']")).toHaveCount(0);
  await page.screenshot({ path: `test-results/screens/${info.project.name}-puzzle.png` });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);
});
