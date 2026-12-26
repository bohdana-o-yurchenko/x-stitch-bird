import { expect, test, type Page } from "@playwright/test";
import { fileAction, openEditor } from "./helpers";

// The key form's colour picker and blend finder (docs/refactor-plan.md, task 4.1).

async function addToKey(page: Page) {
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  const form = page.getByTestId("key-form");
  await expect(form).toBeVisible();
  return form;
}
const colours = (page: Page) => page.getByTestId("key-form").getByRole("listbox").getByRole("option");

test.describe("the editor's pickers", () => {
  test.beforeEach(async ({ page }) => openEditor(page));

  test("key form: a tab per brand, DMC's series, sorted by number or by colour", async ({ page }) => {
    const form = await addToKey(page);
    const tabs = form.getByTestId("brand-tabs");
    await tabs.getByRole("tab", { name: "Anchor" }).click();
    await expect(colours(page).first()).toHaveAttribute("data-id", /^anchor:/);
    await tabs.getByRole("tab", { name: "DMC" }).click();
    await expect(colours(page).first()).toHaveAttribute("data-id", "dmc:B5200");
    const all = await colours(page).count();
    const series = form.getByRole("combobox", { name: "All series" });
    const value = await series.locator("option").nth(2).getAttribute("value");
    await series.selectOption(value!);
    const some = await colours(page).count();
    expect(some).toBeGreaterThan(0);
    expect(some).toBeLessThan(all);
    await series.selectOption("all");
    const first = () => colours(page).first().getAttribute("data-id");
    await form.getByRole("button", { name: "By number" }).click();
    await expect.poll(first).not.toBe("dmc:B5200");
    await form.getByRole("button", { name: "By colour" }).click();
    await expect.poll(first).toBe("dmc:B5200");
  });

  test("key form: Enter picks the exact code, else the first match", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByTestId("brand-tabs").getByRole("tab", { name: "DMC" }).click();
    const search = form.getByPlaceholder("Search DMC colours");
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
    await form.getByTestId("brand-tabs").getByRole("tab", { name: "DMC" }).click();
    await form.getByPlaceholder("Search DMC colours").fill("666");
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
    await fileAction(page, "New", "Blank pattern…");
    const dialog = page.getByRole("dialog");
    await dialog.getByTestId("uses-threads-mode").locator("[data-mode='organizer']").click();
    await dialog.getByRole("button", { name: "Create" }).click();
    const form = await addToKey(page);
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

  test("blend finder: a suggestion picked fills the two floss lines", async ({ page }) => {
    const form = await addToKey(page);
    await form.getByRole("button", { name: "Blend" }).click();
    await form.getByText("Find a blend for a colour:").click();
    await form.getByRole("button", { name: "Find", exact: true }).click();
    const found = form.getByRole("button", { name: /ΔE/ }).first();
    await expect(found).toBeVisible({ timeout: 15_000 });
    const [a, b] = (await found.locator("b").textContent())!.split(" + ");
    await found.click();
    await expect(form.getByTestId("colour-line")).toHaveText([new RegExp(a!), new RegExp(b!)]);
  });
});
