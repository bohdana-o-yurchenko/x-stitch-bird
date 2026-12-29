import { expect, test } from "@playwright/test";
import { editorState, openEditor } from "./helpers";

// every other test starts from the great tit (helpers.ts); this one from what a first visit really shows (SPEC §15.53)
for (const [locale, name, designName] of [["uk", "Лелека", "Назва дизайну"], ["en", "Stork", "Design name"]] as const)
  test(`a first visit opens the stork by the lake (${locale}), with every kind of stitch in its key; a design begun stays`, async ({ page }) => {
    await openEditor(page, locale, { startDesign: true });
    await expect(page.getByRole("textbox", { name: designName })).toHaveValue(name);
    expect(await editorState(page, "(ed) => [ed.doc.w, ed.doc.h]")).toEqual([112, 126]);
    await expect(page.locator("[data-entry]")).toHaveCount(11);
    // only looked at: nothing of it is kept, the next visit starts anew
    const id = await editorState<string>(page, "(ed) => ed.doc.id");
    await page.reload();
    await expect(page.locator("[data-entry]").first()).toBeVisible();
    const again = await editorState<string>(page, "(ed) => ed.doc.id");
    expect(again).not.toBe(id);
    // renamed: a design of its own, there after a reload, whole
    await page.evaluate(() => window.__xbird!.commands.run("pattern.rename", "Mine"));
    await expect.poll(async () => {
      await page.waitForTimeout(700);
      await page.reload();
      await page.waitForFunction(() => window.__xbird?.state.ready === true);
      return editorState(page, "(ed) => [ed.doc.id, ed.doc.name, ed.doc.layers.knots.length, ed.doc.layers.specials.length]");
    }).toEqual([again, "Mine", 122, 1]);
  });

test("Fabric: a new design's cloth is transparent and follows the look; its own colour is chosen with the tick off (findings G8)", async ({ page }) => {
  await openEditor(page, "en", { startDesign: true });
  await page.getByTestId("rail-fabric").click();
  const panel = page.locator("[data-section=fabric]"), tick = panel.getByTestId("fabric-clear"), colour = panel.getByLabel("Colour", { exact: true }).and(page.locator("input"));
  const doc = () => editorState<[boolean, string]>(page, "(ed) => [!!ed.doc.clearCloth, ed.doc.fabric]");
  await expect(tick).toBeChecked();
  await expect(colour).toBeDisabled();
  await expect(colour).toHaveValue("#e0eac9");
  expect(await doc()).toEqual([true, "#F7F4EC"]);
  // the look's tone on the chart, and in another look another one
  const cloth = () => page.locator("canvas").first().evaluate((c: HTMLCanvasElement) => {
    const g = c.getContext("2d")!, all = g.getImageData(0, 0, c.width, c.height).data, seen = new Map<string, number>();
    for (let i = 0; i < all.length; i += 4 * 97) { const k = "#" + [0, 1, 2].map((j) => all[i + j]!.toString(16).padStart(2, "0")).join(""); seen.set(k, (seen.get(k) ?? 0) + 1); }
    return [...seen].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([k]) => k);
  });
  await expect.poll(cloth).toContain("#e0eac9");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "550-dark"));
  await expect(colour).not.toHaveValue("#e0eac9");
  await page.evaluate(() => document.documentElement.setAttribute("data-theme", "937-light"));
  // its own: cream, then any; nothing of the row moves
  const place = await colour.boundingBox();
  await tick.uncheck();
  await expect(colour).toBeEnabled();
  await expect(colour).toHaveValue("#f7f4ec");
  await expect.poll(cloth).toContain("#f7f4ec");
  expect(await colour.boundingBox()).toEqual(place);
  await colour.fill("#efe6d2");
  await expect.poll(cloth).toContain("#efe6d2");
  await tick.check();
  expect(await doc()).toEqual([true, "#F7F4EC"]);
  // kept with the design
  await page.waitForTimeout(1500);
  await page.reload();
  await expect.poll(() => doc().catch(() => null)).toEqual([true, "#F7F4EC"]);
});
