import { readFileSync } from "node:fs";
import { expect, test, type FileChooser, type Page } from "@playwright/test";
import { cellPoint, editorState, exportAction, fileAction, fixture, fixtureDataUrl, openEditor, pretendSignedIn, saveFile } from "./helpers";

/*
 * The editor's dialogs, each opened from its menu, button or command and taken to its end (docs/refactor-plan.md 6.1):
 * what they show and what they leave behind.
 */

test.beforeEach(async ({ page }) => openEditor(page));

const num = (page: Page, expr: string) => editorState<number>(page, `(ed) => ${expr}`);
const size = (page: Page) => editorState<string>(page, "(ed) => `${ed.doc.w}×${ed.doc.h}`");
const stitched = (page: Page) => num(page, "ed.doc.layers.stitches.filter(Boolean).length");

/** Pattern ▾ ▸ From a … file: the file picked. */
async function pick(page: Page, path: string[], file: Parameters<FileChooser["setFiles"]>[0]) {
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, ...path);
  await (await chooser).setFiles(file);
}

const addToKey = async (page: Page) => {
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  return page.getByTestId("key-form");
};
const colour = async (page: Page, code: string) => {
  await page.getByPlaceholder("Search DMC colours").fill(code);
  await page.locator(`[data-id='dmc:${code}']`).click();
};
const lastEntry = (page: Page) => editorState<Record<string, unknown>>(page, "(ed) => JSON.parse(JSON.stringify(ed.doc.key.at(-1)))");

