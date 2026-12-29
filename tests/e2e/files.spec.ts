import { existsSync, readFileSync } from "node:fs";
import { expect, test } from "@playwright/test";
import { dragCells, editorState, fileAction, fixture, loadFixture, openEditor, pretendSignedIn, exportAction, saveFile, fulls, openBrands, settled, choose, expectChosen, withOptions, optionOf } from "./helpers";

// What comes into the editor and goes out of it: new patterns, files and pictures.

test.beforeEach(async ({ page }) => openEditor(page));

test("signed out, replacing a pattern with work in it asks first: download it, sign in, or replace it", async ({ page }) => {
  await page.keyboard.press("l");
  await dragCells(page, [1, 1], [4, 1]);
  await fileAction(page, "New", "Blank design…");
  await page.getByRole("dialog").getByLabel("Name").fill("Second");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  const ask = page.getByTestId("keep-pattern");
  await expect(ask).toContainText("only in this browser");
  // "Sign in to keep it": the sign-in dialog, and the pattern stays
  await page.getByRole("button", { name: "Sign in to keep it" }).click();
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Design name" })).toHaveValue("Untitled pattern");
  // "Download it, then continue": the work file, then the new pattern
  await fileAction(page, "New", "Blank design…");
  await page.getByRole("dialog").getByLabel("Name").fill("Second");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download it, then continue" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.xbird$/);
  await expect(page.getByRole("textbox", { name: "Design name" })).toHaveValue("Second");
  // the old one left this browser; an untouched pattern is replaced without asking
  await fileAction(page, "New", "Blank design…");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  await expect(ask).toHaveCount(0);
  await page.getByRole("button", { name: /^Design ▾$/ }).click();
  await expect(page.getByRole("menuitem", { name: /^Open…/ })).toHaveCount(0);
});

test("signed out, the ways to go on are rows, and replacing without saving is the last, red one", async ({ page }) => {
  await page.keyboard.press("l");
  await dragCells(page, [1, 1], [4, 1]);
  await fileAction(page, "New", "Blank design…");
  await page.getByRole("dialog").getByLabel("Name").fill("Second");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  const ask = page.getByTestId("keep-pattern"), rows = ask.getByRole("button");
  await expect(rows).toHaveText([/Download it, then continue/, /Sign in to keep it/, /Replace without saving.*gone from this browser/]);
  await rows.last().click();
  await expect(ask).toHaveCount(0);
  await expect(page.getByRole("textbox", { name: "Design name" })).toHaveValue("Second");
});

test("signed in, a file opened from the computer is kept, even when another pattern is opened straight after", async ({ page }) => {
  // signed in (this browser's copies are what's checked)
  await pretendSignedIn(page);
  await page.keyboard.press("ControlOrMeta+s");
  await loadFixture(page, "1.oxs");
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  // straight away, another pattern (as the patterns page opens one); both are called "Untitled pattern": told apart
  // by size (the demo is 60 × 60, the file 72 × 72)
  const open = async (w: number) => {
    const id = await editorState<string>(page, `(ed) => ed.persistence.patterns.list().then((l) => l.find((p) => p.w === ${w}).id)`);
    await editorState(page, `(ed) => ed.commands.run("file.openSaved", ${JSON.stringify(id)})`);
  };
  await open(60);
  await expect(page.locator("[data-entry]")).toHaveCount(13);
  // the imported one is in the library, whole
  await open(72);
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  await expect(page.getByTestId("totals")).toContainText("138 half");
});

test("a picture becomes a pattern with the chosen size and number of colours", async ({ page }) => {
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, "New", "From a photo…");
  await (await chooser).setFiles(fixture("underlay.png"));
  const dialog = page.getByRole("dialog", { name: "Turn a picture into a design" });
  await dialog.getByLabel("Width (stitches)").fill("20");
  await dialog.getByLabel("Max colours").fill("4");
  await expect(dialog.getByText(/^W 20 × H 10 stitches/)).toBeVisible();
  await dialog.getByRole("button", { name: "Create design" }).click();
  await expect(page.getByText(/^Design created — \d colours/)).toBeVisible();
  expect(await editorState<string>(page, "(ed) => `${ed.doc.w}×${ed.doc.h}`")).toBe("20×10");
  const entries = await page.locator("[data-entry]").count();
  expect(entries).toBeGreaterThan(0);
  expect(entries).toBeLessThanOrEqual(4);
  // every cell is stitched with one of them
  expect(await fulls(page)).toBe(200);
});

