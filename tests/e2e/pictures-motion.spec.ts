// Filmstrips of the motion set (DESIGN.md, Motion), to look at: no text on text, no empty place, nothing that jumps at the end.
// Not a test: skipped without REDESIGN_PICTURES=1. Into docs/redesign-pictures/phase4b/motion/ of the main folder.
//   REDESIGN_PICTURES=1 pnpm exec playwright test tests/e2e/pictures-motion.spec.ts --project=desktop
import { resolve } from "node:path";
import { test, type Locator, type Page } from "@playwright/test";
import { film, filmed } from "./film";
import { account, floss } from "./demoAccount";
import { exportAction, openEditor } from "./helpers";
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

test("a dropdown: short, long, upwards, one chosen", async ({ page }) => {
  await page.setViewportSize({ width: 1100, height: 760 });
  await filmed(page);
  await openParts(page, { part: "Select" });
  const box = async (id: string, up = 0) => { const b = (await page.getByTestId(id).boundingBox())!; return { x: Math.max(0, b.x - 20), y: Math.max(0, b.y - 20 - up), width: 360, height: up ? up + 70 : 400 }; };
  const short = await box("live-select"), long = await box("live-long");
  await strip(page, "select-in", () => press(page.getByTestId("live-select")), IN, short);
  await strip(page, "select-chosen", () => press(page.getByRole("option", { name: "Від світлих до темних" })), GONE, short);
  await strip(page, "select-again", () => press(page.getByTestId("live-select")), IN, short);
  await strip(page, "select-out", () => page.keyboard.press("Escape"), GONE, short);
  await strip(page, "select-long-in", () => press(page.getByTestId("live-long")), IN, long);
  await strip(page, "select-long-out", () => page.keyboard.press("Escape"), GONE, long);
  await page.setViewportSize({ width: 1100, height: 440 });
  await page.waitForTimeout(300);
  const up = await box("live-long", 320);
  await strip(page, "select-up-in", () => press(page.getByTestId("live-long")), IN, up);
});

test("the key form's brands: a brand unfolds, another's folds, one is taken out", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await filmed(page);
  await openEditor(page);
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await form.waitFor();
  await page.waitForTimeout(500);
  const box = (await form.boundingBox())!, clip = { x: box.x, y: box.y + 180, width: box.width, height: 480 };
  await strip(page, "brands-open", () => press(page.getByTestId("brand-button")), IN, clip);
  await strip(page, "brands-out", () => press(page.getByRole("button", { name: "Remove Madeira from this design" })), IN, clip);
  await strip(page, "brands-close", () => press(page.locator("[data-series='Étoile']")), IN, clip);
  await form.locator("[data-kind='bead']").click();
  await page.waitForTimeout(400);
  await press(page.getByTestId("brand-button"));
  await page.waitForTimeout(500);
  await page.locator("[data-brand='Preciosa']").scrollIntoViewIfNeeded();
  await strip(page, "brands-other", () => press(page.locator("[data-brand='Preciosa']")), IN, clip);
});

