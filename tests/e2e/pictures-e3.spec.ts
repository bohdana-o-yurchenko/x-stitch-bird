// Pictures of the key form and of drawing one's own (redesign E3), to lay beside the canvas's boards. Not a test:
// skipped without REDESIGN_PICTURES=1. Into the main folder's docs/redesign-pictures/phase4/E3 (PICTURES_DIR: elsewhere).
//   REDESIGN_PICTURES=1 E2E_PORT=3214 pnpm exec playwright test tests/e2e/pictures-e3.spec.ts --project=desktop --workers=2
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { test, type Locator, type Page } from "@playwright/test";
import { editorState, openEditor, choose } from "./helpers";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken on request");
test.describe.configure({ timeout: 90_000 });

const DIR = process.env.PICTURES_DIR ?? resolve(process.cwd(), "../../../docs/redesign-pictures/phase4/E3");
const LOOKS = { light: "937-light", dark: "550-dark" } as const;
const WIDTHS = [1440, 1240, 920, 720] as const;

async function shot(page: Page, board: string, theme: keyof typeof LOOKS = "light") {
  // the words after an action are not on the boards
  await page.addStyleTag({ content: "[role=status]:has(> button[aria-label]) { display: none !important; }" });
  mkdirSync(DIR, { recursive: true });
  await page.evaluate((v) => {
    document.documentElement.dataset.theme = v;
    (window.__xbird as unknown as { refreshChrome(): void }).refreshChrome();
  }, LOOKS[theme]);
  await page.evaluate(async () => {
    await Promise.all(document.getAnimations().filter((a) => a.effect?.getTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {})));
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
  });
  await page.screenshot({ path: resolve(DIR, `${board}-${theme}-${page.viewportSize()!.width}.png`) });
}

async function editor(page: Page, width = 1440) {
  await page.setViewportSize({ width, height: 900 });
  await openEditor(page, "uk");
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
}
async function open(page: Page): Promise<Locator> {
  await editorState(page, `(ed) => (ed.commands.run("key.add"), 0)`);
  const form = page.getByTestId("key-form");
  await form.waitFor();
  return form;
}
const colour = async (page: Page, code: string) => {
  await page.getByTestId("key-form").getByRole("searchbox").fill(code);
  await page.locator(`[data-id='dmc:${code}']`).click();
  await page.getByTestId("key-form").getByRole("searchbox").fill("");
};

for (const width of WIDTHS)
  test(`the form at ${width}`, async ({ page }) => {
    await editor(page, width);
    await open(page);
    await colour(page, "310");
    for (const theme of ["light", "dark"] as const) await shot(page, "key-cross", theme);
  });

test("the form: a special stitch, the picker, the brand's menu", async ({ page }) => {
  await editor(page);
  const form = await open(page);
  await form.locator("[data-kind='special']").click();
  await shot(page, "key-special-pick");
  await form.locator("[data-special='smyrna2']").click();
  await colour(page, "321");
  await shot(page, "key-special");
  await form.locator("[data-kind='thread']").click();
  await form.getByTestId("brand-button").click();
  await page.getByTestId("brand-menu").getByRole("combobox").click();
  await shot(page, "key-brands");
  await shot(page, "key-brands", "dark");
});

test("one's own thread and bead", async ({ page }) => {
  await editor(page);
  const form = await open(page);
  await form.getByRole("button", { name: "+ Своя нитка", exact: true }).click();
  const own = page.getByTestId("thread-form");
  await own.getByRole("button", { name: "Додати", exact: true }).click();
  await shot(page, "own-thread-missing");
  await own.getByLabel("Номер", { exact: true }).fill("2335");
  await own.getByLabel("Назва").fill("Raspberry");
  for (const theme of ["light", "dark"] as const) await shot(page, "own-thread", theme);
  await form.getByTestId("own-back").click();
  await form.locator("[data-kind='bead']").click();
  await form.getByRole("button", { name: "+ Свій бісер", exact: true }).click();
  await own.getByLabel("Номер", { exact: true }).fill("557");
  await shot(page, "own-bead");
});

test("drawing a symbol", async ({ page }) => {
  await editor(page);
  const form = await open(page);
  await form.getByTestId("symbol-draw").click();
  const drawer = page.getByTestId("symbol-drawer");
  await shot(page, "draw-symbol-empty");
  await drawer.locator("[data-example]").nth(1).click();
  for (const theme of ["light", "dark"] as const) await shot(page, "draw-symbol", theme);
  await page.setViewportSize({ width: 720, height: 900 });
  await shot(page, "draw-symbol");
});

for (const width of WIDTHS)
  test(`drawing a special stitch at ${width}`, async ({ page }) => {
    await editor(page, width);
    await editorState(page, `(ed) => (ed.commands.run("specials.open"), 0)`);
    const d = page.getByTestId("special-editor");
    await d.waitFor();
    if (width === 1440) await shot(page, "draw-stitch-empty");
    await choose(d.getByTestId("special-start"), "smyrna2");
    await d.getByTestId("special-row").nth(1).click();
    for (const theme of ["light", "dark"] as const) await shot(page, "draw-stitch", theme);
  });
