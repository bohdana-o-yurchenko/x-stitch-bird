// Pictures of the files' and the pictures' dialogs (redesign H1b), to lay beside the S9 boards. Not a test: skipped
// without REDESIGN_PICTURES=1. They go to the main folder's docs/redesign-pictures/phase4/H1b (PICTURES_DIR: elsewhere).
//   REDESIGN_PICTURES=1 E2E_PORT=3217 pnpm exec playwright test tests/e2e/pictures-h1b.spec.ts --project=desktop --workers=2
import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { chickadeePattern } from "../../src/ui/landing/chickadee";
import { editorState, fixture, openEditor } from "./helpers";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken on request");
test.describe.configure({ timeout: 90_000 });

const DIR = process.env.PICTURES_DIR ?? resolve(process.cwd(), "../../../docs/redesign-pictures/phase4/H1b");
const LOOKS = { light: "937-light", dark: "550-dark" } as const;

async function shot(page: Page, board: string, theme: keyof typeof LOOKS = "light") {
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

const editor = async (page: Page, width = 1440) => {
  await page.setViewportSize({ width, height: 900 });
  await openEditor(page, "uk");
  await editorState(page, `(ed) => (ed.commands.run("pattern.rename", "Лелека"), 0)`);
};
const open = (page: Page, d: string) => page.evaluate(`(() => { const ed = window.__xbird; ed.closeDialog(); ed.openDialog(${d}); })()`);

const DIALOGS: Record<string, string> = {
  "file-choice": `{ type: "fileChoice" }`,
  "same-pattern": `{ type: "samePattern", name: "Лелека", age: "older", answer: () => {} }`,
  unmatched: `{ type: "unmatchedColours", count: 7, answer: () => {} }`,
  "keep-pattern": `{ type: "keepPattern", then: { command: "file.new" } }`,
  "pattern-keeper": `{ type: "patternKeeper", issues: [{ kind: "half", count: 10 }, { kind: "partial", count: 4 }, { kind: "blend", count: 36 }, { kind: "combo", count: 3 }, { kind: "bead", count: 45 }, { kind: "back", count: 6 }, { kind: "knot", count: 2 }] }`,
  "text-fallback": `{ type: "textFallback", ext: "oxs", text: '<?xml version="1.0" encoding="UTF-8"?>\\n<chart>\\n  <format comments01="Designed to allow interchange…"/>\\n  <properties oxsversion="1.0" chartheight="126" chartwidth="112"/>\\n  <palette>' }`,
  "large-photo": `{ type: "largePhoto", w: 12000, h: 9000, answer: () => {} }`,
  conflict: `{ type: "liveConflict", theirs: { rev: 2, updatedAt: Date.now() - 1800000, doc: ${JSON.stringify(serializePattern(chickadeePattern(["●", "■", "▲", "◆", "★", "○", "□", "△", "◇", "☆"])))} }, mineAt: Date.now() }`,
};

for (const width of [1440, 720])
  test(`the file questions, ${width}`, async ({ page }) => {
    await editor(page, width);
    for (const [name, d] of Object.entries(DIALOGS)) {
      await open(page, d);
      await expect(page.getByRole("dialog")).toBeVisible();
      await shot(page, name);
      if (width === 1440) await shot(page, name, "dark");
    }
  });

for (const width of [1440, 1240, 920, 720])
  test(`a picture into a design and straightening, ${width}`, async ({ page }) => {
    await editor(page, width);
    let chooser = page.waitForEvent("filechooser");
    await editorState(page, `(ed) => (ed.commands.run("image.pick"), 0)`);
    await (await chooser).setFiles(fixture("underlay.png"));
    const dialog = page.getByRole("dialog", { name: "Перетворити зображення на дизайн" });
    await expect(dialog.getByText(/стібків, /)).toBeVisible();
    await shot(page, "image");
    await shot(page, "image", "dark");
    await page.keyboard.press("Escape");
    await expect(dialog).toHaveCount(0);
    chooser = page.waitForEvent("filechooser");
    await page.getByTestId("rail-references").click();
    await page.getByTestId("underlay-add").click();
    await (await chooser).setFiles(fixture("underlay.png"));
    const straighten = page.getByTestId("straighten");
    await expect(straighten.getByRole("button", { name: "Вирівняти", exact: true })).toBeEnabled();
    await shot(page, "straighten");
    await shot(page, "straighten", "dark");
    const canvas = (await page.getByTestId("straighten-canvas").boundingBox())!;
    const k = Math.min((canvas.width - 56) / 40, (canvas.height - 56) / 20);
    const at = (x: number, y: number) => ({ x: canvas.x + (canvas.width - 40 * k) / 2 + x * k, y: canvas.y + (canvas.height - 20 * k) / 2 + y * k });
    // the corners start a little inside the photo's own
    const from = at(3.2, 1.6), to = at(39, 19);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
    await shot(page, "straighten-crossed");
  });
