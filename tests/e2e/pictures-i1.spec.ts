// Redesign I1: help, support and privacy, to lay beside the canvas's boards S7-help-web, -web-page, S7-support-web and S7-privacy-web.
// Not a test — only with REDESIGN_PICTURES=1. They go to the main folder:
// REDESIGN_PICTURES=1 E2E_PORT=3218 pnpm exec playwright test tests/e2e/pictures-i1.spec.ts --project=desktop
import { resolve } from "node:path";
import { test } from "@playwright/test";
import { seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/I1");

for (const [name, path] of [["help-index", "/help"], ["help-page", "/help/start"], ["support", "/support"], ["privacy", "/privacy"]] as const) {
  test(name, async ({ page }) => {
    await seen(page.context());
    await page.setViewportSize({ width: 1440, height: 937 });
    await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
    await page.goto(`/uk${path}`);
    await page.waitForLoadState("networkidle");
    await page.evaluate(() => document.fonts.ready);
    await page.screenshot({ path: `${OUT}/${name}.png` });
  });
}

test("nothing found", async ({ page }) => {
  await seen(page.context());
  await page.setViewportSize({ width: 1440, height: 937 });
  await page.goto("/uk/help");
  await page.getByTestId("help-search").fill("щщщщ");
  await page.screenshot({ path: `${OUT}/help-nothing.png` });
});
