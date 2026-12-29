// Filmstrips of the motion set (DESIGN.md, Motion), to look at: no text on text, no empty place, nothing that jumps at the end.
// Not a test: skipped without REDESIGN_PICTURES=1. Into docs/redesign-pictures/phase4b/motion/ of the main folder.
//   REDESIGN_PICTURES=1 pnpm exec playwright test tests/e2e/pictures-motion.spec.ts --project=desktop
import { resolve } from "node:path";
import { test, type Locator, type Page } from "@playwright/test";
import { film, filmed } from "./film";
import { openEditor } from "./helpers";
import { openParts, TOUCH } from "./parts";
import { MAIN, rich } from "./richAccount";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken on request");
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "one of each"));

const OUT = resolve(MAIN ?? ".", "docs/redesign-pictures/phase4b/motion");
const IN = [0, 40, 80, 120, 180, 240, 320, 460], GONE = [0, 30, 60, 90, 120, 160, 200, 280];
const press = (l: Locator) => l.evaluate((el: HTMLElement) => el.click());
const strip = (page: Page, name: string, act: () => Promise<unknown>, times: readonly number[], clip: Parameters<typeof film>[4], columns?: number) => film(page, resolve(OUT, `${name}.png`), act, times, clip, columns);

test("a menu", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 760 });
  await filmed(page);
  await openEditor(page, "uk");
  const file = page.locator("header button[aria-haspopup=menu]").first(), clip = { x: 0, y: 0, width: 420, height: 640 };
  await strip(page, "menu-in", () => press(file), IN, clip);
  await strip(page, "menu-out", () => page.keyboard.press("Escape"), GONE, clip);
  // pressed again halfway out
  await press(file);
  await page.waitForTimeout(400);
  await strip(page, "menu-again", async () => {
    await page.keyboard.press("Escape");
    await page.evaluate(() => window.__film.at(80));
    await press(file);
  }, [80, 100, 120, 160, 220, 320], clip, 3);
});

test("the editor's panel", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 700 });
  await filmed(page);
  await openEditor(page, "uk");
  const clip = { x: 0, y: 0, width: 1200, height: 700 };
  await strip(page, "panel-out", () => page.keyboard.press("k"), GONE, clip, 3);
  await strip(page, "panel-in", () => page.keyboard.press("k"), IN, clip, 3);
  await page.waitForTimeout(600);
  await page.screenshot({ path: resolve(OUT, "panel-after.png") });
});

test("projects: a row to another group", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1300 });
  await filmed(page);
  await rich(page, context, "/projects", { motion: true });
  await page.getByTestId("queue").waitFor();
  await page.waitForTimeout(600);
  const clip = { x: 0, y: 340, width: 1440, height: 900 };
  /** Dragged onto another row (its place) or another group's name (its status). */
  const drop = (id: string, to: string) => page.evaluate(async ([id, to]) => {
    const from = document.querySelector(`main [data-move$="${id}"]`)!, over = document.querySelector(to!)!, dataTransfer = new DataTransfer();
    const say = (el: Element, type: string) => el.dispatchEvent(new DragEvent(type, { bubbles: true, cancelable: true, dataTransfer }));
    say(from, "dragstart");
    await new Promise((r) => setTimeout(r, 30));
    say(over, "dragover");
    await new Promise((r) => setTimeout(r, 30));
    say(over, "drop");
    await new Promise((r) => setTimeout(r, 30));
  }, [id, to]);
  const T = [0, 60, 120, 200, 320, 460];
  await strip(page, "projects-order", () => drop("proj0004", "main [data-move$=proj0001]"), T, clip, 2);
  await page.waitForTimeout(500);
  await strip(page, "projects-status", () => drop("proj0006", "[data-testid=group-active]"), T, clip, 2);
  await page.waitForTimeout(500);
  await strip(page, "projects-folded", () => drop("proj0007", "[data-testid=group-done]"), T, clip, 2);
});

