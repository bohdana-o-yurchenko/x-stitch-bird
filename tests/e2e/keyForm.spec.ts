import { expect, test, type Page } from "@playwright/test";
import { cellPoint, editorState, localRecords, openEditor, addToKey, addFloss, count } from "./helpers";

// The key form: every kind of entry, and special stitches from it.

test.beforeEach(async ({ page }) => openEditor(page));

const colour = async (page: Page, code: string) => {
  await page.getByPlaceholder("Search DMC colours").fill(code);
  await page.locator(`[data-id='dmc:${code}']`).click();
};
const lastEntry = (page: Page) => editorState<Record<string, unknown>>(page, "(ed) => JSON.parse(JSON.stringify(ed.doc.key.at(-1)))");

test("special stitches (SPEC §15.58, §15.65): Special › slides in the picker — Smyrna picked, placed turned, a placed one changed only to one its size; one's own drawn from the picker and kept for every pattern", async ({ page }) => {
  const placed = () => editorState<{ x: number; y: number; w: number; h: number; def: string }[]>(page, "(ed) => ed.doc.layers.specials.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h, def: s.def }))");
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  const form = page.getByTestId("key-form");
  // not used in this pattern: no Special tab at all
  await expect(form.locator("[data-kind='special']")).toHaveCount(0);
  await form.getByRole("button", { name: "Cancel" }).click();
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  // Special ›, the last tab: the picker slides in over the form; Back leaves it as it was
  await form.locator("[data-kind='special']").click();
  const picker = form.getByTestId("special-picker");
  await picker.getByTestId("special-back").click();
  await expect(form.getByTestId("entry-type").getByRole("radio", { name: "Cross stitch" })).toHaveAttribute("aria-checked", "true");
  await form.locator("[data-kind='special']").click();
  await picker.locator("[data-special='smyrna2']").click();
  await expect(picker).toHaveCount(0);
  // a special stitch: the selector two ways — ‹ Other kinds, Special stitches › — and the stitch a card of its own
  await expect(form.getByTestId("entry-type")).toHaveCount(0);
  await expect(form.getByTestId("special-nav")).toContainText("Other kinds");
  await expect(form.getByTestId("special-now")).toContainText("2 × 2 cells");
  await form.getByTestId("other-kinds").click();
  await expect(form.getByTestId("special-now")).toHaveCount(0);
  await expect(form.getByTestId("entry-type").getByRole("radio", { name: "Cross stitch" })).toHaveAttribute("aria-checked", "true");
  await form.locator("[data-kind='special']").click();
  await picker.locator("[data-special='smyrna2']").click();
  await page.getByPlaceholder("Search DMC colours").fill("321");
  await page.locator("[data-id='dmc:321']").click();
  await expect(form.getByTestId("key-preview")).toContainText("Smyrna cross over 4 cells");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  // brush sizes give way to turning
  await expect(page.getByTestId("special-turn")).toBeVisible();
  const d = await cellPoint(page, 3, 3);
  await page.mouse.click(d.x, d.y);
  expect(await placed()).toEqual([{ x: 3, y: 3, w: 2, h: 2, def: "smyrna2" }]);
  await expect(page.getByTestId("totals")).toContainText("1 special stitches");
  // on the chart: the other kinds greyed; another special stitch only of its size
  await editorState(page, "(ed) => (ed.openKeyForm(ed.doc.layers.specials[0].k), 0)");
  await expect(form.getByTestId("other-kinds")).toHaveAttribute("aria-disabled", "true");
  await form.getByTestId("special-open").click();
  await expect(picker.getByTestId("special-nav")).toContainText("Special stitches");
  await expect(picker.locator("[data-special='smyrna1']")).toHaveAttribute("aria-disabled", "true");
  await expect(picker.locator("[data-special='rhodes']")).not.toHaveAttribute("aria-disabled", "true");
  await picker.getByTestId("special-back").click();
  await form.getByRole("button", { name: "Cancel" }).click();
  await page.keyboard.press("ControlOrMeta+z");
  expect(await placed()).toHaveLength(0);

  // one's own: drawn from the key form's More… — a 1×2 bar — then placed turned a quarter
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  await form.locator("[data-kind='special']").click();
  await picker.getByTestId("special-draw").click();
  const editor = page.getByTestId("special-editor");
  await editor.getByTestId("special-w").fill("1");
  await editor.getByTestId("special-w").press("Tab");
  await editor.getByTestId("special-h").fill("2");
  await editor.getByTestId("special-h").press("Tab");
  await editor.getByTestId("special-name").fill("Bar");
  const area = (await editor.getByTestId("special-area").boundingBox())!;
  // the block sits 16 px in from the area's edges: top middle to bottom middle
  await page.mouse.move(area.x + area.width / 2, area.y + 16);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width / 2, area.y + area.height - 16, { steps: 5 });
  await page.mouse.up();
  await expect(editor.getByTestId("special-line")).toHaveCount(1);
  await expect(editor.getByTestId("special-list")).toContainText("up 1 → down 2");
  await editor.getByTestId("special-save").click();
  await expect(editor).toHaveCount(0);
  await expect(picker).toHaveCount(0);
  await expect(form.getByTestId("special-now")).toContainText("Bar");
  await expect(form.getByTestId("key-preview")).toContainText("Bar");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await page.keyboard.press("r");
  const e = await cellPoint(page, 5, 5);
  await page.mouse.click(e.x, e.y);
  const mine = (await placed())[0]!;
  expect(mine).toMatchObject({ w: 2, h: 1 });
  expect(mine.def).toMatch(/^own:/);
  // kept in this browser for other patterns
  await expect.poll(async () => (await localRecords<{ name: string }>(page, "special")).map((d) => d.name)).toEqual(["Bar"]);
});

