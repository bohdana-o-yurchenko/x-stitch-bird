// The pictures of phase 4b (docs/redesign-findings.md, part 3), named by the list's lines: before and after, to lay beside the
// boards. Not a test: skipped without REDESIGN_PICTURES=1. Into docs/redesign-pictures/phase4b/<SHOT>/ of the main folder.
//   REDESIGN_PICTURES=1 SHOT=after pnpm exec playwright test tests/e2e/pictures-4b.spec.ts --project=desktop
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { test, type Page } from "@playwright/test";
import { editorState, openEditor } from "./helpers";
import { MAIN, rich, type Look } from "./richAccount";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken on request");
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

const OUT = resolve(MAIN ?? ".", "docs/redesign-pictures/phase4b", process.env.SHOT ?? "after");
const LOOKS: Look[] = ["937-light", "550-dark"];

async function shot(page: Page, name: string, o: { clip?: string } = {}) {
  mkdirSync(OUT, { recursive: true });
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
  // after a change of size Chrome may still give the old one's picture
  await page.waitForTimeout(400);
  const path = resolve(OUT, `${name}.png`);
  if (o.clip) await page.locator(o.clip).first().screenshot({ path });
  else await page.screenshot({ path });
}
const theme = (page: Page, look: Look) => page.evaluate((v) => {
  document.documentElement.dataset.theme = v;
  (window.__xbird as unknown as { refreshChrome?(): void } | undefined)?.refreshChrome?.();
}, look);

// ——— the pages at every width ———
const PAGES = { projects: "/projects", project: "/projects/proj0001?tab=materials", floss: "/threads", beads: "/beads", fabrics: "/fabrics", stitches: "/stitches", stats: "/projects/stats", check: "/check", account: "/account", help: "/help", designs: "/patterns" } as const;
for (const [name, path] of Object.entries(PAGES))
  test(`page ${name}`, async ({ page, context }) => {
    await rich(page, context, path, { mode: name === "designs" ? "design" : "stitch" });
    for (const width of [1920, 1440, 1240, 920, 720]) {
      await page.setViewportSize({ width, height: 900 });
      await shot(page, `page-${name}-${width}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await theme(page, "550-dark");
    await shot(page, `page-${name}-1440-dark`);
  });

// ——— the lines ———
test("a stitch, and a colour's panel for a designer", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await rich(page, context, "/stitches", { mode: "design" });
  await page.locator("[data-special='smyrna2'], [data-testid='stitch-row']").first().click();
  await shot(page, "old-stitch-order");
  await page.goto("/uk/threads");
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").locator('[data-colour="dmc:310"]').click();
  await shot(page, "T6-designer-panel");
});
test("projects, the gallery by status", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 1200 });
  await rich(page, context, "/projects");
  await page.getByTestId("projects-view-gallery").click();
  await shot(page, "T7-gallery");
});

async function editor(page: Page) {
  await page.setViewportSize({ width: 1440, height: 900 });
  await openEditor(page, "uk");
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
}
const dialog = (page: Page, d: string) => page.evaluate(`(() => { const ed = window.__xbird; ed.closeDialog(); ed.openDialog(${d}); })()`);
for (const look of LOOKS)
  test(`the editor ${look}`, async ({ page }) => {
    await editor(page);
    await theme(page, look);
    const dark = look === "550-dark" ? "-dark" : "";
    await shot(page, `editor${dark}`);
    await dialog(page, `{ type: "newPattern" }`);
    await shot(page, `M7-new${dark}`);
    await dialog(page, `{ type: "print" }`);
    await shot(page, `M1-print${dark}`);
    await dialog(page, `null`);
    await page.reload();
    await page.waitForFunction(() => window.__xbird?.state.ready === true);
    await theme(page, look);
    await editorState(page, `(ed) => (ed.commands.run("key.add"), 0)`);
    const form = page.getByTestId("key-form");
    await form.waitFor();
    await form.getByRole("searchbox").fill("310");
    await page.locator("[data-id='dmc:310']").click();
    await form.getByRole("searchbox").fill("");
    await shot(page, `R2-form${dark}`);
    await form.getByRole("button", { name: "Усі…" }).first().click();
    await shot(page, `old-symbols${dark}`);
  });