test("folds", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 760 });
  await filmed(page);
  await openParts(page, { part: "Disclosure", bare: "1", play: "1" });
  const fold = page.getByTestId("live-fold-toggle");
  await fold.scrollIntoViewIfNeeded();
  const b = (await fold.boundingBox())!, clip = { x: b.x - 20, y: b.y - 20, width: 460, height: 160 };
  await strip(page, "fold-in", () => press(fold), IN, clip);
  await strip(page, "fold-out", () => press(fold), GONE, clip);
});

test("the bar", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 500 });
  await filmed(page);
  await rich(page, context, "/projects", { motion: true });
  const clip = { x: 0, y: 0, width: 1440, height: 160 };
  await strip(page, "bar-page", () => press(page.getByTestId("tab-threads").last()), IN, clip, 1);
  await page.waitForTimeout(800);
  await strip(page, "bar-role", () => press(page.getByTestId("mode-switch")), IN, clip, 1);
});

test("steps, tabs, numbers, ticks", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 760 });
  await filmed(page);
  const around = async (l: Locator, width: number, height: number) => {
    await l.scrollIntoViewIfNeeded();
    const b = (await l.boundingBox())!;
    return { x: Math.max(0, Math.min(1200 - width, b.x - 20)), y: Math.max(0, Math.min(760 - height, b.y - 20)), width, height };
  };
  await openParts(page, { part: "Check", bare: "1", play: "1" });
  const parts = page.getByTestId("parts"), tick = parts.locator("input[type=checkbox]:not([role]):not(:checked):not(:disabled)").first(), knob = parts.locator("[role=switch]:not(:checked):not(:disabled)").first();
  await strip(page, "tick", () => press(tick), IN, await around(tick, 220, 60));
  await strip(page, "switch", () => press(knob), IN, await around(knob, 220, 60));
  await openParts(page, { part: "Tabs", bare: "1", play: "1" });
  const group = page.getByTestId("parts").locator("[role=radiogroup]").first(), clip = await around(group, 380, 70);
  await press(group.locator("button").first());
  await page.waitForTimeout(500);
  // back again halfway: on from where it is
  await strip(page, "tabs-halfway", async () => {
    await press(group.locator("button").last());
    await page.evaluate(() => window.__film.at(100));
    await press(group.locator("button").first());
  }, [100, 120, 150, 200, 260, 340, 420, 520], clip);
});

test("a pop-up and a toast", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 760 });
  await filmed(page);
  await openParts(page, { part: "Popover", bare: "1", play: "1" });
  const open = page.getByTestId("parts").locator("button[aria-expanded=false]").first();
  await open.scrollIntoViewIfNeeded();
  const b = (await open.boundingBox())!, clip = { x: Math.max(0, b.x - 40), y: Math.max(0, Math.min(440, b.y - 40)), width: 420, height: 320 };
  await strip(page, "popover-in", () => press(open), IN, clip);
  await strip(page, "popover-out", () => page.keyboard.press("Escape"), GONE, clip);
});

test("less motion: a menu, a dialog", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1200, height: 760 });
  await filmed(page);
  await openParts(page, { part: "Dialog", bare: "1", play: "1" });
  await page.waitForTimeout(800);
  const open = page.getByRole("button", { name: "Відкрити" }).last(), clip = { x: 0, y: 0, width: 1200, height: 760 };
  await strip(page, "calm-dialog-in", () => press(open), [0, 40, 80, 120], clip, 2);
  await strip(page, "calm-dialog-out", () => page.keyboard.press("Escape"), [0, 30, 60, 100], clip, 2);
});

test.describe("touch", () => {
  test.use(TOUCH);
  test("a sheet", async ({ page }) => {
    await filmed(page);
    await openParts(page, { part: "Dialog", bare: "1", play: "1" });
    await page.waitForTimeout(800);
    const open = page.getByRole("button", { name: "Відкрити" }).last(), clip = { x: 0, y: 0, width: 412, height: 915 };
    await open.scrollIntoViewIfNeeded();
    await strip(page, "sheet-in", () => press(open), IN, clip);
    await strip(page, "sheet-out", () => page.keyboard.press("Escape"), GONE, clip);
  });
});