test("Replace with a long key: searched, counted, summed up, replaced", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Replace key…" }).click();
  const dialog = page.getByRole("dialog", { name: "Replace key in selection" });
  const from = page.getByTestId("replace-from"), to = page.getByTestId("replace-to"), summary = page.getByTestId("replace-summary");
  await expect(summary).toContainText("pick what it becomes");
  const all = await from.getByRole("option").count();
  expect(all).toBeGreaterThanOrEqual(8);
  await from.getByRole("searchbox").fill("798");
  await expect(from.getByRole("option")).toHaveCount(1);
  await expect(from.getByRole("option")).toContainText(/\d+\s*stitch/);
  // Escape empties the search first, the dialog stays
  await from.getByRole("searchbox").press("Escape");
  await expect(from.getByRole("option")).toHaveCount(all);
  await from.getByRole("searchbox").fill("798");
  await from.getByRole("searchbox").press("Enter");
  await from.getByRole("option").click();
  const source = Number(await from.getByRole("option").getAttribute("data-entry"));
  await expect(summary).toContainText("DMC 798");
  const target = to.getByRole("option").first();
  const key = Number(await target.getAttribute("data-entry"));
  await target.click();
  await expect(summary).not.toContainText("pick what it becomes");
  await dialog.getByRole("button", { name: "Replace", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(await num(page, `ed.selection.keyCounts().get(${source}) ?? 0`)).toBe(0);
  expect(await num(page, `ed.selection.keyCounts().get(${key}) ?? 0`)).toBeGreaterThan(0);
});

test("Delete entry names it and how often it's stitched; its stitches go with it", async ({ page }) => {
  const row = page.locator("[data-entry]").filter({ hasText: "DMC 798" });
  const before = await stitched(page);
  await row.hover();
  await row.getByRole("button", { name: "Delete entry" }).click();
  const dialog = page.getByRole("dialog", { name: "Delete DMC 798 from the key?" });
  await expect(dialog).toContainText("on the chart 210 times");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  expect(await stitched(page)).toBeLessThan(before);
});

test("Resize: the size typed, held to what's allowed, from the top-left corner", async ({ page }) => {
  const before = await stitched(page);
  await page.getByTestId("rail-grid").click();
  await page.getByRole("button", { name: /^Resize/ }).click();
  const dialog = page.getByRole("dialog", { name: "Resize grid" });
  const width = dialog.getByLabel("Width (stitches)");
  await width.fill("100000");
  await width.blur();
  await expect(width).toHaveValue("1000");
  await width.fill("70");
  await dialog.getByLabel("Height (stitches)").fill("80");
  await dialog.getByLabel("Anchor").selectOption("topLeft");
  await dialog.getByRole("button", { name: "Resize", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(await size(page)).toBe("70×80");
  expect(await stitched(page)).toBe(before);
});

test("Extend: empty rows and columns added on the sides asked for", async ({ page }) => {
  const w = await num(page, "ed.doc.w"), h = await num(page, "ed.doc.h"), before = await stitched(page);
  await page.getByTestId("rail-grid").click();
  await page.getByRole("button", { name: /^Extend/ }).click();
  const dialog = page.getByRole("dialog", { name: "Extend canvas" });
  await dialog.getByLabel("Left").fill("3");
  await dialog.getByLabel("Top").fill("2");
  await dialog.getByLabel("Bottom").fill("-5");
  await dialog.getByRole("button", { name: "Extend", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(await size(page)).toBe(`${w + 3}×${h + 2}`);
  expect(await stitched(page)).toBe(before);
});

test("Go to cell: a cell that isn't on the chart is said; a good one is centred with Enter", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+g");
  const dialog = page.getByRole("dialog", { name: "Go to cell" });
  const field = dialog.getByRole("textbox");
  await expect(field).toBeFocused();
  await field.fill("999, 999");
  await dialog.getByRole("button", { name: "Go", exact: true }).click();
  await expect(dialog).toContainText("That cell isn’t on the chart");
  const before = await editorState<string>(page, "(ed) => JSON.stringify(ed.state.viewport)");
  await field.fill("12, 40");
  await expect(dialog).toContainText("Column, row");
  await field.press("Enter");
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => editorState<string>(page, "(ed) => JSON.stringify(ed.state.viewport)")).not.toBe(before);
});

test("Mirror from centre: told the other half is stitched, then mirrored", async ({ page }) => {
  const lopsided = () => num(page, "[...ed.doc.layers.stitches].filter((v, i) => !!v !== !!ed.doc.layers.stitches[i - (i % ed.doc.w) + ed.doc.w - 1 - (i % ed.doc.w)]).length");
  expect(await lopsided()).toBeGreaterThan(0);
  await page.getByRole("button", { name: /^Transform/ }).click();
  await page.getByRole("menuitem", { name: "Mirror from centre…" }).click();
  const dialog = page.getByRole("dialog", { name: "Mirror from centre" });
  await expect(dialog.getByRole("radio")).toHaveCount(5);
  await expect(dialog).toContainText("The other half already has stitches.");
  await dialog.getByRole("radio", { name: "Right half → left" }).check();
  await dialog.getByRole("radio", { name: "Left half → right" }).check();
  await dialog.getByRole("button", { name: "Mirror", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  expect(await lopsided()).toBe(0);
});

test("a dropped picture is asked about: three ways for a picture, two for a PDF; behind the chart goes on to straighten it", async ({ page }) => {
  const drop = (name: string, type: string, url: string) =>
    page.evaluate(async ([n, t, u]) => {
      const blob = await (await fetch(u!)).blob();
      await (window.__xbird!.commands.run as (c: string, a: unknown) => Promise<unknown>)("file.drop", [new File([blob], n!, { type: t })]);
    }, [name, type, url] as const);
  const dialog = page.getByRole("dialog", { name: "What should this picture be?" });
  await drop("chart.pdf", "application/pdf", "data:application/pdf;base64,JVBERi0=");
  await expect(dialog).toContainText("chart.pdf");
  await expect(dialog.getByTestId("drop-choices").getByRole("button")).toHaveCount(2);
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  await drop("bird.png", "image/png", fixtureDataUrl("underlay.png"));
  await expect(dialog.getByTestId("drop-choices").getByRole("button")).toHaveCount(3);
  await dialog.getByTestId("drop-behind").click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByTestId("straighten")).toBeVisible();
});

test("a file of a pattern one already has: given up, then replaced by it", async ({ page }, info) => {
  await pretendSignedIn(page);
  const draw = async (x: number) => {
    const at = await cellPoint(page, x, 2);
    await page.mouse.click(at.x, at.y);
    await page.keyboard.press("ControlOrMeta+s");
    await page.waitForTimeout(100);
  };
  await draw(2);
  const first = await stitched(page);
  const download = page.waitForEvent("download");
  await saveFile(page, "xbird");
  const file = info.outputPath("mine.xbird");
  await (await download).saveAs(file);
  await draw(3);
  expect(await stitched(page)).toBe(first + 1);
  const dialog = page.getByRole("dialog", { name: "You already have this pattern" });
  await pick(page, ["Open .xbird work file…"], file);
  await expect(dialog.getByTestId("same-pattern")).toContainText("older version");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await stitched(page)).toBe(first + 1);
  await pick(page, ["Open .xbird work file…"], file);
  await dialog.getByRole("button", { name: "Replace mine" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stitched(page)).toBe(first);
});

test("an .oxs with a colour no brand has: given up, then kept in the numbered organizer", async ({ page }) => {
  const oxs = `<?xml version="1.0"?><chart><properties oxsversion="1.0" software="Other" chartwidth="10" chartheight="8" charttitle="Pearl"/><palette><palette_item index="0" number="cloth" name="cloth" color="FFFFE0"/><palette_item index="1" number="K-7" name="Pearl" color="EEEEEE"/></palette><fullstitches><stitch x="0" y="0" palindex="1"/></fullstitches></chart>`;
  const file = { name: "pearl.oxs", mimeType: "text/xml", buffer: Buffer.from(oxs) };
  const open = () => pick(page, ["New", "From an .oxs or .xsd file…"], file);
  const dialog = page.getByRole("dialog", { name: "Colours not in any brand here" });
  await open();
  await expect(dialog.getByTestId("unmatched-colours")).toContainText("1 colour in this file matches no thread or bead brand here.");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(await size(page)).not.toBe("10×8");
  await open();
  await dialog.getByRole("button", { name: "Numbered organizer" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => size(page)).toBe("10×8");
  await expect(page.locator("[data-entry]")).toContainText("K-7");
});

test("Print: a preset, a chart added and removed, paged through, downloaded with the pages counted", async ({ page }) => {
  await exportAction(page, "PDF chart to print");
  const dialog = page.getByRole("dialog", { name: "Print" }), list = dialog.getByTestId("print-charts").getByRole("listitem");
  const preview = dialog.getByTestId("print-preview");
  await expect(preview).toBeVisible();
  await dialog.getByRole("button", { name: "Black & white" }).click();
  await expect(list).toHaveCount(2);
  await dialog.getByRole("button", { name: "Add chart" }).click();
  await expect(list).toHaveCount(3);
  await list.nth(2).getByRole("button", { name: "Move up" }).click();
  await expect(list.nth(1)).toContainText("Contrast");
  await list.nth(1).getByRole("button", { name: "Duplicate" }).click();
  await expect(list).toHaveCount(4);
  await list.nth(2).getByRole("button", { name: "Remove chart" }).click();
  await list.nth(1).getByRole("button", { name: "Remove chart" }).click();
  await expect(list).toHaveCount(2);
  await expect(dialog.getByTestId("print-pages")).toHaveText(/\d+ pages/);
  const counted = async () => Number((await dialog.getByTestId("print-pages").textContent())!.match(/\d+/)![0]);
  await page.waitForTimeout(600);
  const total = await counted();
  await expect(dialog.getByRole("button", { name: "Previous page" })).toBeDisabled();
  const shown = await preview.getAttribute("src");
  await dialog.getByRole("button", { name: "Next page" }).click();
  await expect(preview).toHaveAttribute("alt", `page 2 of ${total}`);
  await expect.poll(() => preview.getAttribute("src")).not.toBe(shown);
  // a chart opened: the preview goes to its first page
  await list.nth(1).locator("button[aria-expanded]").click();
  await expect(preview).not.toHaveAttribute("alt", `page 2 of ${total}`);
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download PDF" }).click();
  const pdf = readFileSync((await (await download).path())!).toString("latin1");
  expect(pdf.match(/\/Type \/Page /g)).toHaveLength(total);
  await expect(dialog).toBeHidden();
});

/** The straighten dialog over the small photo (40 × 20), and where its pixels are on the screen. */
async function straighten(page: Page) {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles(fixture("underlay.png"));
  const dialog = page.getByTestId("straighten"), canvas = page.getByTestId("straighten-canvas");
  await expect(dialog.getByRole("button", { name: "Straighten", exact: true })).toBeEnabled();
  const at = async (x: number, y: number) => {
    const r = (await canvas.boundingBox())!;
    const k = Math.min((r.width - 56) / 40, (r.height - 56) / 20);
    return { x: r.x + (r.width - 40 * k) / 2 + x * k, y: r.y + (r.height - 20 * k) / 2 + y * k };
  };
  const drag = async (a: [number, number], b: [number, number]) => {
    const from = await at(...a), to = await at(...b);
    await page.mouse.move(from.x, from.y);
    await page.mouse.down();
    await page.mouse.move(to.x, to.y, { steps: 4 });
    await page.mouse.up();
  };
  return { dialog, drag };
}
/** The default corners of a 40 × 20 photo: 8 % in from each side. */
const TL: [number, number] = [3.2, 1.6], BR: [number, number] = [36.8, 18.4];

test("Straighten: a corner dragged, then nudged with the arrow keys, is what the picture is straightened by", async ({ page }) => {
  const { dialog, drag } = await straighten(page);
  await drag(TL, [8, 4]);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowDown");
  await dialog.getByRole("button", { name: "Straighten", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  const corner = await editorState<{ x: number; y: number }>(page, "(ed) => ed.state.underlay.straighten.corners[0]");
  expect(corner.x).toBeCloseTo(9, 0);
  expect(corner.y).toBeCloseTo(14, 0);
});

test("Straighten: crossed corners can't be straightened; Reset puts them back", async ({ page }) => {
  const { dialog, drag } = await straighten(page);
  const apply = dialog.getByRole("button", { name: "Straighten", exact: true });
  await drag(TL, [39, 19]);
  await expect(dialog).toContainText("Corners are crossed");
  await expect(apply).toBeDisabled();
  await dialog.getByRole("button", { name: "Reset corners" }).click();
  await expect(apply).toBeEnabled();
  await expect(dialog).not.toContainText("Corners are crossed");
  await drag(BR, [30, 15]);
  await dialog.getByRole("button", { name: "Use as it is" }).click();
  await expect(dialog).toHaveCount(0);
});

test("image import: size, colours and background say what will be made, then it is made", async ({ page }) => {
  await pick(page, ["New", "From a photo…"], fixture("underlay.png"));
  const dialog = page.getByRole("dialog", { name: "Turn a picture into a pattern" });
  await dialog.getByLabel("Width (stitches)").fill("20");
  await dialog.getByLabel("Max colours").fill("4");
  await expect(dialog.getByText(/^W 20 × H 10 stitches · \d colours/)).toBeVisible();
  await expect(dialog.locator("canvas")).toHaveAttribute("width", "20");
  await dialog.getByLabel("Background").selectOption("s");
  await dialog.locator("label").filter({ hasText: /^Use/ }).locator("select").selectOption("b");
  await dialog.getByRole("checkbox", { name: /reference window/ }).uncheck();
  await dialog.getByRole("button", { name: "Create pattern" }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => size(page)).toBe("20×10");
  expect(await stitched(page)).toBeLessThan(200);
  expect(await num(page, "ed.state.references.length")).toBe(0);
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

test("a stitch of one's own: drawn and saved from the key form, then changed on the Stitches page", async ({ page }) => {
  await editorState(page, `(ed) => (ed.commands.run("specials.setEnabled", true), 0)`);
  const form = await addToKey(page);
  await form.locator("[data-kind='special']").click();
  await form.getByTestId("special-draw").click();
  const editor = page.getByTestId("special-editor");
  await expect(editor.getByTestId("special-save")).toBeDisabled();
  const area = async () => (await editor.getByTestId("special-area").boundingBox())!;
  const click = async (x: number, y: number) => {
    const r = await area();
    await page.mouse.click(r.x + 16 + (x * (r.width - 32)) / 2, r.y + 16 + (y * (r.height - 32)) / 2);
  };
  await click(0, 0);
  await click(2, 2);
  await editor.getByTestId("special-name").fill("Slash");
  await editor.getByTestId("special-save").click();
  await expect(editor).toHaveCount(0);
  await expect(form.getByTestId("special-now")).toContainText("Slash");
  await page.waitForTimeout(500);
  await page.goto("/en/stitches");
  await page.getByTestId("only-mine").locator("input").check();
  await page.getByTestId("stitch-list").getByTestId("stitch-card").click();
  await page.getByTestId("stitch-view").getByRole("button", { name: "Change" }).click();
  await expect(editor.getByTestId("special-name")).toHaveValue("Slash");
  await click(2, 0);
  await click(0, 2);
  await expect(editor.getByTestId("special-line")).toHaveCount(2);
  await editor.getByTestId("special-name").fill("Cross");
  await editor.getByTestId("special-save").click();
  await expect(editor).toHaveCount(0);
  await expect(page.getByTestId("stitch-view")).toContainText("Cross");
  await expect(page.getByTestId("stitch-view").getByTestId("special-line")).toHaveCount(2);
});

test("a key is long from 10 entries, in Replace as in the key: 9 are a plain list in both", async ({ page }) => {
  for (const i of [1, 2, 3, 4]) await editorState(page, `(ed) => (ed.commands.run("key.delete", ${i}), 0)`);
  await expect(page.locator("[data-entry]")).toHaveCount(9);
  await expect(page.getByTestId("key-tools")).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Replace key…" }).click();
  const from = page.getByTestId("replace-from");
  await expect(from.getByRole("option")).toHaveCount(9);
  await expect(from.getByRole("searchbox")).toHaveCount(0);
});
