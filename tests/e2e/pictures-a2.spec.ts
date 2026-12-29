// The pictures of task A2 of the redesign (New project), to lay beside the boards S1-new-web-parts and -web-dark.
// Skipped without REDESIGN_PICTURES=1. They go to docs/redesign-pictures/phase4/A2/ of the main folder.
import { gzipSync } from "node:zlib";
import { existsSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { account, bird } from "./demoAccount";
import { fixture } from "./helpers";
import { seen } from "./sample";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken by hand");
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

// run from a worktree (.claude/worktrees/<name>) or from the main folder
const MAIN = [resolve(process.cwd(), "../../.."), process.cwd()].find((d) => existsSync(resolve(d, "docs/redesign-canvas"))) ?? process.cwd();
const OUT = resolve(MAIN, "docs/redesign-pictures/phase4/A2");
mkdirSync(OUT, { recursive: true });

type Look = "937-light" | "550-dark";
const LONG = "Дуже довга назва вишивки — лелеки над весняним озером і човен";
const NAMES = ["Лелеки над озером", "Човен і лелека", "Волове очко", "Зимова сова"];

async function open(page: Page, context: BrowserContext, o: { look?: Look; names?: string[]; width?: number } = {}) {
  const look = o.look ?? "937-light";
  await page.setViewportSize({ width: o.width ?? 1440, height: 900 });
  await page.emulateMedia({ colorScheme: look === "550-dark" ? "dark" : "light", reducedMotion: "reduce" });
  await seen(context);
  await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look);
  const names = o.names ?? NAMES;
  const a = await account(context, { stash: ["310", "321", "666"].map((c) => ({ id: `stash:dmc:${c}`, what: "thread", ref: `dmc:${c}`, skeins: 3, metres: 0 })) });
  a.server.deletePattern("bird");
  names.forEach((name, i) => a.server.savePattern({ ...bird(), id: `d${i}`, name }));
  return a;
}
const dialog = (page: Page) => page.getByRole("dialog").first();
const shot = async (page: Page, name: string) => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  await dialog(page).screenshot({ path: resolve(OUT, `${name}.png`) });
};
const start = async (page: Page) => {
  await page.goto("/uk/projects");
  await page.getByTestId("project-add").first().click();
};
const next = (page: Page) => dialog(page).getByRole("button", { name: "Далі", exact: true }).click();
async function fromDesign(page: Page, name = NAMES[1]!) {
  await start(page);
  await page.getByTestId("new-from-pattern").click();
  await page.getByTestId("pick-patterns").getByRole("button", { name, exact: true }).first().click();
  await next(page);
}
async function byHand(page: Page) {
  await start(page);
  await page.getByTestId("new-without-pattern").click();
}
async function choose(page: Page, testId: string, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId(testId).click();
  await (await chooser).setFiles(file);
}
async function stash(page: Page, colours: boolean) {
  for (const c of ["fabric", "floss", "beads"]) await page.getByTestId(`new-source-${c}-stash`).click();
  if (!colours) return;
  await page.getByTestId("new-card-fabric").getByRole("spinbutton").first().fill("30").catch(() => {});
  for (const [kind, text] of [["floss", "310 2"], ["floss", "321 3"], ["floss", "3846 0.5"], ["beads", "00123 300"]] as const) {
    await page.getByTestId(`manual-${kind}-input`).fill(text);
    await page.getByTestId(`manual-${kind}-input`).press("Enter");
  }
}

test("how, and the picker", async ({ page, context }) => {
  await open(page, context);
  await start(page);
  await shot(page, "how");
  await page.getByTestId("new-from-pattern").click();
  await page.getByTestId("pick-patterns").getByRole("button", { name: NAMES[1]!, exact: true }).first().click();
  await shot(page, "pick");
  await dialog(page).getByRole("searchbox").fill("сніг");
  await shot(page, "pick-nothing");
});

test("no designs", async ({ page, context }) => {
  await open(page, context, { names: [] });
  await start(page);
  await expect(page.getByTestId("new-from-pattern")).toBeDisabled();
  await shot(page, "how-no-designs");
});

