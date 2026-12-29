import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { editorState, fileAction, fixture, openEditor, exportAction, saveFile, choose, expectChosen } from "./helpers";

// PDF charts read and written, and printing.

test.beforeEach(async ({ page }) => openEditor(page));

/** New ▸ From a PDF chart…, the explanation passed, `name` from the fixtures picked. */
async function readPdfChart(page: Page, name: string) {
  await fileAction(page, "New", "From a PDF chart…");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF…" }).click();
  await (await chooser).setFiles(fixture(name));
}
const readDoc = (page: Page) =>
  editorState<{ name: string; w: number; h: number; count: number; key: string[]; beads: number; lines: number; right: number }>(page,
    "(ed) => ({ name: ed.doc.name, w: ed.doc.w, h: ed.doc.h, count: ed.doc.count, key: ed.doc.key.filter(Boolean).map((e) => `${e.t}:${e.src}`).sort(), beads: [...ed.doc.layers.beads].filter(Boolean).length, lines: ed.doc.layers.segments.length, right: [...ed.doc.layers.stitches].filter((k, i) => k && i % ed.doc.w >= 28).length })");

test("PDF chart: Next waits while the chart is read again, so the step after is the new reading's", async ({ page }) => {
  await fileAction(page, "New", "From a PDF chart…");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF…" }).click();
  await (await chooser).setFiles(fixture("other-app-chart-messy.pdf"));
  const grids = page.getByTestId("pdf-chart-grids").getByRole("checkbox");
  await expect(grids).toHaveCount(2);
  // reading the chart again takes a while
  await page.evaluate(() => {
    const post = Worker.prototype.postMessage as (this: Worker, message: unknown) => void;
    Worker.prototype.postMessage = function (this: Worker, message: unknown) {
      if ((message as { kind?: string }).kind === "readChart") setTimeout(() => post.call(this, message), 1500);
      else post.call(this, message);
    } as typeof Worker.prototype.postMessage;
  });
  // without the second page there are no faded cells to ask about: the key is next
  await grids.nth(1).uncheck();
  await page.getByRole("dialog").getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByTestId("pdf-chart-key")).toBeVisible();
});

test("exports a PDF for Pattern Keeper after explaining what it can't track", async ({ page }) => {
  await exportAction(page, "PDF for Pattern Keeper");
  // the demo has half crosses, a floss + bead entry, beads, backstitch
  await expect(page.getByTestId("pk-issues").locator("li")).toHaveText([/Half crosses: \d+/, /Floss \+ bead stitches: \d+/, /Beads: \d+/, /Backstitch lines: \d+/]);
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export PDF" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Untitled-pattern-pattern-keeper.pdf");
  const pdf = readFileSync((await file.path())!).toString("latin1");
  expect(pdf.startsWith("%PDF-1.7")).toBe(true);
  expect(pdf.trimEnd().endsWith("%%EOF")).toBe(true);
  // only what Pattern Keeper reads: chart + thread list + notes
  expect(pdf.match(/\/Type \/Page /g)).toHaveLength(3);
  expect(pdf).not.toContain("/Subtype /Image");
  if (process.env.PK_PDF_OUT) await file.saveAs(process.env.PK_PDF_OUT);
});

test("exports a PDF chart to print: the Print dialog previews it, the file has the pages it counted", async ({ page }) => {
  await exportAction(page, "PDF chart to print");
  // the Print dialog: the real pages as a preview, then the file
  const dialog = page.getByRole("dialog", { name: "Print" });
  await expect(dialog.getByTestId("print-preview")).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Full design" })).toHaveAttribute("aria-pressed", "true");
  await expect(dialog.getByTestId("print-charts").getByRole("listitem")).toHaveCount(3);
  const counted = Number((await dialog.getByTestId("print-pages").textContent())!.match(/\d+/)![0]);
  if (process.env.PRINT_SHOT) await dialog.screenshot({ path: process.env.PRINT_SHOT });
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download PDF" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toBe("Untitled-pattern-chart.pdf");
  const pdf = readFileSync((await file.path())!).toString("latin1");
  expect(pdf.startsWith("%PDF-1.7")).toBe(true);
  expect(pdf.match(/\/Type \/Page /g)).toHaveLength(counted);
  // vector, but for the cover's picture of the pattern
  expect(pdf.match(/\/Subtype \/Image/g)).toHaveLength(1);
  await expect(dialog).toBeHidden();
  if (process.env.CHART_PDF_OUT) await file.saveAs(process.env.CHART_PDF_OUT);
});

