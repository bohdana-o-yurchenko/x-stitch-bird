// The pictures of phase 4b (docs/redesign-findings.md, part 3), named by the list's lines: before and after, to lay beside the
// boards. Not a test: skipped without REDESIGN_PICTURES=1. Into docs/redesign-pictures/phase4b/<SHOT>/ of the main folder.
//   REDESIGN_PICTURES=1 SHOT=after pnpm exec playwright test tests/e2e/pictures-4b.spec.ts --project=desktop
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { test, type BrowserContext, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { editorState, openBrands, openEditor, pretendSignedIn } from "./helpers";
import { MAIN, rich, stitched, type Look } from "./richAccount";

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

// 4b.5: the two lists at every width, light and dark
for (const [name, path] of [["projects", "/projects"], ["designs", "/patterns"]] as const)
  for (const look of LOOKS)
    test(`list ${name} ${look}`, async ({ page, context }) => {
      await rich(page, context, path, { mode: name === "designs" ? "design" : "stitch" });
      await theme(page, look);
      for (const width of [1920, 1440, 1240, 1100, 920, 800, 720]) {
        await page.setViewportSize({ width, height: 900 });
        await shot(page, `list-${name}-${width}${look === "550-dark" ? "-dark" : ""}`);
      }
    });

// 4b.6: a month, a year and all time at every width, light and dark
for (const [name, path] of [["month", "2026-11"], ["now", "2026-12"], ["none", "2025-05"], ["year", "2026"], ["all", "all"]] as const)
  for (const look of LOOKS)
    test(`stats ${name} ${look}`, async ({ page, context }) => {
      await rich(page, context, `/projects/stats/${path}`, { data: stitched() });
      await theme(page, look);
      for (const width of [1920, 1440, 1240, 920, 720]) {
        await page.setViewportSize({ width, height: 1400 });
        await shot(page, `stats-${name}-${width}${look === "550-dark" ? "-dark" : ""}`);
      }
    });
for (const look of LOOKS)
  test(`stats pointed at ${look}`, async ({ page, context }) => {
    await rich(page, context, "/projects/stats/2026-11", { data: stitched() });
    await theme(page, look);
    await page.setViewportSize({ width: 1440, height: 1400 });
    const dark = look === "550-dark" ? "-dark" : "";
    await page.getByTestId("stats-projects").getByRole("link", { name: "Волове очко" }).hover();
    await shot(page, `stats-at-project${dark}`);
    await page.locator('[data-bar="2026-11-16"]').hover();
    await shot(page, `stats-at-day${dark}`);
    await page.getByTestId("stats-view-year").click();
    await page.locator('[data-bar="2026-10"]').hover();
    await shot(page, `stats-at-month${dark}`);
  });
for (const [name, of, path] of [["many-month", "many", "2026-11"], ["many-year", "many", "2026"], ["one-month", "one", "2026-12"], ["one-all", "one", "all"]] as const)
  test(`stats ${name}`, async ({ page, context }) => {
    await rich(page, context, `/projects/stats/${path}`, { data: stitched(of) });
    for (const width of [1440, 920, 720]) {
      await page.setViewportSize({ width, height: 1400 });
      await shot(page, `stats-${name}-${width}`);
    }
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

// ——— the last part (30 Dec): the check's card, the brands with their series, the preview made again, a dropdown, the cloth ———
for (const look of LOOKS) {
  const dark = look === "550-dark" ? "-dark" : "";
  test(`the app check ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/uk/check?file=oxs");
    await theme(page, look);
    await page.getByTestId("check-item-3").click();
    for (const n of [4, 5, 6]) {
      await page.getByTestId("check-ok").click();
      await page.locator(`[data-testid="check-item-${n}"][aria-expanded="true"]`).waitFor();
    }
    await shot(page, `R1-picked${dark}`);
    await page.getByTestId("check-issue").click();
    await shot(page, `R1-issue${dark}`);
    if (dark) return;
    await page.setViewportSize({ width: 720, height: 1000 });
    await page.getByTestId("check-ok").scrollIntoViewIfNeeded();
    await shot(page, "R1-720");
  });
  test(`the key form's brands ${look}`, async ({ page }) => {
    await editor(page);
    await theme(page, look);
    await editorState(page, `(ed) => (ed.commands.run("key.add"), 0)`);
    await openBrands(page);
    await shot(page, `R2-brands${dark}`);
    await page.locator("[data-series='Étoile']").click();
    await shot(page, `R2-series${dark}`);
    await page.locator("[data-kind='bead']").click();
    await openBrands(page);
    await page.locator("[data-brand='Preciosa']").click();
    await openBrands(page);
    await shot(page, `R2-finishes${dark}`);
    if (dark) return;
    await page.keyboard.press("Escape");
    await editorState(page, `(ed) => (ed.commands.run("pattern.setMaterials", { brands: ["DMC"], onlyBrand: true, beadBrands: ["Mill Hill"], onlyBeadBrand: true, noBeads: false }), 0)`);
    // the sample's key has floss of two brands, its beads are of one
    await openBrands(page);
    await shot(page, "R2-one-brand");
  });
  test(`Print's preview made again ${look}`, async ({ page }) => {
    await page.addInitScript(() => {
      const real = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
        real.call(this, (b) => void setTimeout(() => done(b), (window as never as { slow?: number }).slow ?? 0), ...rest);
      };
    });
    await editor(page);
    await theme(page, look);
    await dialog(page, `{ type: "print" }`);
    await page.getByTestId("print-preview").waitFor();
    await page.evaluate(() => Object.assign(window, { slow: 6000 }));
    await page.getByRole("button", { name: "US Letter" }).click();
    await page.waitForTimeout(170);
    await page.screenshot({ path: resolve(OUT, `M8-at-once${dark}.png`) });
    await shot(page, `M8-longer${dark}`);
  });
  test(`a dropdown, and a new design's cloth ${look}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openEditor(page, "uk", { startDesign: true });
    await theme(page, look);
    await page.getByTestId("rail-fabric").click();
    await shot(page, `G8-new${dark}`);
    await dialog(page, `{ type: "newPattern" }`);
    await page.getByRole("dialog").getByTestId("uses-threads-mode").click();
    await shot(page, `G5-open${dark}`);
  });
}

// ——— step 4b.4 (docs/redesign-findings.md, part 4) ———
const WIDTHS = [1440, 1240, 920, 720] as const;
test("N1 a month", async ({ page, context }) => {
  await rich(page, context, "/projects/stats/2026-12");
  for (const look of LOOKS) {
    await theme(page, look);
    for (const width of look === "550-dark" ? [1440, 720] : [...WIDTHS, 600]) {
      await page.setViewportSize({ width, height: width === 1440 ? 1320 : 1000 });
      await shot(page, `N1-month-${width}${look === "550-dark" ? "-dark" : ""}`);
    }
  }
});
/** The editor signed in, with its sample. */
async function signedEditor(page: Page, context: BrowserContext, locale: "uk" | "en" = "uk") {
  await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await openEditor(page, locale);
  await pretendSignedIn(page);
  await page.locator("header").first().getByTestId("account").waitFor();
}
test("N2 the editor's bar", async ({ page, context }) => {
  await signedEditor(page, context);
  for (const look of LOOKS) {
    await theme(page, look);
    for (const width of look === "550-dark" ? [1440] : WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      await shot(page, `N2-bar-${width}${look === "550-dark" ? "-dark" : ""}`);
    }
  }
});
test("N2 the bar in English, and the pages' beside it", async ({ page, context }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signedEditor(page, context, "en");
  await shot(page, "N2-bar-1440-en", { clip: "header" });
  await signedInAccount(context);
  await page.goto("/en/patterns");
  await page.locator("header").first().getByTestId("account").waitFor();
  await shot(page, "N2-pages-1440-en", { clip: "header" });
});
const TEN: string[] = ["937", "797", "550", "3350", "900"].flatMap((c) => [`${c}-light`, `${c}-dark`]);
test("N3 the editor's ground, the ten looks", async ({ page }) => {
  await editor(page);
  await page.addStyleTag({ content: '[data-testid="tip-card"] { display: none }' });
  for (const look of TEN) {
    await theme(page, look as Look);
    await shot(page, `N3-${look}`);
  }
});
test("N3 the editor's ground: widths, the zoom, a pan", async ({ page }) => {
  await editor(page);
  await page.addStyleTag({ content: '[data-testid="tip-card"] { display: none }' });
  for (const look of LOOKS) {
    await theme(page, look);
    const dark = look === "550-dark" ? "-dark" : "";
    for (const width of [1240, 920, 720]) {
      await page.setViewportSize({ width, height: 900 });
      await shot(page, `N3-${width}${dark}`);
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await editorState(page, "(ed) => (ed.viewport.fit(), 0)");
    const box = (await page.getByTestId("chart").boundingBox())!, x = box.x + box.width / 2, y = box.y + box.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 700);
    await shot(page, `N3-far${dark}`);
    await editorState(page, "(ed) => (ed.viewport.fit(), 0)");
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, -700);
    await shot(page, `N3-near${dark}`);
    await editorState(page, "(ed) => (ed.viewport.fit(), 0)");
    // in the middle of a drag, the button still down
    await page.mouse.move(x, y);
    await page.mouse.down({ button: "right" });
    for (let i = 1; i <= 20; i++) await page.mouse.move(x + i * 9, y + i * 6);
    await shot(page, `N3-pan${dark}`);
    await page.mouse.up({ button: "right" });
  }
});