test("signed in, New ▾ on the patterns page: the editor shows only once the new pattern is in — given up, back there (SPEC §15.37)", async ({ page, context }) => {
  // the session, as the account would answer it (the patterns page is for signed-in users only)
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  await context.addCookies([{ name: "neon-auth.session_token", value: "x", domain: "localhost", path: "/" }]);
  const startNew = async (item: string, file: string) => {
    await page.goto("/en/patterns");
    const chooser = page.waitForEvent("filechooser");
    // nothing in the (pretend) account: the empty page's buttons — the same starts as New ▾
    await page.getByTestId("home-empty").getByRole("button", { name: item }).click();
    await (await chooser).setFiles(file);
    await expect(page).toHaveURL(/\/en\/editor$/);
  };
  // a photo: only its settings show, never the pattern worked on last; Cancel leads back
  await startNew("From a photo…", "tests/fixtures/underlay.png");
  await expect(page.getByTestId("editor-arriving")).toBeVisible();
  await expect(page.getByRole("button", { name: "Create design" })).toBeVisible();
  await expect(page.getByTestId("chart")).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/en\/patterns$/);
  // a file that can't be read: back, and said there
  await startNew("Open .xbird work file…", "tests/fixtures/underlay.png");
  await expect(page).toHaveURL(/\/en\/patterns$/);
  await expect(page.getByTestId("page-toast")).toContainText("Couldn’t read that file");
  // a PDF chart: read, then its steps — still no pattern behind them; cancelled, back
  await page.goto("/en/patterns");
  await page.getByTestId("home-empty").getByRole("button", { name: "From a PDF chart…" }).click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Choose a PDF…" }).click();
  await (await chooser).setFiles("tests/fixtures/other-app-chart.pdf");
  await expect(page.getByTestId("pdf-chart-summary")).toBeVisible();
  await expect(page.getByTestId("chart")).toHaveCount(0);
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page).toHaveURL(/\/en\/patterns$/);
  // made: the editor shows it
  await startNew("From a photo…", "tests/fixtures/underlay.png");
  await page.getByRole("button", { name: "Create design" }).click();
  await expect(page.getByTestId("chart")).toBeVisible();
  await expect(page.getByTestId("editor-arriving")).toHaveCount(0);
  expect(await editorState<string>(page, "(ed) => ed.doc.name")).toBe("Image pattern");
});

test("a picture pasted in the editor is asked about as a dropped one (B54)", async ({ page }) => {
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([137, 80, 78, 71])], "image.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }));
  });
  await expect(page.getByRole("dialog", { name: "What should this picture be?" })).toBeVisible();
});

test("New pattern: presets set the form, which is always there; a change of one's own saved as a preset — the next New opens on it (SPEC §15.64)", async ({ page }) => {
  await fileAction(page, "New", "Blank design…");
  const dlg = page.getByTestId("new-pattern"), presets = dlg.getByTestId("presets"), form = dlg.getByTestId("new-uses");
  await expect(presets.locator("[data-preset='simple']")).toHaveAttribute("aria-checked", "true");
  await expect(form.getByRole("switch", { name: "Special stitches" })).not.toBeChecked();
  await presets.locator("[data-preset='everything']").click();
  await expect(form.getByRole("switch", { name: "Special stitches" })).toBeChecked();
  // already a preset: nothing to save
  await expect(dlg.getByTestId("save-preset").getByRole("button")).toBeDisabled();
  await form.getByRole("switch", { name: "Partial stitches" }).uncheck();
  await expect(presets.locator("[aria-checked='true']")).toHaveCount(0);
  // the form never changes the dialog's height
  const box = await page.getByRole("dialog").boundingBox();
  await choose(form.getByTestId("uses-beads-mode"), "organizer");
  expect((await page.getByRole("dialog").boundingBox())!.height).toBe(box!.height);
  await choose(form.getByTestId("uses-beads-mode"), "several");
  await dlg.getByTestId("save-preset").getByRole("button").click();
  await dlg.getByPlaceholder("Preset name").fill("No partials");
  await dlg.getByPlaceholder("Preset name").press("Enter");
  await expect(presets.getByRole("radio", { name: /No partials/ })).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByTestId("new-pattern")).toHaveCount(0);
  expect(await editorState<number>(page, "(ed) => ed.doc.specialsOn.length")).toBe(7);
  expect(await editorState<boolean>(page, "(ed) => !!ed.doc.noPartials")).toBe(true);
  await expect(page.getByTestId("toolbar").locator("[data-guide='tool-partial']")).toHaveCount(0);
  // the next New: on it; deleted, it's gone
  await fileAction(page, "New", "Blank design…");
  const again = page.getByTestId("presets");
  await expect(again.getByRole("radio", { name: /No partials/ })).toHaveAttribute("aria-checked", "true");
  await again.getByRole("button", { name: "More for “No partials”" }).click();
  await page.getByRole("menuitem", { name: "Delete “No partials”" }).click();
  await expect(again.getByRole("radio", { name: /No partials/ })).toHaveCount(0);
});