test("Print dialog: presets fill the chart list; a chart's own settings; the choice is remembered", async ({ page }) => {
  await exportAction(page, "PDF chart to print");
  const dialog = page.getByRole("dialog", { name: "Print" }), list = dialog.getByTestId("print-charts").getByRole("listitem");
  await expect(dialog.getByTestId("print-preview")).toBeVisible();
  // black and white: the crosses alone, then with the backstitch
  await dialog.getByRole("button", { name: "Black & white" }).click();
  await expect(list).toHaveCount(2);
  await expect(list.nth(0)).toContainText("Black and white chart");
  // For me: one chart, opened; a bigger cell makes it Custom and changes the pages
  await dialog.getByRole("button", { name: "For me" }).click();
  await expect(list).toHaveCount(1);
  const before = await dialog.getByTestId("print-pages").textContent();
  await choose(dialog.getByTestId("print-cell"), "8");
  // changed by hand: no preset is highlighted any more
  await expect(dialog.getByTestId("print-presets").getByRole("button", { pressed: true })).toHaveCount(0);
  await expect(dialog.getByTestId("print-pages")).not.toHaveText(before!);
  // one more chart, in colours, then taken out again
  await dialog.getByRole("button", { name: "Add chart" }).click();
  await expect(list).toHaveCount(2);
  await list.nth(1).getByRole("group", { name: "Crosses" }).getByRole("button", { name: "Colours" }).click();
  await expect(list.nth(1)).toContainText("Colour chart");
  if (process.env.PRINT_SHOT2) await dialog.screenshot({ path: process.env.PRINT_SHOT2 });
  await list.nth(1).getByRole("button", { name: "Remove chart" }).click();
  await expect(list).toHaveCount(1);
  // no pattern info instructions: that box can't be ticked
  await expect(dialog.getByRole("checkbox", { name: /Instructions/ })).toBeDisabled();
  const download = page.waitForEvent("download");
  await dialog.getByRole("button", { name: "Download PDF" }).click();
  await download;
  await exportAction(page, "PDF chart to print");
  await expectChosen(page.getByRole("dialog", { name: "Print" }).getByTestId("print-cell"), "8");
});

test("New ▸ From a PDF chart… says first what it is; this app's PDF comes back as the same pattern, a new one; another PDF can't be read (SPEC §15.46)", async ({ page }) => {
  await exportAction(page, "PDF chart to print");
  const download = page.waitForEvent("download");
  await page.getByRole("dialog", { name: "Print" }).getByRole("button", { name: "Download PDF" }).click();
  const pdf = (await (await download).path())!;
  const content = "(ed) => JSON.stringify({ name: ed.doc.name, key: ed.doc.key, customs: ed.doc.customs, stitches: [...ed.doc.layers.stitches], beads: [...ed.doc.layers.beads], lines: ed.doc.layers.segments })";
  const before = await editorState<string>(page, content), id = await editorState<string>(page, "(ed) => ed.doc.id");
  const intro = page.getByTestId("pdf-pattern-intro");
  const pick = async (file: string) => {
    await fileAction(page, "New", "From a PDF chart…");
    await expect(intro).toContainText("not adding a PDF as a reference");
    await expect(intro).toContainText("A scanned PDF or one made from photos won’t work");
    await expect(intro).toContainText("Autofill");
    const chooser = page.waitForEvent("filechooser");
    await page.getByRole("button", { name: "Choose a PDF…" }).click();
    await (await chooser).setFiles(file);
  };
  await pick(pdf);
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  expect(await editorState<string>(page, "(ed) => ed.doc.id")).not.toBe(id);
  expect(await editorState<string>(page, content)).toBe(before);
  // a PDF of pages without a pattern in it: said, with the way to trace it instead
  await pick(fixture("pages.pdf"));
  const unreadable = page.getByTestId("pdf-unreadable");
  await expect(unreadable).toContainText("“pages.pdf” has no chart this app can read");
  await expect(unreadable).toContainText("Floating photo window");
  await page.getByRole("dialog").getByRole("button", { name: "Close" }).click();
  await expect(unreadable).toHaveCount(0);
});

