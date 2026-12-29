import { expect, test, type Page } from "@playwright/test";
import { editorState, fileAction, openEditor, pickBrand, choose, withOptions } from "./helpers";

// The key form's colour picker (docs/refactor-plan.md, task 4.1).

async function addToKey(page: Page) {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await expect(form).toBeVisible();
  return form;
}
const colours = (page: Page) => page.getByTestId("key-form").getByRole("listbox").getByRole("option");

test.describe("the editor's pickers", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("key form: the brand beside the search, DMC's series, sorted by number or by colour", async ({ page }) => {
    const form = await addToKey(page);
    await expect(form.getByTestId("brand-button")).toContainText("DMC");
    await pickBrand(page, "Anchor");
    await expect(colours(page).first()).toHaveAttribute("data-id", /^anchor:/);
    await pickBrand(page, "DMC");
    await expect(colours(page).first()).toHaveAttribute("data-id", "dmc:B5200");
    const all = await colours(page).count();
    const series = form.getByRole("combobox", { name: "All series" });
    // Esc closes the list, not the form
    await series.click();
    await expect(series).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(series).toHaveAttribute("aria-expanded", "false");
    await expect(form).toBeVisible();
    let third = "";
    await withOptions(series, async (all) => void (third = (await all.nth(2).textContent())!));
    await choose(series, { label: third });
    const some = await colours(page).count();
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(all);
    await choose(series, "all");
    const first = () => colours(page).first().getAttribute("data-id");
    await form.getByRole("button", { name: "By number" }).click();
    await expect.poll(first).not.toBe("dmc:B5200");
    await form.getByRole("button", { name: "By colour" }).click();
    await expect.poll(first).toBe("dmc:B5200");
  });

  test("key form: Enter picks the exact code, else the first match", async ({ page }) => {
    const form = await addToKey(page);
    const search = form.getByRole("searchbox", { name: "Search DMC colours" });
    // by colour, 31 isn't the first of what "31" matches — Enter still takes its own code
    await form.getByRole("button", { name: "By number" }).click();
    await search.fill("31");
    await expect(colours(page).first()).not.toHaveAttribute("data-id", "dmc:31");
    await search.press("Enter");
    await expect(page.getByTestId("key-preview")).toContainText(/DMC 31\D/);
    await expect(search).toHaveValue("");
    // no code "99": the first shown
    await search.fill("99");
    const id = (await colours(page).first().getAttribute("data-id"))!;
    await search.press("Enter");
    await expect(page.getByTestId("key-preview")).toContainText(`DMC ${id.slice(4)}`);
  });

  test("key form: a catalogue colour copied as one's own keeps its name and colour", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByRole("searchbox", { name: "Search DMC colours" }).fill("666");
    await page.locator("[data-id='dmc:666']").hover();
    await page.getByRole("button", { name: "Duplicate 666" }).click();
    const tf = page.getByTestId("thread-form");
    await expect(tf.getByLabel("Name")).toHaveValue(/Red/);
    await expect(tf.getByLabel("Code")).toHaveValue("");
    await tf.getByLabel("Code").fill("666x");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toHaveCount(0);
    await expect(page.getByTestId("key-preview")).toContainText("666x");
  });

  test("key form: the numbered organizer asks for its first number at once, then offers the next", async ({ page }) => {
    await fileAction(page, "New", "Blank design…");
    const dialog = page.getByRole("dialog");
    await choose(dialog.getByTestId("uses-threads-mode"), "organizer");
    await dialog.getByRole("button", { name: "Create" }).click();
    const form = await addToKey(page);
    // the organizer is always alone: no brand, only its search and + Number
    await expect(form.getByTestId("brand-button")).toHaveCount(0);
    const tf = page.getByTestId("thread-form");
    await expect(tf.getByLabel("Number")).toHaveValue("1");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toHaveCount(0);
    await form.getByRole("button", { name: "Add a number" }).click();
    await expect(tf.getByLabel("Number")).toHaveValue("2");
    await tf.getByLabel("Number").fill("1");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(tf).toContainText("This number is already in the organizer.");
  });

  test("key form: the search is first in its row and has the focus on opening, for another kind and for another thread", async ({ page }) => {
    const form = await addToKey(page), search = form.getByRole("searchbox");
    await expect(search).toBeFocused();
    expect((await search.boundingBox())!.x).toBeLessThan((await form.getByTestId("brand-button").boundingBox())!.x);
    await form.locator("[data-kind='bead']").click();
    await expect(search).toBeFocused();
    await form.locator("[data-kind='combo']").click();
    await expect(search).toBeFocused();
    await form.getByTestId("colour-line").nth(1).click();
    await expect(search).toBeFocused();
    await expect(search).toHaveAttribute("placeholder", "Search");
  });

  test("key form: with one brand there is only the search, which names it; no own thread beside it, but Duplicate stays", async ({ page }) => {
    // a blank design: the demo's key has a Kreinik thread
    await fileAction(page, "New", "Blank design…");
    await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
    await editorState(page, `(ed) => (ed.commands.run("pattern.setMaterials", { brands: ["DMC"], onlyBrand: true, beadBrands: ["Mill Hill"], onlyBeadBrand: true, noBeads: false }), 0)`);
    const form = await addToKey(page), search = form.getByRole("searchbox");
    const own = form.getByRole("button", { name: /^\+ Custom/ });
    await expect(search).toHaveAttribute("placeholder", "Search DMC colours");
    await expect(form.getByTestId("brand-button")).toHaveCount(0);
    await expect(own).toHaveCount(0);
    await search.fill("zzzz");
    await expect(form).toContainText("Nothing matches.");
    await expect(own).toHaveCount(0);
    await search.fill("666");
    await form.locator("[data-id='dmc:666']").hover();
    await form.getByRole("button", { name: "Duplicate 666" }).click();
    const tf = page.getByTestId("thread-form");
    await expect(tf.getByTestId("fixed-brand")).toHaveText("DMC");
    await tf.getByLabel("Code").fill("666x");
    await tf.getByRole("button", { name: "Add" }).click();
    await expect(page.getByTestId("key-preview")).toContainText("DMC 666x");
    await form.locator("[data-kind='bead']").click();
    await expect(search).toHaveAttribute("placeholder", "Search Mill Hill beads");
    await expect(own).toHaveCount(0);
  });

  test("key form: nothing found offers one's own thread; its form takes the whole of the key form, with a way back", async ({ page }) => {
    const form = await addToKey(page), search = form.getByRole("searchbox");
    await search.fill("zzzz");
    await expect(form).toContainText("Nothing matches.");
    await form.getByRole("button", { name: "Custom thread", exact: true }).click();
    await expect(page.getByTestId("thread-form")).toBeVisible();
    await expect(form.getByTestId("entry-type")).toBeHidden();
    await expect(form.getByTestId("colour-line")).toBeHidden();
    await form.getByTestId("own-back").click();
    await expect(page.getByTestId("thread-form")).toHaveCount(0);
    await expect(form.getByTestId("entry-type")).toBeVisible();
  });

  test("key form: one's own thread has its #hex to type, says the missing number under the number, and shows what it will be", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByRole("button", { name: "+ Custom thread", exact: true }).click();
    const tf = page.getByTestId("thread-form");
    await tf.getByRole("button", { name: "Add", exact: true }).click();
    await expect(tf.getByLabel("Code")).toHaveAccessibleDescription("Enter the code.");
    await tf.getByLabel("Code").fill("2335");
    await tf.getByLabel("Name").fill("Raspberry");
    // typed: with the # or without, taken once it is a whole colour
    await tf.getByRole("textbox", { name: "#hex" }).fill("9c3a55");
    await expect(tf.locator("input[type='color']")).toHaveValue("#9c3a55");
    await expect(tf.getByTestId("own-preview")).toContainText("DMC 2335");
    await expect(tf.getByTestId("own-preview")).toContainText("Raspberry");
    await tf.getByRole("button", { name: "Add", exact: true }).click();
    await expect(tf).toHaveCount(0);
    expect(await editorState<string>(page, "(ed) => Object.values(ed.doc.customs).find((c) => c.code === '2335').hex")).toBe("#9C3A55");
  });

  test("key form: all symbols and all lines open above their row; a press picks and closes", async ({ page }) => {
    const form = await addToKey(page), row = form.getByTestId("symbol-quick"), pop = page.locator("[data-symbol-pop]");
    for (const [kind, sym] of [["thread", "sym:club"], ["back", "line:dotted"]] as const) {
      await form.locator(`[data-kind='${kind}']`).click();
      await expect(row.locator("[data-sym]")).toHaveCount(3);
      await form.getByTestId("symbol-button").click();
      await expect.poll(async () => (await pop.boundingBox())!.y + (await pop.boundingBox())!.height).toBeLessThanOrEqual((await row.boundingBox())!.y);
      // Escape closes the pop-up only, not the form under it
      await page.keyboard.press("Escape");
      await expect(pop).toHaveCount(0);
      await form.getByTestId("symbol-button").click();
      if (kind === "thread") await pop.getByRole("tab", { name: "Decorative" }).click();
      await pop.locator(`[data-sym='${sym}']`).click();
      await expect(pop).toHaveCount(0);
      await expect(row.locator("[data-sym]").first()).toHaveAttribute("data-sym", sym);
      await expect(row.locator("[data-sym]").first()).toHaveAttribute("aria-pressed", "true");
    }
  });
});
