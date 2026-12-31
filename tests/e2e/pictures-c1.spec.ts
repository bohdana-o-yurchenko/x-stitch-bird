// Pictures of Floss beside its boards (redesign C1): S3-floss-web (937 light), S3-floss-web-dark (550 dark).
// REDESIGN_PICTURES=1 E2E_PORT=… pnpm exec playwright test tests/e2e/pictures-c1.spec.ts --project=desktop --workers=2
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { account, openColour, project, th, type Rec } from "./demoAccount";
import { seed } from "./account";
import { choose } from "./helpers";

// the main folder's, also from a worktree under it
const OUT = join(resolve(process.cwd().split("/.claude/worktrees/")[0]!), "docs/redesign-pictures/phase4/C1");

const thread = (code: string, skeins: number, metres = 0, more: Record<string, unknown> = {}): Rec => ({ id: `stash:dmc:${code}`, what: "thread", ref: `dmc:${code}`, skeins, metres, ...more });
const STASH: Rec[] = [thread("304", 1), thread("309", 1, 5.5), thread("310", 3), thread("312", 0, 3), thread("315", 2), thread("319", 1), thread("3846", 0, 0, { ordered: { skeins: 1 } })];
const STORKS = project("lelek001", { name: "Лелеки над озером", needs: { threads: [th("310", "Black", "#000000", 20), th("321", "Red", "#C72B3B", 12), th("3846", "Light Bright Turquoise", "#06E3E6", 8)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } });

async function floss(context: BrowserContext, look: "937-light" | "550-dark") {
  const { server } = await account(context, { projects: [STORKS], stash: STASH });
  seed(server, "note", [{ id: "note:dmc:310", ref: "dmc:310", what: "thread", text: "коробка 2" }]);
  await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look);
}

async function shoot(page: Page, name: string) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getTiming().iterations === Infinity));
  await page.screenshot({ path: join(OUT, `${name}.png`) });
}

const WIDTHS = [[1440, 900], [1240, 860], [920, 860], [720, 860]] as const;

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures only when asked for"));
test.beforeAll(() => void mkdirSync(OUT, { recursive: true }));

for (const [width, height] of WIDTHS) for (const look of ["937-light", "550-dark"] as const) {
  const mode = look === "937-light" ? "light" : "dark";
  test(`Floss, the stash and a colour: ${width} ${mode}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    await floss(context, look);
    await page.goto("/uk/threads");
    await page.getByTestId("view-compact").click();
    if (width >= 920) await openColour(page);
    else {
      await page.getByTestId("materials-filters").click();
      await page.getByRole("dialog").getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
      await page.keyboard.press("Escape");
      await page.getByTestId("thread-search").fill("310");
      await page.getByTestId("thread-scroll").locator('[data-colour="dmc:310"]').click();
    }
    await page.getByTestId("thread-search").fill("");
    await expect(page.getByTestId("colour-panel")).toBeVisible();
    await shoot(page, `S3-floss-web-${mode}-${width}`);
  });
  test(`Floss, the gallery by colour: ${width} ${mode}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height });
    await floss(context, look);
    await page.goto("/uk/threads");
    if (width >= 920) await openColour(page, "312");
    await page.getByTestId("thread-search").fill("");
    await page.locator("[data-family=blue]").click();
    await choose(page.getByTestId("thread-sort"), "colour");
    await shoot(page, `S3-floss-web-dark-${mode}-${width}`);
  });
}

for (const look of ["937-light", "550-dark"] as const) {
  const mode = look === "937-light" ? "light" : "dark";
  test(`Floss, nothing found, and the filters' sheet: ${mode}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 800, height: 860 });
    await floss(context, look);
    await page.goto("/uk/threads");
    await page.getByTestId("thread-search").fill("zzzz");
    await expect(page.getByTestId("list-empty")).toBeVisible();
    await shoot(page, `floss-nothing-${mode}-800`);
    await page.getByTestId("materials-filters").click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await shoot(page, `floss-filters-${mode}-800`);
  });
}

for (const look of ["937-light", "550-dark"] as const) {
  const mode = look === "937-light" ? "light" : "dark";
  test(`Beads sold by weight, in two sizes, and on their way: ${mode}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    const bead = (size: string, grams: number, more: Record<string, unknown> = {}): Rec => ({ id: `stash:preciosa:10020~${size}`, what: "bead", ref: "preciosa:10020", size, packs: 0, loose: 0, scraps: 0, grams, ...more });
    await account(context, { projects: [project("lelek001", { name: "Лелеки над озером", needs: { threads: [], beads: [{ ref: "preciosa:10020", brand: "Preciosa", code: "10020", name: "Natural Transparent", hex: "#CDC173", beads: 2500 }], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } })], stash: [bead("10/0", 20, { ordered: { grams: 5 } })] });
    await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look);
    await page.goto("/uk/beads");
    await page.getByTestId("thread-search").fill("10020");
    await page.getByTestId("thread-list").locator('[data-colour="preciosa:10020"]').click();
    await expect(page.getByTestId("colour-panel")).toBeVisible();
    await shoot(page, `beads-weight-${mode}-1440`);
  });
}

test("A colour's panel when the stash can only be read", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await floss(context, "937-light");
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "free", admin: false, roles: { design: "use", stitch: "read" } } }));
  await page.goto("/uk/threads");
  await openColour(page);
  await expect(page.getByTestId("stash-read-only")).toBeVisible();
  await shoot(page, "floss-read-only-light-1440");
});