test("the app check: one folds, the next unfolds", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await filmed(page);
  await page.goto("/uk/check?file=oxs");
  await page.getByTestId("check-item-1").waitFor();
  await page.waitForTimeout(500);
  const box = (await page.getByTestId("check-list").boundingBox())!, clip = { x: box.x, y: box.y - 90, width: box.width, height: 640 };
  await strip(page, "check-open", () => press(page.getByTestId("check-item-6")), IN, clip);
  await strip(page, "check-next", () => press(page.getByTestId("check-ok")), IN, clip);
  await strip(page, "check-issue", () => press(page.getByTestId("check-issue")), IN, clip);
  await strip(page, "check-on", () => press(page.getByRole("button", { name: "Далі", exact: true })), IN, clip);
  await strip(page, "check-chart", () => press(page.getByTestId("check-area-40")), IN, clip);
  await strip(page, "check-fold", () => press(page.getByTestId("check-item-40")), IN, clip);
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

test("materials: bought, ordered, from the kit", async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 1000 });
  await filmed(page);
  const threads = [["310", "Black", "#000000", 20], ["321", "Red", "#C72B3B", 12], ["972", "Deep canary", "#FFB515", 9], ["798", "Delft blue", "#466A8E", 30]].map(([code, name, hex, metres]) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres }));
  await account(context, { projects: [floss({ sources: { floss: "stash", beads: "kit" }, overrides: { "dmc:972": "kit" }, needs: { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true }, checklist: [{ id: "chk:aaaaaaaa", text: "п’яльця" }] })] });
  await page.goto("/uk/projects/floss001");
  await page.getByRole("tab").nth(1).click();
  const table = page.getByTestId("project-floss"), clip = { x: 330, y: 200, width: 950, height: 800 };
  await table.waitFor();
  await page.waitForTimeout(500);
  await table.locator("li").filter({ hasText: "310" }).getByTestId("from").click();
  await page.waitForTimeout(500);
  await strip(page, "kit-to-ready", async () => {
    await press(page.getByTestId("from-kit"));
    await page.waitForTimeout(250);
  }, IN, clip);
  await page.waitForTimeout(500);
  await page.getByTestId("filter-buy").click();
  await page.waitForTimeout(700);
  const row = page.getByTestId("row-floss").filter({ hasText: "321" });
  /** The row says it for 280 ms of real time, then goes. */
  const said = async (testId: string) => {
    await press(row.getByTestId(testId));
    await page.evaluate(() => window.__film.at(200));
    await page.waitForTimeout(600);
  };
  await strip(page, "order", () => said("order"), [200, 240, 280, 320, 380, 440, 520, 700], clip);
  await page.waitForTimeout(300);
  await strip(page, "received", () => said("received"), [200, 240, 280, 320, 380, 440, 520, 700], clip);
  await page.waitForTimeout(300);
  await strip(page, "undo", async () => {
    await press(page.getByTestId("page-toast").last().getByRole("button").first());
    await page.waitForTimeout(400);
  }, IN, clip);
});

test("the editor's panel: a section, the key's form, a colour taken out", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await filmed(page);
  await openEditor(page, "uk");
  const clip = { x: 840, y: 60, width: 360, height: 840 }, rail = (id: string) => page.getByTestId(`rail-${id}`);
  await strip(page, "section-out", () => press(rail("totals")), GONE, clip, 8);
  await strip(page, "section-in", () => press(rail("grid")), IN, clip, 8);
  await strip(page, "section-another", () => press(rail("fabric")), IN, clip, 8);
  await strip(page, "form-in", () => press(page.locator("[data-guide=add-key]")), IN, clip, 8);
  await strip(page, "form-out", () => press(page.getByTestId("key-form").getByRole("button").nth(0)), IN, clip, 8);
  await page.waitForTimeout(500);
  await page.locator("[data-entry='2']").hover();
  await page.locator("[data-entry='2']").getByRole("button").last().click();
  await page.waitForTimeout(500);
  await strip(page, "key-out", () => press(page.getByRole("dialog").getByRole("button").last()), IN, clip, 8);
});

test("Print: a chart's settings, a chart moved", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 900 });
  await filmed(page);
  await openEditor(page);
  await exportAction(page, "PDF chart to print");
  const charts = page.getByTestId("print-charts");
  await page.getByTestId("print-preview").waitFor();
  if ((await charts.getByRole("listitem").count()) < 2) await page.getByRole("button", { name: "Add a chart" }).click();
  await page.waitForTimeout(900);
  const first = charts.getByRole("listitem").first(), clip = { x: 0, y: 0, width: 620, height: 900 };
  await strip(page, "print-open", () => press(first.locator("[aria-expanded]")), IN, clip);
  await page.waitForTimeout(400);
  await strip(page, "print-move", () => press(first.getByRole("button", { name: "Move down" })), IN, clip);
});
