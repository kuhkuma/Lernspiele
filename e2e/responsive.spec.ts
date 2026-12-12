import { expect, test } from "@playwright/test";
import { createProfile, solveTask } from "./helpers";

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