test("a PDF that can't be read offers the two ways on as rows, as a dropped PDF does: behind the chart, a floating window (ED49)", async ({ page }) => {
  const unreadable = page.getByTestId("pdf-unreadable"), ways = unreadable.getByTestId("unreadable-choices").getByRole("button");
  await readPdfChart(page, "pages.pdf");
  await expect(page.getByRole("dialog", { name: "No design could be read" })).toBeVisible();
  await expect(ways).toHaveText([/^Image behind the chart/, /^Floating photo window/]);
  await ways.nth(0).click();
  await expect(unreadable).toHaveCount(0);
  await expect(page.getByTestId("pdf-pages").getByRole("option")).toHaveCount(3);
  await expect(page.getByRole("button", { name: "Line up page 1" })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await readPdfChart(page, "pages.pdf");
  await ways.nth(1).click();
  await expect(unreadable).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Show page 1" })).toBeVisible();
});

test("a PDF behind the chart whose pages can't be pictured: said in words, a button to each page, the picked one pressed (ED47)", async ({ page }) => {
  await page.evaluate(() => void (HTMLCanvasElement.prototype.toBlob = (done) => done(null)));
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/pages.pdf");
  const dialog = page.getByRole("dialog"), pages = page.getByTestId("pdf-pages");
  await expect(dialog).toContainText("The previews can’t be shown");
  await expect(pages.getByRole("option")).toHaveText(["Page 1", "Page 2", "Page 3"]);
  await pages.getByRole("option", { name: "Page 2" }).click();
  await expect(pages.getByRole("option", { name: "Page 2" })).toHaveAttribute("aria-selected", "true");
  await expect(dialog.getByRole("button", { name: "Line up page 2" })).toBeVisible();
  // one Tab stop: the arrows, Home and End go from page to page
  await page.keyboard.press("ArrowRight");
  await expect(pages.getByRole("option", { name: "Page 3" })).toBeFocused();
  await page.keyboard.press("Space");
  await expect(dialog.getByRole("button", { name: "Line up page 3" })).toBeVisible();
  await page.keyboard.press("Home");
  await expect(pages.getByRole("option", { name: "Page 1" })).toBeFocused();
  await expect(pages.locator('[tabindex="0"]')).toHaveCount(1);
});

test("New ▸ From a PDF chart… reads another app's chart: nothing to settle — \"Pattern read\", then the pattern with the PDF behind it, lined up (SPEC §15.47, §15.48)", async ({ page }) => {
  await readPdfChart(page, "other-app-chart.pdf");
  await expect(page.getByTestId("pdf-chart-summary")).toHaveText("Snowy Owl: W 30 × H 20 stitches, 3 colours, 2 backstitch lines.");
  // always kept: said, not asked — words, no box to tick (ED48)
  await expect(page.getByTestId("pdf-chart-keep")).toHaveText("The PDF goes behind the chart, lined up, and into a floating window. To check the design and its key against it, page by page.");
  await expect(page.getByTestId("pdf-chart-done").getByRole("checkbox")).toHaveCount(0);
  await page.getByRole("button", { name: "Open in the editor" }).click();
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  const doc = await readDoc(page);
  expect(doc).toMatchObject({ name: "Snowy Owl", w: 30, h: 20, count: 16, key: ["back:dmc:321", "bead:bead:00557", "thread:dmc:310", "thread:dmc:3865"], lines: 2 });
  expect(doc.beads).toBeGreaterThan(0);
  // the first page behind the chart over columns 1–16, the second's place kept for when it's shown
  await expect.poll(() => editorState(page, "(ed) => ed.state.underlay && { behind: ed.state.underlay.behind, rect: ed.state.underlay.rect, page: ed.state.underlay.pdf.page, pages: ed.state.underlay.pdf.pages, second: ed.state.underlay.pdf.places['2'].rect }")).toEqual({ behind: true, rect: { x: 0, y: 0, w: 16, h: 20 }, page: 1, pages: 3, second: { x: 14, y: 0, w: 16, h: 20 } });
  await expect.poll(() => editorState(page, "(ed) => !!ed.state.underlayImage")).toBe(true);
  // and in a floating window, on the key's page
  await expect.poll(() => editorState(page, "(ed) => ed.state.references.map((r) => ({ name: r.name, page: r.pdf.page, pages: r.pdf.pages }))")).toEqual([{ name: "other-app-chart", page: 3, pages: 3 }]);
});

test("a chart with things to settle: the grids (not the size stated), faded cells, a thread not read — Open only once all is set (SPEC §15.48)", async ({ page }) => {
  await readPdfChart(page, "other-app-chart-messy.pdf");
  const dialog = page.getByRole("dialog"), next = dialog.getByRole("button", { name: "Next", exact: true });
  // the grids: the PDF says 31 × 20, the grids make 30 × 20; leaving out the second page makes 16 × 20
  await expect(page.getByTestId("pdf-chart-grids")).toContainText("The PDF says W 31 × H 20; the grids make W 30 × H 20.");
  const grids = page.getByTestId("pdf-chart-grids").getByRole("checkbox");
  await expect(grids).toHaveCount(2);
  await grids.nth(1).uncheck();
  await expect(page.getByTestId("pdf-chart-size")).toHaveText("Together they make W 16 × H 20 stitches.");
  await grids.nth(1).check();
  await next.click();
  // faded cells: stitched like the rest this time
  await expect(page.getByTestId("pdf-chart-faded")).toContainText("printed faded");
  await page.getByLabel("Stitch them like the rest").check();
  await next.click();
  // the key: the white thread wasn't read; Next waits for it. The PDF beside it, at that symbol's row of the key
  const key = page.getByTestId("pdf-chart-key");
  await expectChosen(key.getByTestId("pdf-viewer-page"), "2");
  await expect(key.getByTestId("pdf-viewer-mark")).toBeVisible();
  await expect(key.getByTestId("pdf-viewer-zoom")).toHaveText("200%");
  await key.getByRole("tab", { name: "Design" }).click();
  await expect(key.getByTestId("pdf-chart-preview")).toBeVisible();
  await key.getByRole("tab", { name: "PDF" }).click();
  await expect(key.getByTestId("pdf-chart-row")).toHaveCount(3);
  await expect(key.getByTestId("pdf-chart-row").filter({ hasText: "Not read" })).toContainText("Key: Kreinik 032 Pearl");
  await expect(next).toBeDisabled();
  await key.getByPlaceholder("Search colours").fill("3865");
  await page.keyboard.press("Enter");
  await expect(key.getByTestId("pdf-chart-row").filter({ hasText: "Not read" })).toHaveCount(0);
  await expect(key.getByTestId("pdf-chart-row").filter({ hasText: "Winter White" })).toHaveCount(1);
  // Back and on again keeps the choice
  await dialog.getByRole("button", { name: "Back", exact: true }).click();
  await expect(page.getByTestId("pdf-chart-faded")).toBeVisible();
  await next.click();
  await expect(next).toBeEnabled();
  await next.click();
  await dialog.getByRole("button", { name: "Open in the editor" }).click();
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  const doc = await readDoc(page);
  expect(doc).toMatchObject({ w: 30, h: 20, key: ["back:dmc:321", "bead:bead:00557", "thread:dmc:310", "thread:dmc:3865"] });
  // the faded columns stitched
  expect(doc.right).toBeGreaterThan(0);
  await expect.poll(() => editorState(page, "(ed) => [!!ed.state.underlay, ed.state.references.length]")).toEqual([true, 1]);
});

test("the key: the PDF stays where it's put — another symbol picked, the Chart tab and back — and the window doesn't move as rows open (SPEC §15.48)", async ({ page }) => {
  await readPdfChart(page, "other-app-chart-messy.pdf");
  const dialog = page.getByRole("dialog"), next = dialog.getByRole("button", { name: "Next", exact: true });
  await next.click();
  await next.click();
  const key = page.getByTestId("pdf-chart-key"), viewer = key.getByTestId("pdf-viewer");
  const pageNo = key.getByTestId("pdf-viewer-page"), zoom = key.getByTestId("pdf-viewer-zoom");
  const scroll = () => viewer.evaluate((v) => [v.children[1]!.scrollLeft, v.children[1]!.scrollTop]);
  // it opens at the symbol being set up: its row of the key, closer
  await expectChosen(pageNo, "2");
  await expect(zoom).toHaveText("200%");
  await expect(key.getByTestId("pdf-viewer-mark")).toBeInViewport();
  await expect(viewer.locator("img")).toBeVisible();
  // moved a little by the user
  await viewer.evaluate((v) => v.children[1]!.scrollBy(40, 60));
  await expect.poll(scroll).not.toEqual([0, 0]);
  const at = await scroll(), box = await dialog.boundingBox();
  // another symbol: marked where it is, the PDF not moved, the window the same
  await key.getByTestId("pdf-chart-row").filter({ hasNotText: "Not read" }).first().getByRole("button").first().click();
  await expect(key.getByPlaceholder("Search colours")).toBeVisible();
  await expect(key.getByTestId("pdf-viewer-mark")).toBeVisible();
  expect([await pageNo.getAttribute("data-value"), await zoom.textContent(), await scroll()]).toEqual(["2", "200%", at]);
  expect(await dialog.boundingBox()).toEqual(box);
  // put elsewhere, then the Chart tab and back: where it was left
  await choose(pageNo, "0");
  await key.getByRole("button", { name: "Fit width" }).click();
  await key.getByRole("tab", { name: "Design" }).click();
  await expect(key.getByTestId("pdf-chart-preview")).toBeVisible();
  await key.getByRole("tab", { name: "PDF" }).click();
  await expectChosen(pageNo, "0");
  await expect(zoom).toHaveText("100%");
});

test("a PDF behind the chart: its pages one at a time, each where it was placed; a PDF window keeps each page's marks; both survive the work file (SPEC §15.41, §15.44)", async ({ page }) => {
  // behind the chart: several pages — every page shown to pick from, with a word that pages can be switched later
  let chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/pages.pdf");
  const pages = page.getByTestId("pdf-pages");
  await expect(pages.getByRole("option")).toHaveCount(3);
  await expect(pages.locator("img")).toHaveCount(3);
  await expect(page.getByTestId("pdf-page-hint")).toContainText("switch pages any time later");
  // put aside: nothing is added
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(pages).toBeHidden();
  expect(await editorState(page, "(ed) => ed.underlay.data")).toBeNull();
  chooser = page.waitForEvent("filechooser");
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/pages.pdf");
  await pages.getByRole("option", { name: "2" }).click();
  await page.getByRole("button", { name: "Line up page 2" }).click();
  await page.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click();
  const select = page.getByTestId("underlay-page");
  await expectChosen(select, { label: "Page 2 of 3" });
  const underlay = () => editorState<{ page: number; rect: { x: number; y: number } } | null>(page, "(ed) => ed.underlay.data && { page: ed.underlay.data.pdf.page, rect: ed.underlay.data.rect }");
  // the page is drawn sharp: 4600 px on its long side
  expect(await editorState<number>(page, "(ed) => ed.underlay.data.imageH")).toBe(4600);
  await editorState(page, "(ed) => ed.commands.run('underlay.update', { rect: { ...ed.underlay.data.rect, x: 7, y: 5 } })");
  await choose(select, "3");
  await expect.poll(async () => (await underlay())?.page).toBe(3);
  expect((await underlay())!.rect.x).not.toBe(7);
  await page.getByTestId("underlay-pages").getByRole("button", { name: "Previous page" }).click();
  await expect.poll(async () => (await underlay())?.page).toBe(2);
  expect((await underlay())!.rect).toMatchObject({ x: 7, y: 5 });

  // in a window: marks per page
  chooser = page.waitForEvent("filechooser");
  await page.getByTestId("ref-window-add").click();
  await (await chooser).setFiles("tests/fixtures/pages.pdf");
  await expect(page.getByTestId("pdf-page-hint")).toContainText("window’s bar");
  await page.getByRole("button", { name: "Show page 1" }).click();
  const win = page.getByTestId("reference-window");
  await expect(win.getByTestId("ref-pages")).toBeVisible();
  const box = (await win.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 - 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  const windowState = () => editorState<{ page: number; marks: string | null } | null>(page, "(ed) => ed.state.references[0] && { page: ed.state.references[0].pdf.page, marks: ed.state.references[0].marks }");
  await expect.poll(async () => (await windowState())?.marks).not.toBeNull();
  const firstMarks = (await windowState())!.marks;
  await win.getByRole("button", { name: "Next page" }).click();
  await expect.poll(async () => (await windowState())?.page).toBe(2);
  expect((await windowState())!.marks).toBeNull();
  await win.getByRole("button", { name: "Previous page" }).click();
  await expect.poll(async () => (await windowState())?.marks).toBe(firstMarks);

  // the work file carries the PDFs, their pages and placements
  const file = page.waitForEvent("download");
  await saveFile(page, "xbird");
  const path = await (await file).path();
  const saved = JSON.parse(readFileSync(path, "utf8")) as { underlay: { pdf: { src: string; page: number; pages: number } }; refs: { pdf: { src: string; pages: number } }[] };
  expect(saved.underlay.pdf).toMatchObject({ page: 2, pages: 3 });
  expect(saved.underlay.pdf.src).toMatch(/^data:application\/pdf/);
  expect(saved.refs[0]!.pdf).toMatchObject({ pages: 3 });
  chooser = page.waitForEvent("filechooser");
  await fileAction(page, "Open .xbird work file…");
  await (await chooser).setFiles(path);
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  await expectChosen(select, { label: "Page 2 of 3" });
  await expect(page.getByTestId("reference-window").getByTestId("ref-pages")).toBeVisible();
});

test("Print: the preview says it is made again: the old page stays, paler at once, a wheel over it when it takes long (redesign 4b, M8)", async ({ page }) => {
  // a slow page: the drawn picture comes `slow` ms later; `broken`: never
  await page.addInitScript(() => {
    const w = window as never as { slow: number; broken: boolean }, real = HTMLCanvasElement.prototype.toBlob;
    w.slow = 0;
    HTMLCanvasElement.prototype.toBlob = function (done, ...rest) {
      real.call(this, (b) => void setTimeout(() => done(w.broken ? null : b), w.slow), ...rest);
    };
  });
  await openEditor(page);
  await exportAction(page, "PDF chart to print");
  const dialog = page.getByRole("dialog", { name: "Print" }), preview = dialog.getByTestId("print-preview"), wheel = dialog.getByTestId("print-again"), count = dialog.getByTestId("print-pages");
  const pages = dialog.getByText(/^page \d+ of \d+$/), pale = (l: typeof preview) => l.evaluate((el) => Number(getComputedStyle(el).opacity));
  await expect(preview).toBeVisible();
  await expect.poll(() => pale(preview)).toBe(1);
  const how = (slow: number, broken = false) => page.evaluate(([ms, no]) => Object.assign(window, { slow: ms, broken: no }), [slow, broken] as const);
  await how(1500);
  const src = await preview.getAttribute("src"), place = await preview.boundingBox();
  // a setting: the page and the count are paler from the press on
  await dialog.getByRole("button", { name: "US Letter" }).click();
  await expect.poll(() => pale(preview), { timeout: 250, intervals: [20] }).toBeLessThan(0.45);
  expect(await pale(count)).toBeLessThan(0.6);
  expect(await pale(wheel)).toBe(0);
  await expect.poll(() => pale(wheel)).toBe(1);
  // counted already, not drawn yet
  await expect.poll(() => pale(count)).toBe(1);
  expect(await preview.getAttribute("src")).toBe(src);
  expect(await preview.boundingBox()).toEqual(place);
  await expect(wheel).toHaveCount(0);
  expect(await preview.getAttribute("src")).not.toBe(src);
  await expect.poll(() => pale(preview)).toBe(1);
  // another page: its number at once, only the page is paler
  await dialog.getByRole("button", { name: "Next page" }).click();
  await expect(pages).toHaveText(/^page 2 of/);
  await expect.poll(() => pale(preview), { timeout: 250, intervals: [20] }).toBeLessThan(0.45);
  expect(await pale(count)).toBe(1);
  await expect.poll(() => pale(wheel)).toBe(1);
  await expect(wheel).toHaveCount(0);
  // the one chosen already: nothing is made again
  await dialog.getByRole("button", { name: "US Letter" }).click();
  expect(await wheel.count()).toBe(0);
  // quick: no wheel is ever seen
  await how(0);
  await page.evaluate(() => {
    const w = window as never as { most: number };
    w.most = 0;
    const look = () => {
      const el = document.querySelector("[data-testid=print-again]");
      if (el) w.most = Math.max(w.most, Number(getComputedStyle(el).opacity));
      requestAnimationFrame(look);
    };
    look();
  });
  await dialog.getByRole("button", { name: "Previous page" }).click();
  await expect(wheel).toHaveCount(0);
  expect(await page.evaluate(() => (window as never as { most: number }).most)).toBe(0);
  // it can't be drawn: said, and tried again from there
  await how(0, true);
  await dialog.getByRole("button", { name: "Next page" }).click();
  await expect(dialog.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(preview).toHaveCount(0);
  await how(0);
  await dialog.getByRole("button", { name: "Try again" }).click();
  await expect(preview).toBeVisible();
  await expect.poll(() => pale(preview)).toBe(1);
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

test("“Making the PDF…” is there long enough to be seen, ends full, then the dialog closes (redesign 4b, M2)", async ({ page }) => {
  await exportAction(page, "PDF chart to print");
  const dialog = page.getByRole("dialog", { name: "Print" });
  await expect(dialog.getByTestId("print-preview")).toBeVisible();
  // how long the card is there and what its bar says last, by the page's own clock
  await page.evaluate(() => {
    const seen = { from: 0, to: 0, last: "" };
    (window as unknown as { seen: typeof seen }).seen = seen;
    const look = () => {
      const bar = document.querySelector('[data-testid="print-building"] [role="progressbar"]');
      if (bar) {
        seen.from ||= performance.now();
        seen.last = `${bar.getAttribute("aria-valuenow")} of ${bar.getAttribute("aria-valuemax")}`;
      } else if (seen.from && !seen.to) seen.to = performance.now();
      if (!seen.to) requestAnimationFrame(look);
    };
    look();
  });
  await dialog.getByRole("button", { name: "Download PDF" }).click();
  await expect(dialog).toHaveCount(0);
  const seen = await page.evaluate(() => (window as unknown as { seen: { from: number; to: number; last: string } }).seen);
  expect(seen.to - seen.from).toBeGreaterThanOrEqual(560);
  const [done, all] = seen.last.split(" of ");
  expect(done).toBe(all);
});