test("opens a Pattern Maker .xsd from New ▸ From an .oxs or .xsd file: its crosses and backstitch", async ({ page }) => {
  test.skip(!existsSync(fixture("private/pattern-maker-rabbits.xsd")), "no private sample");
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, "New", "From an .oxs or .xsd file…");
  await (await chooser).setFiles(fixture("private/pattern-maker-rabbits.xsd"));
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  await expect(page.getByTestId("totals")).toContainText("3,276 full");
  await expect(page.getByTestId("totals")).toContainText("596 backstitch lines");
});

test("exports an .oxs that opens again with the same stitches, and a shopping list", async ({ page }) => {
  const oxs = page.waitForEvent("download");
  await saveFile(page, "oxs");
  const path = await (await oxs).path();
  expect(readFileSync(path, "utf8")).toContain("<chart>");
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, "Open .xbird work file…");
  await (await chooser).setFiles(path);
  await expect(page.getByText(/^Loaded /)).toBeVisible();
  await expect(page.getByTestId("totals")).toContainText("451 full");

  const csv = page.waitForEvent("download");
  await exportAction(page, "Shopping list (CSV)");
  const text = readFileSync(await (await csv).path(), "utf8");
  expect(text).toContain("939");
  expect(text).toContain("Kreinik");
  expect(text).toContain("Generated by пташечка");
});

test("exports a stitched preview: bigger cells than the flat one, with the footer line below", async ({ page }) => {
  const size = async (item: string) => {
    const png = page.waitForEvent("download");
    await exportAction(page, item.startsWith("Preview") ? "Preview images (PNG)" : "Chart images (PNG)", item);
    const d = await png, b = readFileSync(await d.path());
    return { name: d.suggestedFilename(), w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
  };
  const flat = await size("Preview image — colour blocks (PNG)"), stitched = await size("Preview image — stitched (PNG)");
  expect(stitched.name).toMatch(/-stitched\.png$/);
  // 60 cells of 28 px with 16 px margins, and 28 px of footer
  expect(stitched).toMatchObject({ w: 60 * 28 + 32, h: 60 * 28 + 32 + 28 });
  expect(flat.w).toBeLessThan(stitched.w);
});

test("a TIFF opens as any picture — Chrome can't read it, the app does (quick wins QW3)", async ({ page }) => {
  const tiff = [...readFileSync("tests/fixtures/tiny-2x2.tif")];
  await page.evaluate((bytes) => {
    const file = new File([new Uint8Array(bytes)], "scan.tif", { type: "" });
    void (window as unknown as { __xbird: { commands: { run(id: string, a?: unknown): unknown } } }).__xbird.commands.run("image.open", file);
  }, tiff);
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByText("TIFF pictures don’t open")).toHaveCount(0);
});