test("an entry on the chart changes kind only within its placing: a cross becomes a bead in place; knot and backstitch are greyed (SPEC §15.61)", async ({ page }) => {
  await addFloss(page, "321");
  const k = await count(page, "ed.state.activeEntry");
  const d = await cellPoint(page, 4, 4);
  await page.mouse.click(d.x, d.y);
  expect(await count(page, "ed.doc.layers.stitches[4 * ed.doc.w + 4]")).toBe(k);
  await editorState(page, `(ed) => (ed.commands.run("key.edit", ${k}), 0)`);
  const form = page.getByTestId("key-form");
  await expect(form.locator("[data-kind='knot']")).toHaveAttribute("aria-disabled", "true");
  await expect(form.locator("[data-kind='back']")).toHaveAttribute("aria-disabled", "true");
  await expect(form.locator("[data-kind='bead']")).not.toHaveAttribute("aria-disabled", "true");
  await form.locator("[data-kind='bead']").click();
  await page.locator("[data-id='bead:00557']").first().click();
  await form.getByRole("button", { name: "Save changes", exact: true }).click();
  await expect(form).toHaveCount(0);
  expect(await count(page, "ed.doc.layers.stitches[4 * ed.doc.w + 4]")).toBe(0);
  expect(await count(page, "ed.doc.layers.beads[4 * ed.doc.w + 4]")).toBe(k);
});

test("key form: every kind changes what the form asks", async ({ page }) => {
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
  const form = await addToKey(page);
  const kind = (id: string) => form.locator(`[data-kind='${id}']`);
  const ways = form.getByTestId("stitch-type").getByRole("radio");
  await colour(page, "666");
  await expect(ways).toHaveCount(3);
  await kind("back").click();
  await expect(form.getByTestId("line-ink")).toBeVisible();
  await expect(form.getByTestId("symbol-draw")).toHaveCount(0);
  await expect(ways).toHaveCount(0);
  await kind("bead").click();
  await expect(form.getByTestId("bead-placement")).toBeVisible();
  await expect(form.getByTestId("colour-line")).toContainText("Beads");
  await expect(form.getByTestId("line-ink")).toHaveCount(0);
  await kind("combo").click();
  await expect(ways).toHaveCount(4);
  await expect(form.getByTestId("colour-line")).toHaveCount(2);
  await kind("knot").click();
  await expect(form.getByLabel("Wraps")).toBeVisible();
  await expect(form.getByTestId("colour-line")).toHaveCount(1);
  await kind("thread").click();
  await expect(ways).toHaveCount(3);
  await expect(form.getByTestId("symbol-draw")).toBeVisible();
  await kind("special").click();
  await expect(form.getByTestId("special-picker")).toBeVisible();
  await form.getByTestId("special-back").click();
  await page.keyboard.press("Escape");
});

test("key form: a blend of two threads with their strands", async ({ page }) => {
  const form = await addToKey(page);
  await form.getByRole("button", { name: "Blend" }).click();
  await colour(page, "666");
  await colour(page, "310");
  await expect(form.getByTestId("colour-line")).toHaveText([/666/, /310/]);
  await form.getByTestId("colour-line").first().getByLabel("Strands").selectOption("2");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  const e = await lastEntry(page);
  expect(e.t).toBe("thread");
  expect(e.src).toMatch(/^blend:/);
  await expect(page.locator("[data-entry]").filter({ hasText: "666" })).toHaveCount(1);
});

test("key form: a bead, and a backstitch with its line and line colour", async ({ page }) => {
  let form = await addToKey(page);
  await form.locator("[data-kind='bead']").click();
  await form.locator("[data-id^='bead:']").first().click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  expect((await lastEntry(page)).t).toBe("bead");
  form = await addToKey(page);
  await form.locator("[data-kind='back']").click();
  await colour(page, "666");
  await form.getByTestId("line-ink").getByRole("combobox").selectOption("red");
  const style = form.getByTestId("symbol-quick").locator("button").nth(1);
  const sym = await style.getAttribute("data-sym");
  await style.click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  const e = await lastEntry(page);
  expect(e).toMatchObject({ t: "back", src: "dmc:666", sym });
  expect(e.ink).toMatch(/^#/);
});

test("key form: a special stitch, then changed to another", async ({ page }) => {
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
  const form = await addToKey(page);
  await form.locator("[data-kind='special']").click();
  await form.getByTestId("special-picker").locator("[data-special='uprightCross']").click();
  await colour(page, "666");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  expect(await lastEntry(page)).toMatchObject({ t: "special", special: "uprightCross" });
  const row = page.locator("[data-entry]").filter({ hasText: "Upright cross" });
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).click();
  await form.getByTestId("special-open").click();
  await form.getByTestId("special-picker").locator("[data-special='algerianEye']").click();
  await form.getByRole("button", { name: "Save changes" }).click();
  await expect(form).toHaveCount(0);
  expect(await lastEntry(page)).toMatchObject({ t: "special", special: "algerianEye" });
});
