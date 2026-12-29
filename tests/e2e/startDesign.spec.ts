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