test("a HEIC in a browser that can't read it: said which format, nothing half-opened (quick wins QW3)", async ({ page }) => {
  await page.evaluate(() => {
    const heic = new File([new Uint8Array([0, 0, 0, 0x18, ...[..."ftypheic"].map((c) => c.charCodeAt(0)), 0, 0, 0, 0])], "photo.heic", { type: "" });
    void (window as unknown as { __xbird: { commands: { run(id: string, a?: unknown): unknown } } }).__xbird.commands.run("image.open", heic);
  });
  await expect(page.getByText("HEIC pictures don’t open in this browser — JPG or PNG do")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("downloads a .xbird pattern file that loads back", async ({ page }) => {
  const download = page.waitForEvent("download");
  await saveFile(page, "xbird");
  expect((await download).suggestedFilename()).toMatch(/\.xbird$/);
  const file = await (await download).path();
  const doc = JSON.parse(readFileSync(file, "utf8"));
  expect(doc).toMatchObject({ app: "xbird", v: 4, w: 60, h: 60 });
});

test("the work file asks first, saying what the .oxs is and where the PDFs are; the .oxs, picked in Export, saves at once (SPEC §15.45)", async ({ page }) => {
  await expect(page.getByRole("button", { name: /^Print & share$/ })).toHaveCount(0);
  let downloads = 0;
  page.on("download", () => downloads++);
  const dialog = page.getByRole("dialog");
  // the work file is the main button; Cancel saves nothing
  await fileAction(page, "Download work file (.xbird)");
  await expect(dialog.getByTestId("file-choice")).toContainText("Design ▾ → Export");
  await expect(dialog.getByTestId("file-choice")).toContainText("PDF for Pattern Keeper");
  await expect(dialog.locator("button[class*=primary]")).toHaveText("Save .xbird");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(dialog).toHaveCount(0);
  expect(downloads).toBe(0);
  const download = page.waitForEvent("download");
  await exportAction(page, "Open Cross Stitch file (.oxs)");
  expect((await download).suggestedFilename()).toMatch(/\.oxs$/);
  await expect(dialog).toHaveCount(0);
  // the PDFs are in the menu itself, under its Export heading
  await page.getByRole("button", { name: /^Design ▾$/ }).click();
  await expect(page.locator("[data-guide='menu:export']")).toHaveText("Export");
  await expect(page.getByRole("menuitem", { name: /^PDF chart to print/ })).toBeVisible();
});

test("loads an .oxs file", async ({ page }) => {
  await loadFixture(page, "1.oxs");
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  await expect(page.getByTestId("totals")).toContainText("138 half");
});

test("straightens a photo by its 4 corners and keeps it after a reload", async ({ page }) => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  const dialog = page.getByTestId("straighten");
  await expect(dialog).toBeVisible();
  // drag the top-left corner a little; the predicted grid follows
  const box = (await page.getByTestId("straighten-canvas").boundingBox())!;
  await dialog.getByLabel("columns").fill("20");
  await dialog.getByLabel("rows").fill("10");
  await dialog.getByLabel("column", { exact: true }).fill("5");
  await dialog.getByLabel("row", { exact: true }).fill("3");
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await dialog.getByRole("button", { name: "Straighten" }).click();
  await expect(dialog).toHaveCount(0);
  const u = await editorState<{ rect: object; image: string; straighten: { cols: number; source: string } }>(page, "(ed) => ed.state.underlay");
  expect(u.rect).toEqual({ x: 4, y: 2, w: 20, h: 10 });
  expect(u.image).toMatch(/^img:/);
  expect(u.straighten.source).not.toBe(u.image);
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect.poll(() => editorState<boolean>(page, "(ed) => !!ed.state.underlayImage")).toBe(true);
  expect(await editorState<object>(page, "(ed) => ed.state.underlay.rect")).toEqual({ x: 4, y: 2, w: 20, h: 10 });
});

test("New ▸ has a blank pattern, a photo, an .oxs and a PDF chart; My patterns' From a PDF chart… opens on the same explanation (SPEC §15.46)", async ({ page }) => {
  await fileAction(page, "New");
  await expect(page.getByRole("menuitem")).toContainText(["Blank design…", "From a photo…", "From an .oxs or .xsd file…", "From a PDF chart…"]);
  await page.keyboard.press("Escape");
  // nothing worked on here yet (as from My patterns): an empty pattern behind it, not the demo's heart. The draft
  // cleared away from the editor (leaving, it would save one)
  await page.goto("/en/privacy");
  await page.evaluate(async () => {
    localStorage.removeItem("xbird.current");
    for (const name of ["stitchwork", "xbird-guest"]) await new Promise((r) => { const q = indexedDB.deleteDatabase(name); q.onsuccess = q.onerror = q.onblocked = r; });
  });
  await page.goto("/en/editor?new=pdf");
  await expect(page.getByTestId("pdf-pattern-intro")).toBeVisible();
  await page.getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByTestId("pdf-pattern-intro")).toHaveCount(0);
  expect(new URL(page.url()).search).toBe("");
  expect(await editorState(page, "(ed) => ({ key: ed.doc.key.filter(Boolean).length, stitches: [...ed.doc.layers.stitches].filter(Boolean).length, beads: [...ed.doc.layers.beads].filter(Boolean).length, lines: ed.doc.layers.segments.length })")).toEqual({ key: 0, stitches: 0, beads: 0, lines: 0 });
});

test("a new pattern starts Simple: DMC only — no brand tabs —, no beads, no knots, no partial stitches; all of it changed later in the side panel (SPEC §15.63)", async ({ page }) => {
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("presets").locator("[data-preset='simple']")).toHaveAttribute("aria-checked", "true");
  await expectChosen(dialog.getByTestId("uses-threads-mode"), "one");
  await expectChosen(dialog.getByTestId("uses-beads-mode"), "none");
  await expect(dialog.getByTestId("new-later")).toContainText("You can change all of this later in the editor: This design uses.");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(page.getByTestId("toolbar").getByRole("button", { name: /^Partial stitches/ })).toHaveCount(0);
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  // one brand: only its series to choose from
  await expect(page.getByTestId("brand-button")).toHaveText("All series");
  // only what the pattern uses: no Knot, no Floss + bead, no Bead, no Special (SPEC §15.65)
  // only the chosen kind shows its word
  await expect(form.getByTestId("entry-type").getByRole("radio")).toHaveCount(2);
  await expect(form.getByTestId("entry-type").getByRole("radio", { name: "Backstitch" })).toBeVisible();
  await expect(form.locator("[data-kind='knot'], [data-kind='combo'], [data-kind='bead'], [data-kind='special']")).toHaveCount(0);
  // one brand: no own thread from scratch, only a copy of a colour, which goes into that brand
  await expect(page.getByRole("button", { name: "+ Custom thread" })).toHaveCount(0);
  await form.locator("[data-id='dmc:310']").hover();
  await form.getByRole("button", { name: "Duplicate 310" }).click();
  await expect(page.getByTestId("fixed-brand")).toHaveText("DMC");
  await form.getByRole("button", { name: "Close" }).click();
  // the side panel: knots, partial stitches, beads on; a second floss brand — the picker has tabs again
  await page.getByTestId("rail-materials").click();
  const panel = page.getByTestId("materials");
  await panel.getByRole("switch", { name: "French knots" }).check();
  await panel.getByRole("switch", { name: "Partial stitches" }).check();
  await choose(panel.getByTestId("uses-beads-mode"), "one");
  await choose(panel.getByTestId("uses-threads-mode"), "several");
  await panel.getByTestId("materials-threads").getByRole("button", { name: "Anchor" }).click();
  await expect(page.getByTestId("toolbar").getByRole("button", { name: /^Partial stitches/ })).toBeVisible();
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await expect((await openBrands(page)).locator("[data-brand]")).toHaveText([/^DMC/, /^Anchor/]);
  await page.keyboard.press("Escape");
  await expect(page.getByTestId("key-form").getByRole("radio", { name: /Floss \+ bead/ })).toBeVisible();
  await expect(page.getByTestId("key-form").locator("[data-kind='knot']")).toBeVisible();
});