test("designs coming", async ({ page, context }) => {
  await open(page, context);
  await context.route("**/api/patterns", () => new Promise(() => {}));
  await start(page);
  await page.getByTestId("new-from-pattern").click();
  await page.waitForTimeout(1500);
  await shot(page, "pick-loading");
});

test("designs unreadable", async ({ page, context }) => {
  await open(page, context);
  await context.route("**/api/patterns", (r) => r.fulfill({ json: {} }));
  await start(page);
  await page.getByTestId("new-from-pattern").click();
  await shot(page, "pick-error");
});

test("many designs, long names", async ({ page, context }) => {
  await open(page, context, { names: [LONG, ...Array.from({ length: 23 }, (_, i) => `${NAMES[i % 4]} ${i + 2}`)] });
  await start(page);
  await page.getByTestId("new-from-pattern").click();
  await shot(page, "pick-many");
  await page.getByTestId("pick-patterns").getByRole("button", { name: LONG, exact: true }).first().click();
  await next(page);
  await shot(page, "details-long-name");
});

test("finished, with dates; choosing the status", async ({ page, context }) => {
  await open(page, context);
  await fromDesign(page);
  await shot(page, "details-design");
  await page.getByTestId("new-status").click();
  await page.screenshot({ path: resolve(OUT, "details-status-menu.png") });
  await page.getByTestId("new-done").click();
  await shot(page, "details-finished");
});

test("from a file; the account full", async ({ page, context }) => {
  await open(page, context);
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 4, maxPatterns: 500, photos: 150 * 1048576, maxPhotos: 150 * 1048576, plan: "pro" } }));
  await start(page);
  await choose(page, "new-from-file", fixture("1.oxs"));
  await expect(page.getByTestId("new-attached")).toBeVisible();
  await shot(page, "details-file");
  await dialog(page).getByRole("button", { name: "Створити", exact: true }).click();
  await expect(dialog(page).getByRole("alert")).toBeVisible();
  await shot(page, "details-account-full");
});

test("by hand: the kit, then the stash with no colours and with colours", async ({ page, context }) => {
  await open(page, context);
  await byHand(page);
  await shot(page, "hand-kit");
  await stash(page, false);
  await shot(page, "hand-stash-empty");
  await page.getByTestId("new-source-floss-kit").click();
  await page.getByTestId("new-source-floss-stash").click();
  await stash(page, true);
  await shot(page, "hand-stash");
});

test("progress from another app", async ({ page, context }) => {
  await open(page, context);
  await byHand(page);
  const stitches = [["2026-10-22", 30], ["2026-11-30", 20]].map(([d, n]) => Array.from({ length: Number(n) }, (_, i) => `<stitch x="${i}" y="1" palindex="1" stitched_time="${d}T10:00:00"/>`).join("")).join("");
  const xml = `<?xml version="1.0"?><chart_progress xmlns="http://xrestyky.com/2025/chart_progress"><properties charttitle="Лелеки" chartwidth="60" chartheight="60" stitchesperinch="14"/><fullstitches>${stitches}</fullstitches></chart_progress>`;
  await choose(page, "new-add-progress", { name: "storks.opgz", mimeType: "application/octet-stream", buffer: gzipSync(Buffer.from(xml)) });
  await expect(page.getByTestId("progress-added")).toBeVisible();
  await shot(page, "details-progress");
});

test("offline", async ({ page, context }) => {
  await open(page, context);
  await page.goto("/uk/projects");
  await expect(page.getByTestId("project-add").first()).toBeVisible();
  await page.waitForTimeout(800);
  await context.setOffline(true);
  await page.getByTestId("project-add").first().click();
  await page.getByTestId("new-from-pattern").click();
  await shot(page, "pick-offline");
});

for (const look of ["937-light", "550-dark"] as const) {
  for (const width of [1440, 1240, 920, 720]) {
    test(`${look} ${width}`, async ({ page, context }) => {
      await open(page, context, { look, width });
      await byHand(page);
      await stash(page, true);
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await page.screenshot({ path: resolve(OUT, `page-hand-${look}-${width}.png`) });
      await page.reload();
      await fromDesign(page);
      await page.waitForTimeout(500);
      await page.screenshot({ path: resolve(OUT, `page-design-${look}-${width}.png`) });
    });
  }
}