test("New pattern: the whole dialog fits a 1280 × 720 window with any built-in preset; the base and count chosen on the right make the pattern (SPEC §15.67)", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog"), form = dialog.getByTestId("new-uses");
  const scrolls = () => dialog.evaluate((d) => [d, ...d.querySelectorAll("*")].some((el) => el.scrollHeight > el.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(el).overflowY)));
  for (const preset of ["simple", "everything", "like"]) {
    await dialog.getByTestId("presets").locator(`[data-preset='${preset}']`).click();
    await settled(dialog);
    const box = (await dialog.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0);
    expect(box.y + box.height).toBeLessThanOrEqual(720);
    expect(await scrolls()).toBe(false);
  }
  await dialog.getByTestId("presets").locator("[data-preset='simple']").click();
  await form.getByTestId("base").locator("[data-base='wood']").click();
  // wood offers the same counts as fabric
  await withOptions(form.getByTestId("fabric-count"), (all) => expect(all.first()).toHaveText("11 ct"));
  await choose(form.getByTestId("fabric-count"), "16");
  await expect(dialog).toContainText("on 16 ct");
  await dialog.getByRole("button", { name: "Create", exact: true }).click();
  expect(await editorState<[string, number]>(page, "(ed) => [ed.doc.base, ed.doc.count]")).toEqual(["wood", 16]);
  // Grid & size: a blank is used as it is — its holes, no margins
  await page.getByTestId("rail-grid").click();
  await expect(page.getByTestId("fabric-sizes")).toContainText("A blank of at least 81 × 81 holes");
  await expect(page.getByTestId("margin")).toHaveCount(0);
});

test("New ▸ Like this pattern: its key, brands and settings come along; what the key uses stays; another start puts the Simple ones back", async ({ page }) => {
  // the demo has every brand (SPEC §15.39) and uses DMC and beads; this one leaves Madeira out
  await page.getByTestId("rail-materials").click();
  await page.getByTestId("materials").getByTestId("materials-threads").getByRole("button", { name: "Madeira" }).click();
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog");
  await dialog.getByTestId("presets").locator("[data-preset='like']").click();
  const threads = dialog.getByTestId("materials-threads"), pressed = (name: string) => threads.getByRole("button", { name, exact: true });
  await expect(pressed("Madeira")).toHaveAttribute("aria-pressed", "false");
  await expect(pressed("Anchor")).toHaveAttribute("aria-pressed", "true");
  await expect(pressed("DMC")).toBeDisabled();
  // the key has beads: No beads is ruled out; a numbered organizer too (the key has brand floss)
  await withOptions(dialog.getByTestId("uses-beads-mode"), (all) => expect(optionOf(all, "none")).toBeDisabled());
  await withOptions(dialog.getByTestId("uses-threads-mode"), (all) => expect(optionOf(all, "organizer")).toBeDisabled());
  // what the key doesn't use can still change
  await pressed("Anchor").click();
  await expect(pressed("Anchor")).toHaveAttribute("aria-pressed", "false");
  await dialog.getByTestId("presets").locator("[data-preset='simple']").click();
  await expectChosen(dialog.getByTestId("uses-threads-mode"), "one");
  await expectChosen(dialog.getByTestId("uses-beads-mode"), "none");
  await withOptions(dialog.getByTestId("uses-beads-mode"), (all) => expect(optionOf(all, "none")).toBeEnabled());
});

test("a very large photo is kept as it is, after a word that the app may pause; “don’t ask again” is remembered", async ({ page }) => {
  const add = () =>
    page.evaluate(async () => {
      const c = document.createElement("canvas");
      c.width = 6200;
      c.height = 4000;
      c.getContext("2d")!.fillRect(0, 0, 10, 10);
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
      const ed = window.__xbird!;
      void ed.underlay.addFromFile(new File([blob], "big.png", { type: "image/png" }));
    });
  await add();
  const ask = page.getByRole("dialog", { name: "A very large photo" });
  await expect(ask).toContainText("W 6200 × H 4000 px (25 megapixels)");
  await ask.getByRole("button", { name: "Cancel" }).click();
  await expect(ask).toHaveCount(0);
  expect(await editorState(page, "(ed) => ed.state.underlay")).toBeNull();
  await add();
  await ask.getByTestId("large-photo-no-ask").click();
  await ask.getByRole("button", { name: "Use it" }).click();
  // stored at full size
  await expect.poll(() => editorState<number | undefined>(page, "(ed) => ed.state.underlay?.imageW")).toBe(6200);
  await page.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click();
  await add();
  await expect(page.getByTestId("straighten")).toBeVisible();
  await expect(ask).toHaveCount(0);
});
