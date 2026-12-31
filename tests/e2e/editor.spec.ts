import { readFileSync } from "node:fs";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { cellPoint, dragCells, editorState, fileAction, gridPoint, loadFixture, openAppMenu, openEditor, pretendSignedIn, saveFile, settled, fixtureDataUrl, menuAction, addFloss, fulls, count, stitched, openBrands, choose, expectChosen } from "./helpers";

test.beforeEach(async ({ page }) => openEditor(page));

/** A 10 × 10 block printed at 30 px a cell: crosses and rings in the top row, the first of each already stitched. */
async function autofillPhoto(page: Page): Promise<[number, number]> {
  const keys = await page.evaluate(async () => {
    type Ed = {
      commands: { run(id: string, a: unknown): Promise<void> };
      doc: { key: ({ t: string } | null)[]; layers: { stitches: Uint16Array } };
      underlay: { addFromFile(f: File): Promise<void>; update(patch: object): void; setBehind(b: boolean): void };
      closeDialog(): void;
      changed(): void;
    };
    const ed = (window.__xbird as unknown as Ed);
    await ed.commands.run("file.create", { name: "Match", w: 20, h: 20, count: 14, keepKey: true });
    const [a = 0, b = 0] = ed.doc.key.flatMap((e, i) => (e?.t === "thread" ? [i] : []));
    const c = document.createElement("canvas");
    c.width = c.height = 300;
    const g = c.getContext("2d")!;
    g.fillStyle = "#f4f1ea";
    g.fillRect(0, 0, 300, 300);
    g.strokeStyle = "#222";
    g.lineWidth = 3;
    ["x", "o", "x", "o", "x", "", "o"].forEach((s, i) => {
      const x = i * 30 + 15, y = 15;
      g.beginPath();
      if (s === "x") { g.moveTo(x - 9, y - 9); g.lineTo(x + 9, y + 9); g.moveTo(x + 9, y - 9); g.lineTo(x - 9, y + 9); }
      if (s === "o") g.arc(x, y, 8, 0, Math.PI * 2);
      g.stroke();
    });
    const blob = await new Promise<Blob>((ok) => c.toBlob((x) => ok(x!), "image/png"));
    await ed.underlay.addFromFile(new File([blob], "chart.png", { type: "image/png" }));
    ed.closeDialog();
    ed.underlay.update({ rect: { x: 0, y: 0, w: 10, h: 10 } });
    ed.underlay.setBehind(true);
    ed.doc.layers.stitches[0] = a;
    ed.doc.layers.stitches[1] = b;
    ed.changed();
    return [a, b];
  });
  await expect.poll(() => editorState<boolean>(page, "(ed) => !!ed.state.underlayImage")).toBe(true);
  return keys as [number, number];
}

test("a blank pattern: build the key, draw with line, rectangles and fill, save, and find it again after a reload", async ({ page }) => {
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Name").fill("Tulip");
  await dialog.getByLabel("Width (stitches)").fill("30");
  await dialog.getByLabel("Height (stitches)").fill("20");
  // a new pattern starts Simple, with an empty key unless asked (Like this pattern)
  await expect(dialog.getByTestId("presets").locator("[data-preset='simple']")).toHaveAttribute("aria-checked", "true");
  await dialog.getByRole("button", { name: "Create" }).click();
  await expect(page.getByText("Your key is empty.")).toBeVisible();
  expect(await editorState<string>(page, "(ed) => `${ed.doc.w}×${ed.doc.h}`")).toBe("30×20");

  await addFloss(page, "666");
  await expect(page.locator("[data-entry]")).toHaveCount(1);
  await page.keyboard.press("l");
  await dragCells(page, [1, 1], [8, 1]);
  expect(await fulls(page)).toBe(8);
  await page.keyboard.press("Shift+R");
  await dragCells(page, [2, 4], [5, 7]);
  expect(await fulls(page)).toBe(8 + 16);
  // an outline, then fill its inside
  await page.keyboard.press("r");
  await dragCells(page, [10, 4], [16, 10]);
  expect(await fulls(page)).toBe(8 + 16 + 24);
  await page.keyboard.press("f");
  const inside = await cellPoint(page, 13, 7);
  await page.mouse.click(inside.x, inside.y);
  await expect(page.getByTestId("totals")).toContainText("73 full");

  await page.keyboard.press("ControlOrMeta+s");
  await expect(page.getByText("Saved “Tulip” in this browser")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("textbox", { name: "Design name" })).toHaveValue("Tulip");
  await expect(page.getByTestId("totals")).toContainText("73 full");
  // signed out, it's the one working pattern: the untouched demo it replaced is gone, nothing else to open
  await page.getByRole("button", { name: /^Design ▾$/ }).click();
  await expect(page.getByRole("menuitem", { name: /^New/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^Open…/ })).toHaveCount(0);
});

test("Versions brings back the pattern as it was before a risky change", async ({ page }) => {
  const used = page.locator("[data-entry]").first();
  await used.hover();
  await used.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  await page.getByTestId("rail-versions").click();
  const row = page.getByTestId("versions-panel").getByText(/Before deleting a key entry/);
  await expect(row).toBeVisible();
  await row.locator("..").getByRole("button", { name: "Restore" }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(13);
  // one section at a time: Totals in Versions' place, to see the stitches are back
  await page.getByTestId("rail-totals").click();
  await expect(page.getByTestId("totals")).toContainText("451 full");
});

test("versions that can't be read are said, with Try again", async ({ page }) => {
  await page.evaluate(() => {
    const w = window as unknown as { broken: boolean };
    w.broken = true;
    const getAll = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (this: IDBObjectStore, ...args: Parameters<typeof getAll>) {
      if (this.name === "snaps" && w.broken) throw new Error("broken");
      return getAll.apply(this, args);
    };
  });
  await page.getByTestId("rail-versions").click();
  const panel = page.getByTestId("versions-panel");
  await expect(panel).toContainText("The versions couldn’t be read");
  // in one go: the list is also read again by itself, once editing pauses
  await panel.getByRole("button", { name: "Try again" }).evaluate((el: HTMLElement) => {
    (window as unknown as { broken: boolean }).broken = false;
    el.click();
  });
  await expect(panel).not.toContainText("couldn’t be read");
  await expect(panel).toContainText("No snapshots yet.");
});

test("Versions reads its list once editing pauses, not on every stroke; a new version still appears by itself", async ({ page }) => {
  await page.getByTestId("rail-versions").click();
  const panel = page.getByTestId("versions-panel");
  await expect(panel).toBeVisible();
  // counts the reads of the versions' store
  await page.evaluate(() => {
    const w = window as unknown as { snapReads: number };
    w.snapReads = 0;
    const getAll = IDBObjectStore.prototype.getAll;
    IDBObjectStore.prototype.getAll = function (this: IDBObjectStore, ...args: Parameters<typeof getAll>) {
      if (this.name === "snaps") w.snapReads++;
      return getAll.apply(this, args);
    };
  });
  // ten changes, closer together than the pause that ends editing
  await page.evaluate(async () => {
    for (let i = 0; i < 10; i++) {
      window.__xbird!.changed();
      await new Promise((r) => setTimeout(r, 30));
    }
  });
  await page.waitForTimeout(800);
  expect(await page.evaluate(() => (window as unknown as { snapReads: number }).snapReads)).toBe(1);
  // the version made before a risky change shows up in the open panel
  const used = page.locator("[data-entry]").first();
  await used.hover();
  await used.getByRole("button", { name: "Delete entry" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete", exact: true }).click();
  await expect(panel.getByText(/Before deleting a key entry/)).toBeVisible();
});

test("a selection is copied, pasted where the pointer is and placed; undo takes the copy away", async ({ page }) => {
  // the bird's head: 11 × 10 cells from column 18, row 20
  const heart = (x: number, y: number) => `Array.from({ length: 110 }, (_, i) => ed.doc.layers.stitches[(${y} + ((i / 11) | 0)) * 60 + ${x} + (i % 11)])`;
  await page.keyboard.press("s");
  await dragCells(page, [18, 20], [28, 29]);
  await expect(page.getByRole("button", { name: "Deselect" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+c");
  const target = await cellPoint(page, 10, 40);
  await page.mouse.move(target.x, target.y);
  await page.keyboard.press("ControlOrMeta+v");
  await expect(page.getByText("Pasted — click or press Enter to place")).toBeVisible();
  await page.keyboard.press("Enter");
  const [source, copy] = await editorState<number[][]>(page, `(ed) => [${heart(18, 20)}, ${heart(10, 40)}]`);
  expect(copy).toEqual(source);
  expect(source!.filter(Boolean)).toHaveLength(89);
  await page.keyboard.press("ControlOrMeta+z");
  expect((await editorState<number[]>(page, `(ed) => ${heart(10, 40)}`)).filter(Boolean)).toHaveLength(0);
});

test("every kind of stitch: backstitch lines, French knots, partial stitches; the eraser takes one line away", async ({ page }) => {
  const segments = () => count(page, "ed.doc.layers.segments.length");
  const before = await segments();
  // the demo's backstitch entry: the pencil draws lines from corner to corner, Esc ends the chain
  await page.locator("[data-entry='12']").click();
  for (const [x, y] of [[2, 2], [6, 2], [6, 5]] as const) {
    const pt = await gridPoint(page, x, y);
    await page.mouse.click(pt.x, pt.y);
  }
  await page.keyboard.press("Escape");
  expect(await segments()).toBe(before + 2);

  await addFloss(page, "310", "French knot");
  const knot = await gridPoint(page, 10, 10);
  await page.mouse.click(knot.x, knot.y);
  expect(await count(page, "ed.doc.layers.knots.length")).toBe(1);

  // a partial stitch in the top-left corner of a cell
  await page.locator("[data-entry='1']").click();
  await page.keyboard.press("q");
  const corner = await cellPoint(page, 3, 12), zoom = await count(page, "ed.state.viewport.zoom");
  await page.mouse.click(corner.x - zoom * 0.3, corner.y - zoom * 0.3);
  expect(await count(page, "ed.doc.layers.partials.size")).toBe(1);
  expect(await count(page, "ed.doc.layers.stitches[12 * 60 + 3]")).toBe(0);

  // the eraser pointed at the middle of the first line removes only that line
  await page.keyboard.press("e");
  const mid = await gridPoint(page, 4, 2);
  await page.mouse.move(mid.x, mid.y);
  await page.mouse.click(mid.x, mid.y);
  expect(await segments()).toBe(before + 1);
});

test("free software: ☰ ▸ Source code links to the source", async ({ page }) => {
  await openAppMenu(page);
  await expect(page.getByRole("menuitem", { name: /^Source code/ })).toContainText("AGPL-3.0");
});

test("Pattern ▸ Open… leads to the patterns page (SPEC §15.36)", async ({ page }) => {
  await pretendSignedIn(page);
  await page.keyboard.press("ControlOrMeta+s");
  await fileAction(page, "Open…");
  await page.waitForURL(/\/patterns$/);
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("shows the demo pattern with its key and totals", async ({ page }) => {
  await expect(page.locator("[data-entry]")).toHaveCount(13);
  await expect(page.getByTestId("totals")).toContainText("451 full");
});

test("draws with the pencil and undoes with Ctrl/⌘+Z", async ({ page }) => {
  const a = await cellPoint(page, 2, 2), b = await cellPoint(page, 6, 2);
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 4 });
  await page.mouse.up();
  await expect.poll(() => editorState<number>(page, "(ed) => ed.doc.layers.stitches.slice(122, 127).filter(Boolean).length")).toBe(5);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => editorState<number>(page, "(ed) => ed.doc.layers.stitches.slice(122, 127).filter(Boolean).length")).toBe(0);
});

test("adds a key entry through the form in the side panel", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill("666");
  await page.locator("[data-id='dmc:666']").click();
  await expect(page.getByTestId("key-preview")).toContainText("DMC 666");
  await page.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(page.getByTestId("key-form")).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(14);
});

test("the key form leaves the chart free: no modal, typed numbers fill the floss lines, no shortcuts fire", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await expect(page.locator("[aria-modal=true]")).toHaveCount(0);
  await form.getByRole("button", { name: "Blend" }).click();
  // typed into the search; Enter fills the highlighted line and moves on to the next
  for (const code of ["3865", "ecru"]) {
    await page.keyboard.type(code);
    await page.keyboard.press("Enter");
  }
  await expect(form.getByTestId("colour-line")).toHaveText([/3865/, /Ecru/]);
  expect(await editorState<string>(page, "(ed) => ed.state.tool")).toBe("pencil");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(14);
  await expect(page.locator("[data-entry]").filter({ hasText: "3865" })).toHaveCount(1);
});

test("deleting a key entry asks when it is on the chart; one that isn’t goes at once, with Undo", async ({ page }) => {
  // an entry not on the chart yet
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill("666");
  await page.locator("[data-id='dmc:666']").click();
  await page.getByRole("button", { name: "Add to key", exact: true }).click();
  const unused = page.locator("[data-entry]").filter({ hasText: "DMC 666" });
  await unused.hover();
  await unused.getByRole("button", { name: "Delete entry" }).click();
  // not on the chart: nothing to ask — it goes at once, and the message brings it back
  const dialog = page.getByRole("dialog"), toast = page.getByTestId("page-toast");
  await expect(toast).toContainText("DMC 666 removed from the key");
  await expect(dialog).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(13);
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(14);
  // Ctrl+Z while the message is up is its own: one step back, not the chart's too
  await unused.hover();
  await unused.getByRole("button", { name: "Delete entry" }).click();
  await expect(toast).toContainText("DMC 666 removed from the key");
  await page.keyboard.press("ControlOrMeta+z");
  await expect(toast).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(14);
  await expect(unused).toHaveCount(1);
  const used = page.locator("[data-entry]").filter({ hasText: "DMC 798" });
  await used.hover();
  await used.getByRole("button", { name: "Delete entry" }).click();
  await expect(dialog).toContainText("on the chart 210 times");
  await dialog.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(13);
});

test("the edit and delete buttons of a key entry show their own names", async ({ page }) => {
  const row = page.locator("[data-entry]").first();
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).hover();
  await expect(page.getByTestId("tooltip")).toHaveText("Edit entry");
  await row.getByRole("button", { name: "Delete entry" }).hover();
  await expect(page.getByTestId("tooltip")).toHaveText("Delete entry");
});

test("a picked key row shows its buttons only while pointed at or reached by the keyboard, not because it was clicked", async ({ page }) => {
  const row = page.locator("[data-entry]").nth(1);
  const actions = row.getByTestId("key-entry-actions");
  await row.click();
  await expect(row).toHaveClass(/on/);
  await expect(actions).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(actions).toBeHidden();
  // pointed at again, they're back (keyboard focus showing them: the duplicate test below)
  await row.hover();
  await expect(actions).toBeVisible();
});

test("duplicates a key entry without changing the original or shrinking its text", async ({ page }) => {
  const row = page.locator("[data-entry]").first();
  const index = Number(await row.getAttribute("data-entry"));
  const original = await editorState<Record<string, unknown>>(page, `(ed) => JSON.parse(JSON.stringify(ed.doc.key[${index}]))`);
  const actions = row.getByTestId("key-entry-actions");
  const text = row.getByTestId("key-entry-text");
  await expect(actions).toBeHidden();
  const widthBefore = await text.evaluate((el) => el.getBoundingClientRect().width);

  await row.hover();
  await expect(actions).toBeVisible();
  expect(await text.evaluate((el) => el.getBoundingClientRect().width)).toBe(widthBefore);
  await page.mouse.move(0, 0);
  await expect(actions).toBeHidden();
  await row.getByRole("button").first().focus();
  await expect(actions).toBeVisible();
  const count = await page.locator("[data-entry]").count();
  const keyLength = await editorState<number>(page, "(ed) => ed.doc.key.length");
  await actions.getByRole("button", { name: "Duplicate entry" }).click();

  const form = page.getByTestId("key-form");
  await expect(form).toHaveAttribute("aria-label", "Add to key");
  const duplicateSymbol = await form.getByTestId("symbol-quick").locator("button").first().getAttribute("data-sym");
  expect(duplicateSymbol).not.toBe(original.sym);
  await expect(form.getByRole("button", { name: "Add anyway" })).toBeVisible();
  await form.getByRole("button", { name: "Add anyway" }).click();
  await expect(form).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(count + 1);
  expect(await editorState<number>(page, "(ed) => ed.doc.key.length")).toBe(keyLength + 1);
  expect(await editorState(page, `(ed) => JSON.stringify(ed.doc.key[${index}])`)).toBe(JSON.stringify(original));
  const added = await editorState<Record<string, unknown>>(page, "(ed) => JSON.parse(JSON.stringify(ed.doc.key.at(-1)))");
  expect({ ...added, sym: undefined }).toEqual({ ...original, sym: undefined });
  expect(added.sym).toBe(duplicateSymbol);

  const addedRow = page.locator(`[data-entry='${keyLength}']`);
  await addedRow.hover();
  await addedRow.getByRole("button", { name: "Edit entry" }).click();
  const editForm = page.getByTestId("key-form");
  await expect(editForm.getByRole("button", { name: "Save anyway" })).toBeVisible();
  const newSymbol = editForm.getByTestId("symbol-quick").locator("button").nth(1);
  const editedSymbol = await newSymbol.getAttribute("data-sym");
  await newSymbol.click();
  await editForm.getByRole("button", { name: "Save anyway" }).click();
  await expect(editForm).toHaveCount(0);
  expect(await editorState<string>(page, "(ed) => ed.doc.key[ed.doc.key.length - 1].sym")).toBe(editedSymbol);
  expect(await editorState(page, `(ed) => JSON.stringify(ed.doc.key[${index}])`)).toBe(JSON.stringify(original));
});

test("the time spent: in Versions, and small in Totals; read-only. Pattern info's fields are saved as you leave them", async ({ page }) => {
  await page.evaluate(() => {
    const ed = window.__xbird!;
    ed.doc.spent = (2 * 60 + 5) * 60_000;
    ed.changed();
  });
  await expect(page.getByTestId("totals").getByTestId("time-spent-small")).toContainText("Time spent: 2 h 5 min");
  await page.getByTestId("rail-versions").click();
  const time = page.getByTestId("versions-panel").getByTestId("time-spent");
  await expect(time).toContainText("Time spent on this design");
  await expect(time).toContainText("2 h 5 min");
  await expect(time.locator("input")).toHaveCount(0);
  await page.getByTestId("rail-info").click();
  const info = page.getByTestId("info-panel");
  await expect(info.getByTestId("time-spent")).toHaveCount(0);
  await info.getByLabel("Author (designer)").fill("A. Designer");
  await info.getByLabel("Author (designer)").press("Enter");
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.meta.designer")).toBe("A. Designer");
});

test("holding Alt picks an entry from the chart and returns to the previous tool", async ({ page }) => {
  await page.keyboard.press("e");
  const heart = await cellPoint(page, 29, 25);
  await page.keyboard.down("Alt");
  await page.mouse.click(heart.x, heart.y);
  await page.keyboard.up("Alt");
  expect(await editorState<number>(page, "(ed) => ed.state.activeEntry")).toBe(1);
  expect(await editorState<string>(page, "(ed) => ed.state.tool")).toBe("pencil");
});

test("loads a .json with a reference window that survives a reload", async ({ page }) => {
  await loadFixture(page, "1.json");
  await expect(page.locator("[data-entry]")).toHaveCount(23);
  await expect(page.getByTestId("reference-window")).toHaveCount(1);
  await page.waitForTimeout(1200);
  await page.reload();
  await expect(page.locator("[data-entry]")).toHaveCount(23);
  await expect(page.getByTestId("reference-window")).toHaveCount(1);
});

test("✕ hides a reference window and the panel shows it again; ⋯ deletes it and the toast brings it back (L15)", async ({ page }) => {
  await page.getByTestId("rail-references").click();
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("ref-window-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  const win = page.getByTestId("reference-window"), rows = page.getByTestId("ref-windows");
  const marks = () => editorState<string | null>(page, "(ed) => ed.state.references[0]?.marks ?? null");

  // a mark, taken back and made again; the same after Clear
  const box = (await win.locator("canvas").boundingBox())!;
  await page.mouse.move(box.x + box.width / 2 - 30, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 30, box.y + box.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect.poll(marks).not.toBeNull();
  const drawn = await marks();
  await win.getByRole("button", { name: "Undo last mark" }).click();
  await expect.poll(marks).not.toBe(drawn);
  await win.getByRole("button", { name: "Redo the mark" }).click();
  await expect.poll(marks).toBe(drawn);
  // cleared at once, without a question: the message brings the marks back, and so does the window's undo
  await win.getByRole("button", { name: "Clear all marks" }).click();
  await expect.poll(marks).toBeNull();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const cleared = page.getByTestId("page-toast").filter({ hasText: "Marks on “underlay” cleared" });
  await cleared.getByRole("button", { name: "Undo" }).click();
  await expect.poll(marks).toBe(drawn);
  await win.getByRole("button", { name: "Clear all marks" }).click();
  await expect.poll(marks).toBeNull();
  await win.getByRole("button", { name: "Undo last mark" }).click();
  await expect.poll(marks).toBe(drawn);

  // ✕ asks nothing and keeps everything, after a reload too
  await win.getByRole("button", { name: "Hide the window" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(win).toHaveCount(0);
  await page.waitForTimeout(1200);
  await page.reload();
  await page.waitForFunction(() => window.__xbird?.state.ready === true);
  if (!(await rows.isVisible())) await page.getByTestId("rail-references").click();
  await expect(rows).toContainText("underlay");
  await expect(win).toHaveCount(0);
  await rows.getByRole("button", { name: "Show", exact: true }).click();
  await expect(win).toBeVisible();
  expect(await marks()).toBe(drawn);
  await rows.getByRole("button", { name: "Hide", exact: true }).click();
  await expect(win).toHaveCount(0);
  await rows.getByRole("button", { name: "Show", exact: true }).click();

  // renamed where it stands
  const more = () => rows.getByRole("button", { name: /^More for/ }).click();
  await more();
  await page.getByRole("menuitem", { name: "Rename" }).click();
  const field = rows.getByRole("textbox");
  await expect(field).toHaveValue("underlay");
  await field.fill("Key");
  await field.press("Enter");
  await expect(rows).toContainText("Key");

  // deleted: no question; the toast, or Ctrl+Z, brings it back — and Ctrl+Z takes back nothing else
  await page.keyboard.press("p");
  const c = await cellPoint(page, 3, 3);
  await page.mouse.click(c.x, c.y);
  const before = await fulls(page);
  await more();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(win).toHaveCount(0);
  const toast = page.getByTestId("page-toast");
  await expect(toast).toContainText("“Key” deleted");
  await toast.getByRole("button", { name: "Bring back" }).click();
  await expect(win).toHaveCount(1);
  expect(await marks()).toBe(drawn);
  await more();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(win).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect(win).toHaveCount(1);
  expect(await fulls(page)).toEqual(before);
  // the same with a Ukrainian layout, where that key types я
  await more();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(win).toHaveCount(0);
  await page.evaluate(() => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "я", code: "KeyZ", ctrlKey: true, bubbles: true, cancelable: true })));
  await expect(win).toHaveCount(1);
  expect(await fulls(page)).toEqual(before);
  // the toast gone, Ctrl+Z is the chart's again
  await expect(toast).toHaveCount(0);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => fulls(page)).not.toEqual(before);
  await expect(win).toHaveCount(1);
});

test("marks a cell ambiguous with A without touching the chart", async ({ page }) => {
  await expect(page.getByText(/ambiguous/)).toHaveCount(0);
  const c = await cellPoint(page, 3, 3);
  await page.mouse.move(c.x, c.y);
  await page.keyboard.press("a");
  await expect(page.getByText("1 ambiguous")).toBeVisible();
  expect(await editorState<number>(page, "(ed) => ed.doc.layers.stitches[3 * 60 + 3]")).toBe(0);
});

test("flips the chart and undoes it in one step", async ({ page }) => {
  // the bird's beak (entry 6): the frame around it is symmetric, the bird isn't
  const before = await editorState<number>(page, "(ed) => ed.doc.layers.stitches.indexOf(6)");
  await page.getByRole("button", { name: "Transform ▾" }).click();
  await page.getByRole("menuitem", { name: "Flip horizontal" }).click();
  await expect.poll(() => editorState<number>(page, "(ed) => ed.doc.layers.stitches.indexOf(6)")).not.toBe(before);
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => editorState<number>(page, "(ed) => ed.doc.layers.stitches.indexOf(6)")).toBe(before);
});

test("switches to Ukrainian", async ({ page }) => {
  await openAppMenu(page);
  await page.getByTestId("language").getByRole("radio", { name: "Українська" }).click();
  await expect(page).toHaveURL(/\/uk\/editor$/);
  await expect(page.locator("html")).toHaveAttribute("lang", "uk");
});

test("Pattern ▾ › Export opens above the chart, with submenus", async ({ page }) => {
  await page.setViewportSize({ width: 1000, height: 800 });
  const chooser = page.waitForEvent("filechooser");
  await fileAction(page, "Open .xbird work file…");
  await (await chooser).setFiles("tests/fixtures/1.oxs");
  await expect(page.locator("[data-entry]")).toHaveCount(12);
  await page.getByRole("button", { name: /^Design ▾$/ }).click();
  await page.getByRole("menuitem", { name: /^Chart images/ }).hover();
  await expect(page.getByRole("menuitem", { name: "Chart image — symbols only, for printing (PNG)" })).toBeInViewport();
  await expect(page.getByRole("menuitem", { name: "Shopping list (CSV)" })).toBeInViewport();
});

test("shows what you are drawing with, including held tools", async ({ page }) => {
  const name = page.getByTestId("current-tool-name");
  await expect(name).toContainText("Draw");
  await page.keyboard.press("e");
  await expect(name).toContainText("Eraser");
  await page.keyboard.down("Alt");
  await expect(name).toContainText("Picker");
  await page.keyboard.up("Alt");
  await expect(name).toContainText("Eraser");
});

test("tooltips appear quickly and the native one is suppressed", async ({ page }) => {
  const draw = page.getByRole("button", { name: "Draw (P)" });
  // its key stands apart, on a ground of its own; on a busy machine the toolbar may still settle under the
  // pointer just after loading — then pointed at again
  await expect(async () => {
    await draw.hover();
    await expect(page.getByTestId("tooltip")).toHaveText("DrawP", { timeout: 1500 });
  }).toPass({ timeout: 8000 });
  await page.mouse.move(5, 500);
  await expect(page.getByTestId("tooltip")).toHaveCount(0);
  await expect(draw).toHaveAttribute("title", "Draw (P)");
});

test("on a short screen the open tool scrolls on its own, below the key", async ({ page }) => {
  await page.setViewportSize({ width: 1300, height: 640 });
  // what to buy comes from the worker a moment later, above the note
  await expect(page.getByTestId("buy-threads")).toBeVisible();
  const note = page.locator("[data-section=totals]").getByText("tails and ease included");
  await note.scrollIntoViewIfNeeded();
  await expect(note).toBeInViewport();
  // the key stays where it was
  await expect(page.locator("[data-entry]").first()).toBeInViewport();
});

test("moves pictures stored the old way (inline data URLs) into the image store", async ({ page }) => {
  // a stitch: the demo becomes a pattern of its own, kept over a reload
  const cell = await cellPoint(page, 2, 2);
  await page.mouse.click(cell.x, cell.y);
  await page.waitForTimeout(800);
  const id = await editorState<string>(page, "(ed) => ed.doc.id");
  const png = fixtureDataUrl("underlay.png");
  await page.evaluate(async ([pid, src]) => {
    const db = await new Promise<IDBDatabase>((ok, ko) => { const r = indexedDB.open("xbird-guest"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
    await new Promise((ok) => {
      const tx = db.transaction("underlays", "readwrite");
      tx.objectStore("underlays").put({ src, imageW: 40, imageH: 20, crop: { x: 0, y: 0, w: 40, h: 20 }, rect: { x: 1, y: 1, w: 40, h: 20 }, opacity: 0.5, behind: true, visible: true, tool: "move" }, pid);
      tx.oncomplete = ok;
    });
    db.close();
  }, [id, png] as const);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect.poll(() => editorState<boolean>(page, "(ed) => !!ed.state.underlayImage")).toBe(true);
  expect(await editorState<string>(page, "(ed) => ed.state.underlay.image")).toMatch(/^img:/);
});

test("highlighting fades every entry except the selected one", async ({ page }) => {
  const toggle = page.getByTestId("highlight-toggle");
  await page.keyboard.press("v");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  expect(await editorState<boolean>(page, "(ed) => ed.state.highlight")).toBe(false);
});

test("whole kinds of stitches can be hidden from the view box, and shown again", async ({ page }) => {
  const toggle = page.getByTestId("groups-toggle");
  await toggle.click();
  const pop = page.getByTestId("groups-pop");
  // only the kinds the demo has: no fractional stitches or knots on offer
  await expect(pop.getByRole("checkbox")).toHaveCount(3);
  await expect(pop.getByText("Fractional stitches")).toHaveCount(0);
  // "Show all" is always in the header, greyed out until something is hidden: the box doesn't move
  const showAll = pop.getByRole("button", { name: "Show all" });
  await expect(showAll).toBeDisabled();
  await settled(pop);
  const before = await pop.boundingBox();
  await page.getByTestId("group-beads").uncheck();
  await page.getByTestId("group-backstitch").uncheck();
  await expect(showAll).toBeEnabled();
  expect(await pop.boundingBox()).toEqual(before);
  expect(await editorState<string[]>(page, "(ed) => ed.state.hiddenGroups")).toEqual(["beads", "backstitch"]);
  await expect(toggle).toHaveAttribute("title", "2 kinds of stitches hidden");
  await page.keyboard.press("Escape");
  await expect(pop).toBeHidden();
  await toggle.click();
  // a hidden kind stays on offer even when the chart no longer has any
  await editorState(page, "(ed) => { ed.doc.layers.segments.length = 0; ed.changed(); return 0; }");
  await expect(page.getByTestId("group-backstitch")).toBeVisible();
  await pop.getByRole("button", { name: "Show all" }).click();
  await expect(page.getByTestId("group-backstitch")).toHaveCount(0);
  expect(await editorState<string[]>(page, "(ed) => ed.state.hiddenGroups")).toEqual([]);
  // a click elsewhere closes it
  await page.getByTestId("totals").click();
  await expect(pop).toBeHidden();
});

test("the quick-start guide opens on the first visit only, highlights what it explains, and reopens from the menu", async ({ page }) => {
  await openEditor(page, "uk", { firstVisit: true });
  const guide = page.getByTestId("guide");
  await expect(guide).toContainText("перенабір");
  await guide.getByRole("button", { name: "Далі" }).click();
  await expect(guide).toContainText("1. Новий дизайн");
  // the step opens the menu on the option it talks about
  await expect(page.getByRole("menuitem", { name: /^Порожній дизайн/ })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(guide).toContainText("2. Ключ");
  // photo windows are added in References: the step points at its icon in the side panel's bar
  await expect(page.getByTestId("rail-references")).toBeVisible();
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await page.keyboard.press("Escape");
  await expect(guide).toHaveCount(0);
  await expect(page.getByRole("menuitem")).toHaveCount(0);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect(guide).toHaveCount(0);
  await menuAction(page, "app", "Як зробити перенабір");
  await expect(guide).toBeVisible();
  for (let i = 0; i < 4; i++) await guide.getByRole("button", { name: "Далі" }).click();
  await expect(guide).toContainText("4. Автозаповнення");
  await expect(page.locator('[data-guide="tool-autofill"]')).toBeVisible();
  for (let i = 0; i < 6; i++) await guide.getByRole("button", { name: "Далі" }).click();
  // the last step: checking what your app reads (SPEC §15.51), its page shown in ☰ (signed out), the page a click away
  await expect(guide).toContainText("10. Чи прочитає ваш застосунок?");
  await expect(page.getByRole("menuitem", { name: "Перевірка застосунку", exact: true })).toBeVisible();
  const opened = page.context().waitForEvent("page");
  await guide.getByTestId("guide-link").click();
  await expect(await opened).toHaveURL(/\/uk\/check$/);
  for (let i = 0; i < 2; i++) await guide.getByRole("button", { name: /^(Далі|До вишивання)$/ }).click();
  await expect(guide).toHaveCount(0);
});

test("feature tips: once after the first image behind the chart, and for the first photo window", async ({ page }) => {
  await page.evaluate(() => ["underlay", "reference"].forEach((t) => localStorage.removeItem(`xbird.tipSeen.${t}`)));
  const guide = page.getByTestId("guide");
  let chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  await expect(guide).toHaveCount(0); // not over the straighten dialog
  await page.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click();
  await expect(guide).toContainText("Quick image editing");
  await guide.getByRole("button", { name: "Got it" }).click();
  chooser = page.waitForEvent("filechooser");
  await page.getByTestId("ref-window-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  await expect(guide).toContainText("A photo, scan or PDF in its own window");
  await guide.getByRole("button", { name: "Next" }).click();
  await expect(guide).toContainText("Mark what’s already done");
  await guide.getByRole("button", { name: "Got it" }).click();
  chooser = page.waitForEvent("filechooser");
  await page.getByTestId("ref-window-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  await expect(page.getByTestId("reference-window")).toHaveCount(2);
  await expect(guide).toHaveCount(0);
});

test("brush size takes one click", async ({ page }) => {
  await page.getByRole("button", { name: "Brush 3×3" }).click();
  expect(await editorState<number>(page, "(ed) => ed.state.brush")).toBe(3);
});

test("the side panel hides and shows from the header button", async ({ page }) => {
  const toggle = page.getByTestId("panel-toggle");
  await toggle.click();
  await expect(page.locator("aside")).toBeHidden();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("aside")).toBeVisible();
});

test("the side panel can be resized and keeps its width", async ({ page }) => {
  const aside = page.locator("aside");
  const before = (await aside.boundingBox())!.width;
  const handle = (await page.getByTestId("side-resizer").boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + 200);
  await page.mouse.down();
  await page.mouse.move(handle.x - 120, handle.y + 200, { steps: 4 });
  await page.mouse.up();
  const after = (await aside.boundingBox())!.width;
  expect(after).toBeGreaterThan(before + 100);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  expect((await aside.boundingBox())!.width).toBeCloseTo(after, 0);
});

test("the keyboard button left of ☰ lists every shortcut, under it; again or Esc closes it", async ({ page }) => {
  const button = page.getByTestId("shortcuts-button");
  await button.click();
  const list = page.getByTestId("shortcuts");
  await expect(list).toBeVisible();
  await expect(list).toContainText("Fit to screen");
  // the filled rectangle; turning a special stitch back is ⇧R too
  await expect(list.getByText("⇧R").first()).toBeVisible();
  expect((await list.boundingBox())!.y).toBeGreaterThan((await button.boundingBox())!.y);
  await button.click();
  await expect(list).toHaveCount(0);
  await button.click();
  await page.keyboard.press("Escape");
  await expect(list).toHaveCount(0);
});

test("the status bar shows the colour being drawn with; the view switch sits with the zoom", async ({ page }) => {
  await expect(page.getByTestId("status-entry")).toContainText("DMC 798");
  await page.keyboard.press("2");
  await expect(page.getByTestId("status-entry")).toContainText("DMC 820");
  await page.getByRole("group", { name: "Chart view" }).getByRole("button", { name: "Symbols" }).click();
  expect(await editorState<string>(page, "(ed) => ed.state.view")).toBe("symbols");
});

test("opens in Ukrainian by default", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/uk$/);
  await expect(page.getByTestId("landing")).toBeVisible();
});

test("the landing is light, in the colour of the stored theme", async ({ page }) => {
  const landing = page.getByTestId("landing"), html = page.locator("html");
  await page.goto("/en");
  await expect(landing).toHaveAttribute("data-theme", "937-light");
  await page.evaluate(() => localStorage.setItem("xbird.look", "550-dark"));
  await page.reload();
  await expect(landing).toHaveAttribute("data-theme", "550-light");
  await landing.getByRole("link", { name: "Українська" }).click();
  await expect(page).toHaveURL(/\/uk$/);
  await expect(landing).toHaveAttribute("data-theme", "550-light");
  // the theme itself stays, for the other pages
  await expect(html).toHaveAttribute("data-theme", "550-dark");
});

test("puts a reference image behind the chart and keeps it after a reload", async ({ page }) => {
  const chooser = page.waitForEvent("filechooser");
  await page.getByTestId("rail-references").click();
  await page.getByTestId("underlay-add").click();
  await (await chooser).setFiles("tests/fixtures/underlay.png");
  await page.getByTestId("straighten").getByRole("button", { name: "Use as it is" }).click();
  const panel = page.getByTestId("underlay-panel");
  await expect(panel).toBeVisible();
  await expect(page.getByText(/Editing the image behind the chart/)).toBeVisible();
  const a = await cellPoint(page, 30, 30), b = await cellPoint(page, 33, 30);
  const before = await editorState<number>(page, "(ed) => ed.state.underlay.rect.x");
  await page.mouse.move(a.x, a.y);
  await page.mouse.down();
  await page.mouse.move(b.x, b.y, { steps: 3 });
  await page.mouse.up();
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.x")).toBeCloseTo(before + 3, 0);
  await panel.getByLabel("Behind stitches").check();
  await page.waitForTimeout(1000);
  await page.reload();
  await expect(page.getByTestId("underlay-panel").getByLabel("Behind stitches")).toBeChecked();
  const download = page.waitForEvent("download");
  await saveFile(page, "xbird");
  const doc = JSON.parse(readFileSync(await (await download).path(), "utf8"));
  expect(doc.underlay).toMatchObject({ behind: true, imageW: 40, imageH: 20 });
  // the edit toggle by the zoom; zoomed in, the edit frame stretches the photo with one side pinned
  const toggle = page.getByTestId("underlay-edit");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  // it sits left of the zoom buttons, away from "fit to window", so the two aren't mixed up
  const toggleBox = (await toggle.boundingBox())!, zoomOut = (await page.getByRole("button", { name: "Zoom out" }).boundingBox())!, fit = (await page.getByRole("button", { name: "Fit", exact: false }).last().boundingBox())!;
  expect(toggleBox.x + toggleBox.width).toBeLessThanOrEqual(zoomOut.x);
  expect(zoomOut.x).toBeLessThan(fit.x);
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  const r = doc.underlay.rect as { x: number; y: number; w: number; h: number };
  await page.evaluate(([cx, cy]) => {
    const ed = window.__xbird!;
    const z = 40;
    ed.store.setState({ viewport: { zoom: z, offX: (ed.viewport.width + 26) / 2 - 26 - cx! * z, offY: (ed.viewport.height + 26) / 2 - 26 - cy! * z } });
  }, [r.x + r.w / 2, r.y + r.h / 2]);
  const frame = await editorState<{ x: number; y: number; w: number; h: number }>(page, "(ed) => ed.underlay.frame()");
  const box = (await page.getByTestId("chart").boundingBox())!;
  const w0 = await editorState<number>(page, "(ed) => ed.state.underlay.rect.w");
  await page.mouse.move(box.x + frame.x + frame.w, box.y + frame.y + frame.h / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + frame.x + frame.w + 40, box.y + frame.y + frame.h / 2, { steps: 4 });
  await page.mouse.up();
  // the photo's own west side stays put; its east side moves out
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.x")).toBeCloseTo(r.x, 6);
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.w")).toBeGreaterThan(w0);
  await page.keyboard.press("ControlOrMeta+z");
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.w")).toBeCloseTo(w0, 6);
  // 10 px inside the frame's side still takes the side (the cursor says so), and the photo is stretched, not moved
  const f2 = await editorState<{ x: number; y: number; w: number; h: number }>(page, "(ed) => ed.underlay.frame()");
  await page.mouse.move(box.x + f2.x + f2.w / 2, box.y + f2.y + f2.h / 2);
  await expect(page.getByTestId("chart")).toHaveCSS("cursor", "move");
  await page.mouse.move(box.x + f2.x + f2.w - 10, box.y + f2.y + f2.h / 2 + 30);
  await expect(page.getByTestId("chart")).toHaveCSS("cursor", "ew-resize");
  expect(await editorState<string>(page, "(ed) => ed.state.underlayHot")).toBe("e");
  await page.mouse.down();
  await page.mouse.move(box.x + f2.x + f2.w + 20, box.y + f2.y + f2.h / 2 + 30, { steps: 3 });
  await page.mouse.up();
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.x")).toBeCloseTo(r.x, 6);
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rect.w")).toBeGreaterThan(w0);
  await page.keyboard.press("ControlOrMeta+z");
  // a slight turn with ] and the side panel's angle field; 0° resets
  await page.keyboard.press("]");
  await page.keyboard.press("]");
  await expect(page.getByTestId("underlay-rotation")).toHaveValue("0.4");
  await page.getByTestId("underlay-rotation").fill("-1.5");
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rotation")).toBeCloseTo(-1.5, 6);
  await page.getByRole("button", { name: "0°" }).click();
  expect(await editorState<number>(page, "(ed) => ed.state.underlay.rotation")).toBe(0);
  // the photo's top-left corner in view, the rest beyond: its side handles are out of reach, so the frame is there
  const u = await editorState<{ x: number; y: number }>(page, "(ed) => ed.state.underlay.rect");
  await page.evaluate(([x, y]) => window.__xbird!.store.setState({ viewport: { zoom: 40, offX: 40 - x! * 40, offY: 40 - y! * 40 } }), [u.x, u.y]);
  expect(await editorState(page, "(ed) => ed.underlay.frame()")).not.toBeNull();
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});

test("the theme is picked in the menu, applies at once and stays after a reload", async ({ page }) => {
  const html = page.locator("html"), floss = (name: string) => page.getByRole("radio", { name, exact: true });
  await expect(html).not.toHaveAttribute("data-theme");
  await openAppMenu(page);
  await expect(floss("937, green")).toHaveAttribute("aria-checked", "true");
  await expect(floss("Light (B5200)")).toHaveAttribute("aria-checked", "true");
  // two choices: a colour keeps light or dark, light or dark keeps the colour
  await floss("550, violet").click();
  await expect(html).toHaveAttribute("data-theme", "550-light");
  await floss("Dark (310)").click();
  await expect(html).toHaveAttribute("data-theme", "550-dark");
  await expect(floss("550, violet")).toHaveAttribute("aria-checked", "true");
  // the chart around the fabric follows; floss colours are data and don't
  await expect.poll(() => editorState<string>(page, "(ed) => ed.theme.stageBackground")).toBe("#171425");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "550-dark");
  await openAppMenu(page);
  await floss("797, blue").click();
  await expect(html).toHaveAttribute("data-theme", "797-dark");
});

test("a theme of the version before is read as its new one, and an old tab still open can't undo the choice", async ({ page }) => {
  const html = page.locator("html"), store = (theme: string) => page.evaluate((v) => localStorage.setItem("xbird.theme", v), theme);
  await store("terracotta");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "900-light");
  await openAppMenu(page);
  await page.getByRole("radio", { name: "3350, pink", exact: true }).click();
  await page.getByRole("radio", { name: "Dark (310)" }).click();
  // the old version saves "terracotta" each time it draws, over anything it doesn't know
  await store("terracotta");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "3350-dark");
  await store("olive");
  await page.reload();
  await expect(html).toHaveAttribute("data-theme", "3350-dark");
});

test("the chart is the same in all ten looks: fabric, floss, symbols and grid", async ({ page }) => {
  test.slow();
  await page.mouse.move(2, 2);
  // what lies inside the fabric
  const chart = () => page.evaluate(async () => {
    const ed = window.__xbird!;
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const c = document.querySelector<HTMLCanvasElement>("[data-testid=chart]")!, k = c.width / c.clientWidth;
    // the fabric starts after the rulers (26 px)
    const { zoom } = ed.state.viewport, offX = ed.state.viewport.offX + 26, offY = ed.state.viewport.offY + 26, { w, h } = ed.doc;
    const x = Math.max(offX, 40), y = Math.max(offY, 40), right = Math.min(offX + w * zoom, c.clientWidth - 40), bottom = Math.min(offY + h * zoom, c.clientHeight - 40);
    const d = c.getContext("2d")!.getImageData(Math.ceil((x + 4) * k), Math.ceil((y + 4) * k), Math.floor((right - x - 8) * k), Math.floor((bottom - y - 8) * k)).data;
    let hash = 0;
    const seen = new Set<number>();
    for (let i = 0; i < d.length; i += 4) {
      const v = (d[i]! << 16) | (d[i + 1]! << 8) | d[i + 2]!;
      hash = (hash * 31 + v) | 0;
      seen.add(v);
    }
    return { hash, size: d.length, colours: seen.size > 5 };
  });
  const first = await chart();
  expect(first.colours).toBe(true);
  for (const look of ["797-light", "550-light", "3350-light", "900-light", "937-dark", "797-dark", "550-dark", "3350-dark", "900-dark"]) {
    await page.evaluate((v) => {
      document.documentElement.dataset.theme = v;
      (window.__xbird as unknown as { refreshChrome(): void }).refreshChrome();
    }, look);
    expect(await chart(), look).toEqual(first);
  }
});

test("switching the language keeps the theme, without reloading the page", async ({ page }) => {
  await openAppMenu(page);
  await page.getByRole("radio", { name: "550, violet", exact: true }).click();
  await page.getByRole("radio", { name: "Dark (310)" }).click();
  await page.keyboard.press("Escape");
  await page.evaluate(() => ((window as unknown as { stillHere: boolean }).stillHere = true));
  await openAppMenu(page);
  await page.getByTestId("language").getByRole("radio", { name: "Українська" }).click();
  await expect(page).toHaveURL(/\/uk\/editor$/);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "550-dark");
  await expect.poll(() => editorState<string>(page, "(ed) => ed.theme.stageBackground")).toBe("#171425");
  expect(await page.evaluate(() => (window as unknown as { stillHere?: boolean }).stillHere)).toBe(true);
  await openAppMenu(page);
  await expect(page.getByRole("radio", { name: /^550, / })).toHaveAttribute("aria-checked", "true");
});

test("key form icons stay visible: white floss on a contrasting tile, line styles in the dark theme", async ({ page }) => {
  // the middle pixel of a canvas, and one near its top-left corner
  const pixels = (canvas: import("@playwright/test").Locator) =>
    canvas.evaluate((c: HTMLCanvasElement) => {
      const g = c.getContext("2d")!, at = (x: number, y: number) => [...g.getImageData(Math.round(x), Math.round(y), 1, 1).data];
      return { mid: at(c.width / 2, c.height / 2), corner: at(c.width * 0.2, c.height * 0.2) };
    });
  await openAppMenu(page);
  await page.getByRole("radio", { name: "550, violet", exact: true }).click();
  await page.getByRole("radio", { name: "Dark (310)" }).click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form"), search = form.getByRole("searchbox");
  await search.fill("B5200");
  await search.press("Enter");
  // half cross in white: a white diagonal on a darker tile, not white on the white fabric
  const half = await pixels(form.getByTestId("stitch-type").getByRole("radio").nth(1).locator("canvas"));
  expect(half.mid.slice(0, 3)).toEqual([255, 255, 255]);
  expect(half.corner[0]).toBeLessThan(160);
  // backstitch line styles are drawn in the theme's text colour: light on dark
  await form.getByRole("radio", { name: "Backstitch" }).click();
  const line = form.getByTestId("symbol-quick").locator("canvas").first();
  const drawn = await line.evaluate((c: HTMLCanvasElement) => {
    const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let max = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 3]! > 100) max = Math.max(max, d[i]!);
    return max;
  });
  expect(drawn).toBeGreaterThan(200);
});

/** The pencil of a row of the key, there while it is pointed at. */
async function editEntry(page: Page) {
  const row = page.locator("[data-entry]").first();
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).click();
}

test("a row of the key has no hint over the next one, and a double click only chooses it (redesign 4b, T1)", async ({ page }) => {
  const row = page.locator("[data-entry]").nth(1);
  await expect(row.locator("button").first()).not.toHaveAttribute("title", /./);
  await row.locator("button").first().dblclick();
  await expect(row.locator("button").first()).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("key-form")).toHaveCount(0);
});

test("the key form picks a symbol from the quick row or from All…, by group", async ({ page }) => {
  await editEntry(page);
  const form = page.getByTestId("key-form");
  // pressed in the short row, it stays in its place; one taken from All… comes first
  const second = form.getByTestId("symbol-quick").locator("button").nth(1), sym = (await second.getAttribute("data-sym"))!;
  await second.click();
  await expect(second).toHaveAttribute("aria-pressed", "true");
  await expect(second).toHaveAttribute("data-sym", sym);
  await form.getByTestId("symbol-button").click();
  await page.getByRole("tab", { name: "Decorative" }).click();
  await page.locator("[data-symbol-pop] [data-sym='sym:club']").click();
  await expect(page.locator("[data-symbol-pop]")).toHaveCount(0);
  await expect(form.getByTestId("symbol-quick").locator("button").first()).toHaveAttribute("data-sym", "sym:club");
  await expect(form.getByTestId("symbol-quick").locator("[data-sym='sym:club']")).toHaveAttribute("aria-pressed", "true");
  await expect(form.getByTestId("entry-type").getByRole("radio", { name: "Cross stitch" })).toHaveAttribute("aria-checked", "true");
});

test("Replace key… in a selection: lists like the key — what the selection has, what it can become; arrows and Enter replace", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Replace key…" }).click();
  const from = page.getByTestId("replace-from"), to = page.getByTestId("replace-to");
  // only what the selection has, each with how many; the list has the keyboard
  await expect(from.getByRole("listbox")).toBeFocused();
  await expect(from.getByRole("option").first()).toContainText(/\d/);
  const fromKey = async () => Number(await from.getByRole("option", { selected: true }).getAttribute("data-entry"));
  const first = await fromKey();
  await page.keyboard.press("ArrowDown");
  expect(await fromKey()).not.toBe(first);
  await page.keyboard.press("ArrowUp");
  expect(await fromKey()).toBe(first);
  // what it becomes: entries of the same kind only, never itself; nothing chosen yet, so nothing to replace
  await expect(to.locator(`[data-entry="${first}"]`)).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Replace", exact: true })).toBeDisabled();
  const target = to.getByRole("option").first();
  const toKey = Number(await target.getAttribute("data-entry"));
  await target.click();
  await page.keyboard.press("Enter");
  await expect(from).toHaveCount(0);
  const count = (k: number) => editorState<number>(page, `(ed) => ed.selection.keyCounts().get(${k}) ?? 0`);
  expect(await count(first)).toBe(0);
  expect(await count(toKey)).toBeGreaterThan(0);
});

test("the selection bar can deselect without changing anything, and clears cells by name", async ({ page }) => {
  await page.keyboard.press("ControlOrMeta+a");
  const deselect = page.getByRole("button", { name: "Deselect" });
  await expect(deselect).toBeVisible();
  await deselect.click();
  await expect(deselect).toHaveCount(0);
  expect(await editorState<boolean>(page, "(ed) => !!ed.state.selection")).toBe(false);
  await expect(page.getByTestId("totals")).toContainText("451 full");
  expect(await editorState<boolean>(page, "(ed) => ed.state.canUndo")).toBe(false);
  await page.keyboard.press("ControlOrMeta+a");
  await page.getByRole("button", { name: "Clear cells" }).click();
  await expect(page.getByTestId("totals")).toContainText("0 full");
});

test("a long key can be searched, sorted and grouped by type; a short one stays a plain list", async ({ page }) => {
  // the demo's key is long; a new pattern's empty one is short
  await expect(page.getByTestId("key-tools")).toBeVisible();
  await editorState(page, `(ed) => ed.commands.run("file.create", { name: "Blank", w: 10, h: 10, count: 14, keepKey: false }, true)`);
  await expect(page.getByTestId("key-tools")).toHaveCount(0);
  await loadFixture(page, "1.json");
  const tools = page.getByTestId("key-tools");
  await expect(tools).toBeVisible();
  // the search takes all the room the sorting and the grouping leave
  const at = async (l: Locator) => (await l.boundingBox())!;
  const field = await at(tools.getByRole("searchbox").locator("..")), sorting = await at(tools.getByRole("combobox").locator(".."));
  expect(sorting.x - (field.x + field.width)).toBeLessThanOrEqual(9);
  // grouped by type, in the order of the key form
  await expect(page.locator("[data-key-group]").first()).toHaveAttribute("data-key-group", "thread");
  const total = await page.locator("[data-entry]").count();
  await tools.getByRole("searchbox").fill("310");
  await expect(page.locator("[data-entry]").first()).toContainText("DMC 310");
  expect(await page.locator("[data-entry]").count()).toBeLessThan(total);
  await tools.getByRole("searchbox").fill("no such thread");
  await expect(page.getByText("Nothing in the key matches.")).toBeVisible();
  await tools.getByRole("searchbox").fill("");
  // collapsing a group hides its entries; ungrouping shows one plain list again
  await page.locator("[data-key-group=thread] button").first().click();
  expect(await page.locator("[data-entry]").count()).toBeLessThan(total);
  await tools.getByRole("button", { name: "Group by type" }).click();
  await expect(page.locator("[data-key-group]")).toHaveCount(0);
  await expect(page.locator("[data-entry]")).toHaveCount(total);
  await choose(tools.getByRole("combobox"), "number");
  await expect(page.locator("[data-entry]").first()).toContainText("DMC B5200");
});

test("a symbol can be drawn by hand from a few shapes, is kept in the file, and can't get too complex", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await editEntry(page);
  await page.getByTestId("symbol-draw").click();
  const drawer = page.getByTestId("symbol-drawer"), use = drawer.getByRole("button", { name: "Use this symbol" });
  await expect(use).toBeDisabled();
  await settled(drawer); // it rises for 0.3 s: measured where it stays
  const box = (await page.getByTestId("draw-area").boundingBox())!;
  const drag = async (a: [number, number], b: [number, number]) => {
    await page.mouse.move(box.x + 24 + a[0] * 20, box.y + 24 + a[1] * 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 24 + b[0] * 20, box.y + 24 + b[1] * 20, { steps: 3 });
    await page.mouse.up();
  };
  const shape = (name: string | RegExp) => drawer.getByRole("radio", { name, exact: typeof name === "string" }).click();
  const paint = (name: string) => drawer.getByRole("radiogroup", { name: "Paint" }).getByRole("radio", { name }).click();
  await paint("Outline");
  await drag([1, 1], [11, 11]);
  await shape("Triangle");
  await paint("Filled");
  await drawer.getByRole("radio", { name: "Pointing down" }).click();
  await drag([4, 4], [8, 8]);
  await shape(/^Arrow/);
  await drag([2, 11], [10, 11]);
  await drag([5, 5], [5, 5]); // a click draws nothing
  await expect(page.getByTestId("draw-count")).toHaveText("3 of 8 shapes");
  // lines and arrows can't be outlines, an arrow can't be cut out
  await expect(drawer.getByRole("radiogroup", { name: "Paint" }).getByRole("radio", { name: "Outline" })).toBeDisabled();
  await expect(drawer.getByRole("radiogroup", { name: "Paint" }).getByRole("radio", { name: "Cut out" })).toBeDisabled();
  // the guardrail: after eight shapes the grid takes no more
  for (let n = 0; n < 5; n++) await drag([n, 0], [n + 3, 3]);
  await expect(page.getByTestId("draw-count")).toContainText("8 shapes is the most");
  for (let n = 0; n < 5; n++) await drawer.getByRole("button", { name: "Remove last" }).click();
  await use.click();
  await expect(drawer).toHaveCount(0);
  await page.getByRole("button", { name: "Save changes" }).click();
  const sym = "draw:o11bb;T4488d;a2bab";
  expect(await editorState<string>(page, "(ed) => ed.doc.key[1].sym")).toBe(sym);
  // it travels in the pattern file and comes back
  const download = page.waitForEvent("download");
  await saveFile(page, "xbird");
  const doc = JSON.parse(readFileSync((await (await download).path())!, "utf8"));
  expect(doc.pal[0].sym).toBe(sym);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  expect(await editorState<string>(page, "(ed) => ed.doc.key[1].sym")).toBe(sym);
});

test("a cut-out removes what is under it: filled circle, then a star cut out of it; examples teach it", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await editEntry(page);
  await page.getByTestId("symbol-draw").click();
  const drawer = page.getByTestId("symbol-drawer");
  await settled(drawer); // it rises for 0.3 s: measured where it stays
  const box = (await page.getByTestId("draw-area").boundingBox())!;
  const drag = async (a: [number, number], b: [number, number]) => {
    await page.mouse.move(box.x + 24 + a[0] * 20, box.y + 24 + a[1] * 20);
    await page.mouse.down();
    await page.mouse.move(box.x + 24 + b[0] * 20, box.y + 24 + b[1] * 20, { steps: 3 });
    await page.mouse.up();
  };
  const paint = (name: string) => drawer.getByRole("radiogroup", { name: "Paint" }).getByRole("radio", { name }).click();
  // a cut with nothing under it is outlined on the grid, but the symbol can't be used yet
  await paint("Cut out");
  await drawer.getByRole("radio", { name: "Star", exact: true }).click();
  await drag([2, 2], [10, 10]);
  await expect(page.getByTestId("draw-cuts")).toBeVisible();
  await expect(page.getByTestId("draw-count")).toContainText("needs something to cut");
  await expect(drawer.getByRole("button", { name: "Use this symbol" })).toBeDisabled();
  await drawer.getByRole("button", { name: "Clear" }).click();
  await paint("Filled");
  await drawer.getByRole("radio", { name: "Circle", exact: true }).click();
  await drag([0, 0], [12, 12]);
  await paint("Cut out");
  await drawer.getByRole("radio", { name: "Star", exact: true }).click();
  await drag([2, 2], [10, 10]);
  await drawer.getByRole("button", { name: "Use this symbol" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  expect(await editorState<string>(page, "(ed) => ed.doc.key[1].sym")).toBe("draw:O00cc;!P22aa");
  // an example loads a ready drawing to look at and change
  await editEntry(page);
  await page.getByTestId("symbol-draw").click();
  await drawer.locator("[data-example=squareHole]").click();
  await expect(page.getByTestId("draw-count")).toHaveText("2 of 8 shapes");
  await drawer.getByRole("button", { name: "Use this symbol" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  expect(await editorState<string>(page, "(ed) => ed.doc.key[1].sym")).toBe("draw:S00cc;!O3399");
});

test("the side panel's bar: one section at a time below the key, closed by its ✕, its height set with the handle; remembered", async ({ page }) => {
  const head = (id: string) => page.getByTestId(`section-${id}`);
  // Totals is there to start with
  await expect(head("totals")).toBeVisible();
  // another icon: its section takes Totals' place
  await page.getByTestId("rail-fabric").click();
  await expect(head("fabric")).toBeVisible();
  await expect(head("totals")).toHaveCount(0);
  await expect(page.getByTestId("rail-fabric")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("rail-totals")).toHaveAttribute("aria-pressed", "false");
  // the handle sets the height; it's kept
  const handle = (await page.getByTestId("section-resizer").boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + 3);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2, handle.y - 60, { steps: 4 });
  await page.mouse.up();
  const tall = await page.locator("[data-section=fabric]").evaluate((el) => el.parentElement!.getBoundingClientRect().height);
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect(head("fabric")).toBeVisible();
  expect(await page.locator("[data-section=fabric]").evaluate((el) => el.parentElement!.getBoundingClientRect().height)).toBeCloseTo(tall, 0);
  // ✕ (or its icon again): no section, the key has the panel
  await head("fabric").getByRole("button", { name: "Close" }).click();
  await expect(page.locator("[data-testid^=section-]")).toHaveCount(0);
});

test("chart checks are opt-in, run on demand, and their findings can be stepped through and ignored", async ({ page }) => {
  await page.evaluate(() => {
    const ed = window.__xbird!;
    ed.doc.layers.stitches[25 * ed.doc.w + 27] = 0; // a hole inside the heart
    ed.changed();
  });
  await page.getByTestId("rail-checks").click();
  const panel = page.getByTestId("checks-panel");
  await expect(page.getByTestId("checks-run")).toBeDisabled();
  // its size stands on its line, what it means under both, from the tick's edge
  const at = async (l: Locator) => (await l.boundingBox())!;
  const [tick, size, hint] = [await at(panel.getByRole("checkbox", { name: "Empty cells" })), await at(panel.getByRole("combobox").first()), await at(panel.getByText("Small holes in the stitching"))];
  expect(Math.abs(size.y + size.height / 2 - tick.y - tick.height / 2)).toBeLessThanOrEqual(1);
  expect([hint.x, hint.y >= size.y + size.height]).toEqual([tick.x, true]);
  await panel.getByRole("checkbox", { name: "Empty cells" }).check();
  await page.getByTestId("checks-run").click();
  const results = page.getByTestId("checks-results");
  await expect(results.locator("[data-check-group=holes] li > button:first-child")).toHaveText(["Column 28, row 26"]);
  await page.getByRole("button", { name: "Next finding" }).click();
  await expect(page.getByTestId("checks-position")).toHaveText("1 / 1");
  // the choice is remembered; the results say when the chart changed
  await page.keyboard.press("p");
  const box = (await page.getByTestId("chart").boundingBox())!;
  await page.mouse.click(box.x + 60, box.y + 60);
  await expect(results.getByText("The chart has changed")).toBeVisible();
  await results.getByRole("button", { name: "Ignore for now" }).click();
  await expect(results.getByText("The check found nothing.")).toBeVisible();
  await expect(results.locator("[data-bird=done][data-size=sm]")).toBeVisible();
  // the section stays open and the chosen check stays chosen after a reload
  await page.reload();
  await expect(page.getByTestId("checks-panel").getByRole("checkbox", { name: "Empty cells" })).toBeChecked();
  // lone stitches: its options come with it, each with words saying what it is; remembered too
  const checksPanel = page.getByTestId("checks-panel");
  await expect(checksPanel.getByTestId("lone-reach")).toHaveCount(0);
  await checksPanel.getByRole("checkbox", { name: "Lone stitches" }).check();
  await expectChosen(checksPanel.getByLabel("Group size"), "1");
  await expect(checksPanel.getByRole("checkbox", { name: "Also when it stands alone on empty fabric" })).toBeChecked();
  await choose(checksPanel.getByLabel("None of its colour"), { label: "within 3 cells" });
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("xbird.checks")!).lone.reach)).toBe(3);
});

test("finds symbols in one 10 × 10 block of the photo behind the chart, and fills them on Accept", async ({ page }) => {
  const keys = await autofillPhoto(page);
  // Autofill sits in the toolbar (and Shift+F), in a group of its own before the drawing tools
  const toolbarButtons = await page.getByTestId("toolbar").getByRole("button").evaluateAll((bs) => bs.map((b) => b.getAttribute("aria-label") ?? ""));
  expect(toolbarButtons.findIndex((n) => n.startsWith("Autofill"))).toBeLessThan(toolbarButtons.findIndex((n) => n.startsWith("Draw")));
  await page.getByTestId("toolbar").getByRole("button", { name: /^Autofill/ }).click();
  // the chosen floss is shown as not in use
  await expect(page.getByTestId("status-entry")).toHaveAttribute("data-idle", "true");
  await expect(page.getByTestId("match-bar")).toContainText("click the 10 × 10 block");
  const p = await cellPoint(page, 5, 5);
  await page.mouse.move(p.x, p.y);
  await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId("match-count")).toHaveText("4 symbols found");
  // pointing at Decline brings up the tip, without a click
  await page.getByTestId("match-decline").hover();
  await expect(page.getByTestId("match-tip")).toContainText("Stitch a few more cells by hand");
  // the preview's own view: one click to symbols only, and remembered
  const viewBtn = page.getByTestId("match-view");
  await expect(viewBtn).toHaveAttribute("aria-pressed", "false");
  await viewBtn.click();
  await expect(viewBtn).toHaveAttribute("aria-pressed", "true");
  expect(await page.evaluate(() => localStorage.getItem("xbird.autofillView"))).toBe("symbols");
  expect(await editorState<string>(page, "(ed) => ed.state.view")).toBe("both");
  // held down, the proposals step aside to show the photo
  const peek = (await page.getByTestId("match-peek").boundingBox())!;
  await page.mouse.move(peek.x + peek.width / 2, peek.y + peek.height / 2);
  await page.mouse.down();
  expect(await editorState<boolean>(page, "(ed) => ed.state.matchPeek")).toBe(true);
  await page.mouse.up();
  expect(await editorState<boolean>(page, "(ed) => ed.state.matchPeek")).toBe(false);
  // the block moved to the far right of the chart: the bar stays whole, clear of the side panel
  await page.evaluate(() => {
    const ed = window.__xbird!;
    const z = ed.state.viewport.zoom;
    ed.store.setState({ viewport: { zoom: z, offX: ed.viewport.width - 26 - 10 * z, offY: 60 } });
  });
  const chartBox = (await page.getByTestId("chart").boundingBox())!, barBox = (await page.getByTestId("match-bar").boundingBox())!;
  expect(barBox.x + barBox.width).toBeLessThanOrEqual(chartBox.x + chartBox.width);
  expect(barBox.x).toBeGreaterThanOrEqual(chartBox.x);
  // holding Alt: the picker shows as the tool, Autofill steps aside
  await page.keyboard.down("Alt");
  await expect(page.getByTestId("match-bar")).toHaveCount(0);
  await expect(page.getByTestId("toolbar").getByRole("button", { name: /^Pick a key entry/ })).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.up("Alt");
  await expect(page.getByTestId("match-bar")).toBeVisible();
  await page.getByTestId("match-accept").click();
  // on to the next block, still in Autofill
  await expect(page.getByTestId("match-count")).toHaveCount(0);
  await expect(page.getByTestId("match-bar")).toContainText("click the 10 × 10 block");
  const [a, b] = keys;
  expect(await editorState<number[]>(page, "(ed) => [...ed.doc.layers.stitches.slice(0, 8)]")).toEqual([a, b, a, b, a, 0, b, 0]);
  // editing the image pauses it, and the whole toolbar
  await page.keyboard.press("u");
  await expect(page.getByTestId("toolbar")).toHaveAttribute("aria-disabled", "true");
  await expect(page.getByTestId("match-bar")).toContainText("waits while you edit the image");
  // really off (redesign L17): no button takes a press or the focus; the bar says why
  const tools = page.getByTestId("toolbar").getByRole("button");
  expect(await tools.evaluateAll((all) => all.filter((b) => !(b as HTMLButtonElement).disabled).length)).toBe(0);
  await expect(page.getByTestId("toolbar")).toHaveAccessibleDescription(/The tools wait while you edit the image/);
  await page.keyboard.press("u");
  await expect(page.getByTestId("toolbar")).toHaveAttribute("aria-disabled", "false");
  await expect(page.getByTestId("toolbar").getByRole("button", { name: /^Draw/ })).toBeEnabled();
  expect(await editorState<string>(page, "(ed) => ed.state.tool")).toBe("autofill");
  // what it learned is saved with the pattern
  expect(await editorState<number>(page, "(ed) => Object.keys(ed.doc.samples).length")).toBe(2);
});

test("a backstitch has its own line colour for the Symbols view and the print PDF: black or a vibrant one", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await form.getByRole("radio", { name: "Backstitch" }).click();
  const ink = form.getByTestId("line-ink");
  // the demo has a solid black line: a new line is solid in the next colour (SPEC §2.5)
  await expect(ink.getByRole("radio", { name: "Red" })).toHaveAttribute("aria-checked", "true");
  await ink.getByRole("radio", { name: "Blue" }).click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  const added = () => editorState<string | undefined>(page, "(ed) => ed.doc.key[ed.doc.key.length - 1].ink");
  expect(await added()).toBe("#3A5BD9");
  // changed when editing: the colours are all there is, no picker
  const row = page.locator(`[data-entry='${await editorState<number>(page, "(ed) => ed.doc.key.length - 1")}']`);
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).click();
  await expect(form.getByTestId("line-ink").locator("input")).toHaveCount(0);
  await form.getByTestId("line-ink").getByRole("radio", { name: "Green" }).click();
  await form.getByRole("button", { name: "Save changes" }).click();
  expect(await added()).toBe("#2E9E44");
  // only backstitch has it
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await expect(form.getByTestId("line-ink")).toHaveCount(0);
});

test("floss + bead can be sewn between cells: on a grid point, placed like a French knot", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  // a cross stitch has 3 ways, floss + bead a 4th
  await expect(form.getByTestId("stitch-type").getByRole("radio")).toHaveCount(3);
  await form.getByRole("radio", { name: "Floss + bead" }).click();
  await expect(form.getByTestId("stitch-type").getByRole("radio")).toHaveCount(4);
  await form.getByTestId("stitch-type").getByRole("radio", { name: /^Between cells/ }).click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
  const k = await editorState<number>(page, "(ed) => ed.state.activeEntry");
  expect(await editorState<string>(page, `(ed) => ed.doc.key[${k}].st`)).toBe("point");
  // the pencil puts it on the nearest grid point, as for a knot
  const before = await editorState<number>(page, "(ed) => ed.doc.layers.knots.length");
  const pt = await gridPoint(page, 5, 5);
  await page.mouse.click(pt.x, pt.y);
  expect(await editorState<object>(page, "(ed) => ed.doc.layers.knots.at(-1)")).toEqual({ x: 5, y: 5, k });
  expect(await editorState<number>(page, "(ed) => ed.doc.layers.knots.length")).toBe(before + 1);
  await expect(page.locator(`[data-entry='${k}']`)).toContainText(/between cells.*1\s*beads/);
});

test("a plain bead sits in its cell, or between cells like a French knot", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await form.getByRole("radio", { name: "Bead", exact: true }).click();
  const placement = form.getByTestId("bead-placement");
  await expect(placement.getByRole("radio")).toHaveCount(2);
  await expect(placement.getByRole("radio", { name: "In a cell" })).toHaveAttribute("aria-checked", "true");
  await placement.getByRole("radio", { name: /^Between cells/ }).click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  const k = await editorState<number>(page, "(ed) => ed.state.activeEntry");
  const pt = await gridPoint(page, 7, 7);
  await page.mouse.click(pt.x, pt.y);
  expect(await editorState<object>(page, "(ed) => ed.doc.layers.knots.at(-1)")).toEqual({ x: 7, y: 7, k });
  await expect(page.locator(`[data-entry='${k}']`)).toContainText(/between cells.*1\s*beads/);
});

test("the key list keeps its place across the key form, and shows a new entry when it was at the bottom", async ({ page }) => {
  // a long key, so the list scrolls
  await page.evaluate(() => {
    type Ed = { doc: { key: unknown[] }; state: { symbols: string[] }; changed(o: object): void };
    const ed = (window.__xbird as unknown as Ed);
    const codes = ["150", "151", "152", "153", "154", "155", "156", "157", "158", "159", "160", "161", "162", "163", "164", "165", "166", "167", "168", "169", "170", "171"];
    codes.forEach((c, i) => ed.doc.key.push({ t: "thread", src: `dmc:${c}`, n: 2, st: "full", sym: ed.state.symbols[40 + i] }));
    ed.changed({ keys: true });
  });
  // the key gets the panel's height (the edited row then stays fully in view where the test puts it)
  await page.getByTestId("rail-totals").click();
  await settled(page.getByTestId("key-list").locator("xpath=ancestor::aside"));
  const list = page.getByTestId("key-list");
  const scroll = () => list.evaluate((el) => ({ top: el.scrollTop }));
  // in the middle: editing an entry brings the list back to the same place
  await list.evaluate((el) => (el.scrollTop = 200));
  const row = page.locator("[data-entry='17']");
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).click();
  await page.getByTestId("key-form").getByRole("button", { name: "Save changes" }).click();
  expect((await scroll()).top).toBe(200);
  // at the bottom: a new entry, and the list shows it
  await list.evaluate((el) => (el.scrollTop = el.scrollHeight));
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill("666");
  await page.locator("[data-id='dmc:666']").click();
  await page.getByTestId("key-form").getByRole("button", { name: "Add to key", exact: true }).click();
  // the new entry is in view, wherever its group puts it
  const added = page.locator(`[data-entry='${await editorState<number>(page, "(ed) => ed.state.activeEntry")}']`);
  await expect(added).toContainText("666");
  await expect(added).toBeInViewport({ ratio: 1 });
});

test("a photo window moves with two fingers and zooms with a pinch, like the chart, and never zooms the page", async ({ page }) => {
  await loadFixture(page, "1.json");
  const win = page.getByTestId("reference-window"), canvas = win.locator("canvas");
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  const view = () => editorState<{ s: number; tx: number; ty: number }>(page, "(ed) => ed.state.references[0].view");
  const before = await view();
  // two fingers: a small-step wheel with no Ctrl — the photo moves, its zoom stays
  await page.mouse.wheel(12, 30);
  await expect.poll(async () => (await view()).ty).toBeCloseTo(before.ty - 30, 0);
  expect((await view()).s).toBe(before.s);
  // a pinch: Ctrl + wheel — the photo zooms, the page doesn't
  const moved = await view();
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -8);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await view()).s).toBeGreaterThan(moved.s);
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);
  // still so after the window was minimised and opened again (its picture is drawn anew then)
  await win.getByTitle("Minimise").click();
  await win.getByTitle("Minimise").click();
  const again = await view(), b2 = (await win.locator("canvas").boundingBox())!;
  await page.mouse.move(b2.x + b2.width / 2, b2.y + b2.height / 2);
  await page.keyboard.down("Control");
  await page.mouse.wheel(0, -8);
  await page.keyboard.up("Control");
  await expect.poll(async () => (await view()).s).toBeGreaterThan(again.s);
  expect(await page.evaluate(() => window.visualViewport?.scale ?? 1)).toBe(1);
});

test("a two-finger move on the chart stays a move, even when a pause bundles its steps into a big one", async ({ page }) => {
  const zoom = () => editorState<number>(page, "(ed) => ed.state.viewport.zoom");
  const before = await zoom();
  await page.evaluate(async () => {
    const c = document.querySelector("[data-testid=chart]")!, b = c.getBoundingClientRect();
    const send = (deltaY: number, deltaX = 0) => c.dispatchEvent(new WheelEvent("wheel", { deltaX, deltaY, clientX: b.left + 300, clientY: b.top + 300, bubbles: true, cancelable: true }));
    for (let i = 0; i < 5; i++) send(6.5, 0.5);
    // the page was busy for a moment: the browser hands over one big, whole step
    await new Promise((ok) => setTimeout(ok, 120));
    send(96);
    send(6.5);
  });
  expect(await zoom()).toBe(before);
});

test("two fingers sideways move the chart, never the browser back or forward", async ({ page }) => {
  for (const el of ["html", "body"]) expect(await page.locator(el).evaluate((e) => getComputedStyle(e).overscrollBehaviorX)).toBe("none");
  // and the chart takes the sideways gesture itself
  const handled = await page.evaluate(() => {
    const c = document.querySelector("[data-testid=chart]")!, b = c.getBoundingClientRect();
    const e = new WheelEvent("wheel", { deltaX: -40.5, deltaY: 0, clientX: b.left + 200, clientY: b.top + 200, bubbles: true, cancelable: true });
    c.dispatchEvent(e);
    return e.defaultPrevented;
  });
  expect(handled).toBe(true);
});

test("Autofill's guides: what it needs the first time it's picked, and its buttons with the first results", async ({ page }) => {
  await page.evaluate(() => ["autofill", "autofillReview"].forEach((t) => localStorage.removeItem(`xbird.tipSeen.${t}`)));
  await autofillPhoto(page);
  const guide = page.getByTestId("guide");
  await page.keyboard.press("Shift+F");
  await expect(guide).toContainText("Autofill: before you start");
  await expect(guide).toContainText("only sees the symbols it has already learned");
  await expect(guide).toContainText("Make every key symbol look exactly like the paper chart’s");
  await guide.getByRole("button", { name: "Next" }).click();
  await expect(guide).toContainText("Line the block up first");
  await guide.getByRole("button", { name: "Next" }).click();
  await expect(guide).toContainText("Helpful, not perfect");
  await guide.getByRole("button", { name: "Got it" }).click();
  await expect(guide).toHaveCount(0);
  // the first results: the bar explained
  const p = await cellPoint(page, 5, 5);
  await page.mouse.click(p.x, p.y);
  await expect(guide).toContainText("What Autofill found");
  await guide.getByRole("button", { name: "Next" }).click();
  await expect(guide).toContainText("Look closer");
  await guide.getByRole("button", { name: "Got it" }).click();
  // once only
  await page.getByTestId("match-decline").click();
  await page.keyboard.press("p");
  await page.keyboard.press("Shift+F");
  await page.mouse.click(p.x, p.y);
  await expect(page.getByTestId("match-count")).toBeVisible();
  await expect(guide).toHaveCount(0);
});

test("the first time an entry is added, a tip on symbols: draw your own, as on the paper chart — most useful with Autofill", async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("xbird.tipSeen.keyEntry"));
  const guide = page.getByTestId("guide");
  // editing an entry doesn't bring it up
  const row = page.locator("[data-entry]").first();
  await row.hover();
  await row.getByRole("button", { name: "Edit entry" }).click();
  await expect(page.getByTestId("key-form")).toBeVisible();
  await expect(guide).toHaveCount(0);
  await page.getByTestId("key-form").getByRole("button", { name: "Cancel" }).click();
  // adding one does, with the symbol row and the draw button outlined
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await expect(guide).toContainText("A symbol for every entry");
  await expect(guide).toContainText("works best when every symbol looks exactly like the one on the paper chart");
  await guide.getByRole("button", { name: "Got it" }).click();
  await expect(guide).toHaveCount(0);
  await page.getByTestId("key-form").getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await expect(page.getByTestId("key-form")).toBeVisible();
  await expect(guide).toHaveCount(0);
});

test("☰ ▸ Toolbar hides the line, rectangle and fill tools, and remembers it; partial stitches are the pattern's (SPEC §15.63)", async ({ page }) => {
  const toolbar = page.getByTestId("toolbar");
  await expect(toolbar.getByRole("button", { name: "Line (L)", exact: true })).toBeVisible();
  await openAppMenu(page);
  const options = page.getByTestId("toolbar-options");
  await expect(options.getByLabel("Hide fractional stitches")).toHaveCount(0);
  await options.getByLabel("Hide line, rectangle and fill tools").check();
  await page.keyboard.press("Escape");
  await expect(toolbar.getByRole("button", { name: "Line (L)", exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole("button", { name: "Fill area (F)", exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole("button", { name: /^Partial stitches/ })).toBeVisible();
  // the tools themselves still work from the keyboard
  await page.keyboard.press("l");
  await expect(page.getByTestId("current-tool-name")).toContainText("Line");
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await expect(toolbar.getByRole("button", { name: "Line (L)", exact: true })).toHaveCount(0);
  await openAppMenu(page);
  await page.getByTestId("toolbar-options").getByLabel("Hide line, rectangle and fill tools").uncheck();
  await expect(toolbar.getByRole("button", { name: "Line (L)", exact: true })).toBeVisible();
});

test("thread brands: chosen for a new pattern, one tab each in the picker, your own threads added and changed there; a used brand stays", async ({ page }) => {
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog");
  // Simple: DMC; then several brands — DMC and one of one's own
  await choose(dialog.getByTestId("uses-threads-mode"), "several");
  const threads = dialog.getByTestId("materials-threads");
  await threads.getByRole("button", { name: "Your own" }).click();
  await dialog.getByPlaceholder("Brand name").fill("Kreinik");
  await dialog.getByPlaceholder("Brand name").press("Enter");
  await expect(threads.getByRole("button", { name: "Kreinik" })).toHaveAttribute("aria-pressed", "true");
  await dialog.getByRole("button", { name: "Create" }).click();
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  let menu = await openBrands(page);
  await expect(menu.locator("[data-brand]")).toHaveText([/^DMC/, /^Kreinik/]);
  await menu.locator('[data-brand="Kreinik"]').click();
  await expect(page.getByText("No Kreinik threads yet")).toBeVisible();
  // your own thread, in the brand chosen
  await page.getByRole("button", { name: "+ Custom thread" }).click();
  const form = page.getByTestId("thread-form");
  await expect(form.getByLabel("Brand")).toHaveValue("Kreinik");
  await form.getByLabel("Code").fill("032");
  await form.getByLabel("Name").fill("Pearl");
  await form.getByRole("button", { name: "Add" }).click();
  await page.getByTestId("key-form").getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(page.locator("[data-entry]")).toHaveCount(1);
  await expect(page.locator("[data-entry]")).toContainText("Kreinik 032");
  // changed from the picker: the key follows
  const entry = page.locator("[data-entry]");
  await entry.hover();
  await entry.getByRole("button", { name: /^Edit/ }).click();
  await page.locator("[data-id^='custom:']").hover();
  await page.getByRole("button", { name: "Change 032" }).click();
  await page.getByTestId("thread-form").getByLabel("Name").fill("Pearl gold");
  await page.getByTestId("thread-form").getByRole("button", { name: "Save" }).click();
  await expect(page.getByTestId("key-form")).toContainText(/Kreinik 032\s*Pearl gold/);
  // duplicated: the same brand, name and colour; a code of its own
  await page.locator("[data-id^='custom:']").hover();
  await page.getByRole("button", { name: "Duplicate 032" }).click();
  await expect(page.getByTestId("thread-form").getByLabel("Name")).toHaveValue("Pearl gold");
  await expect(page.getByTestId("thread-form").getByLabel("Code")).toHaveValue("");
  await page.getByTestId("thread-form").getByLabel("Code").fill("033");
  await page.getByTestId("thread-form").getByRole("button", { name: "Add" }).click();
  await expect(page.locator("[data-id^='custom:']")).toHaveCount(2);
  await expect(page.getByTestId("key-form")).toContainText(/Kreinik 033\s*Pearl gold/);
  await page.locator("[data-id^='custom:']", { hasText: "032" }).click();
  // Kreinik is used now: it can't be removed; DMC can
  menu = await openBrands(page);
  await expect(menu.locator('[data-brand="Kreinik"]')).toContainText("in the key");
  await expect(menu.getByRole("button", { name: "Remove Kreinik from this design" })).toHaveCount(0);
  await menu.getByRole("button", { name: "Remove DMC from this design" }).click();
  await expect(menu.locator("[data-brand]")).toHaveText([/^Kreinik/]);
  await page.keyboard.press("Escape");
  await page.getByTestId("key-form").getByRole("button", { name: "Close" }).click();
  await expect(page.locator("[data-entry]")).toContainText("Pearl gold");
});

test("a built-in floss or bead can be duplicated as one's own: same brand, name and colour, a new code", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await page.locator("[data-id='dmc:310']").hover();
  await page.getByRole("button", { name: "Duplicate 310" }).click();
  const tf = page.getByTestId("thread-form");
  await expect(tf.getByLabel("Name")).toHaveValue("Black");
  await expect(tf.getByLabel("Code")).toHaveValue("");
  await tf.getByLabel("Code").fill("310b");
  await tf.getByRole("button", { name: "Add" }).click();
  await expect(form).toContainText(/310b\s*Black/);
  // a Mill Hill bead the same way
  await form.getByRole("radio", { name: "Bead", exact: true }).click();
  await page.locator("[data-id='bead:00557']").hover();
  await page.getByRole("button", { name: "Duplicate 00557" }).click();
  await expect(page.getByTestId("thread-form").getByLabel("Name")).toHaveValue("Old Gold");
  await page.getByTestId("thread-form").getByLabel("Code").fill("557x");
  await page.getByTestId("thread-form").getByRole("button", { name: "Add" }).click();
  await expect(form).toContainText(/557x\s*Old Gold/);
});

test("bead brands: Mill Hill and Preciosa in the brand menu, a finish filter, your own bead brand joins them", async ({ page }) => {
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await form.getByRole("radio", { name: "Bead", exact: true }).click();
  let menu = await openBrands(page);
  await expect(menu.locator("[data-brand]")).toHaveText([/^Mill Hill/, /^Preciosa/]);
  await menu.locator('[data-brand="Preciosa"]').click();
  menu = await openBrands(page);
  await menu.locator('[data-series="Opaque - Matt"]').click();
  await expect(page.locator("[data-id='preciosa:13600/33139001']")).toBeVisible();
  await expect(page.locator("[data-id='preciosa:13600']")).toHaveCount(0);
  // a brand of your own, typed under Add a brand: chosen, and the form for its first bead
  menu = await openBrands(page);
  await menu.getByRole("combobox", { name: "Add a brand" }).fill("Toho");
  await menu.getByRole("combobox", { name: "Add a brand" }).press("Enter");
  const tf = page.getByTestId("thread-form");
  await expect(tf.getByLabel("Brand")).toHaveValue("Toho");
  await tf.getByLabel("Code").fill("25");
  await tf.getByRole("button", { name: "Add" }).click();
  menu = await openBrands(page);
  await expect(menu.locator("[data-brand]")).toHaveText([/^Mill Hill/, /^Preciosa/, /^Toho/]);
  await page.keyboard.press("Escape");
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(page.locator("[data-entry]").last()).toContainText("Toho 25");
});

test("backstitch can be off: crosses only — the key form has no kind selector at all; with special stitches on, there is one again (SPEC §15.63, §15.65)", async ({ page }) => {
  await fileAction(page, "New", "Blank design…");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("new-uses").getByRole("switch", { name: "Backstitch" })).toBeChecked();
  await dialog.getByTestId("new-uses").getByRole("switch", { name: "Backstitch" }).uncheck();
  await dialog.getByRole("button", { name: "Create" }).click();
  expect(await editorState<boolean>(page, "(ed) => !!ed.doc.noBack")).toBe(true);
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await expect(form.getByTestId("entry-type")).toHaveCount(0);
  await form.getByRole("button", { name: "Cancel" }).click();
  await page.getByTestId("rail-materials").click();
  await page.getByTestId("materials").getByRole("switch", { name: "Special stitches" }).check();
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  // the kinds: cross and, last, special stitches; only the chosen one shows its word
  await expect(form.getByTestId("entry-type").getByRole("radio")).toHaveText(["Cross", ""]);
  await expect(form.getByTestId("entry-type").getByRole("radio", { name: "Special stitch" })).toBeVisible();
});

test("Totals: each thread's stitches, metres and skeins, worked out off the main thread; the ease and a wooden base change them (SPEC §15.67)", async ({ page }) => {
  const threads = page.getByTestId("buy-threads");
  const row = threads.locator("tbody tr").filter({ hasText: "DMC 798" });
  await expect(row.locator("td").nth(1)).toHaveText("210");
  const metres = async () => Number((await row.locator("td").nth(2).textContent())!.replace(",", "."));
  const before = await metres();
  await page.getByTestId("ease").fill("50");
  await page.getByTestId("ease").press("Enter");
  await expect.poll(metres).toBeCloseTo(before * 1.5 / 1.1, 0);
  await page.getByTestId("rail-fabric").click();
  await page.getByTestId("base").locator("[data-base='wood']").click();
  await page.getByTestId("rail-totals").click();
  await expect.poll(metres).toBeGreaterThan(before * 1.5);
  // beads: their count and packs
  await expect(page.getByTestId("buy-beads").locator("tbody tr").first().locator("td")).toHaveCount(3);
});

test("side panel ▸ This pattern uses ▸ Save as preset: kept for new patterns (SPEC §15.64)", async ({ page }) => {
  await page.getByTestId("rail-materials").click();
  const panel = page.getByTestId("materials");
  await panel.getByTestId("save-preset").getByRole("button").click();
  await panel.getByPlaceholder("Preset name").fill("Demo set");
  await panel.getByPlaceholder("Preset name").press("Enter");
  // said as a toast (B65)
  await expect(page.getByRole("status").filter({ hasText: "Saved as “Demo set”" })).toBeVisible();
  await expect(panel.getByTestId("save-preset").getByRole("button")).toBeDisabled();
  await fileAction(page, "New", "Blank design…");
  await page.getByTestId("presets").getByRole("radio", { name: /Demo set/ }).click();
  await expect(page.getByTestId("new-uses").getByRole("switch", { name: "French knots" })).toBeChecked();
});

test("signed out, the first own thread: a tip on where it's kept, and what an account adds (SPEC §15.39)", async ({ page }) => {
  await page.evaluate(() => localStorage.removeItem("xbird.tipSeen.ownColours"));
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await page.getByRole("button", { name: "+ Custom thread" }).click();
  const guide = page.getByTestId("guide");
  await expect(guide).toContainText("Threads and beads of your own");
  await expect(guide).toContainText("inside this design");
  await guide.getByRole("button", { name: "Got it" }).click();
  // once only
  await page.getByTestId("own-back").click();
  await page.getByRole("button", { name: "+ Custom thread" }).click();
  await expect(guide).toHaveCount(0);
});

test("tip of the day: once the editor is calm, a tip new to this person; Show me points at the place; ☰ brings it back (SPEC §15.60)", async ({ page }) => {
  await page.evaluate(() => localStorage.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2000-01-01", day: null, off: false, offAt: Date.now(), shown: {}, used: { "draw.toggleOverride": [1, 0] } })));
  await page.reload();
  const card = page.getByTestId("tip-card");
  await expect(card).toBeVisible({ timeout: 15_000 });
  // the most hidden first
  await expect(card).toHaveAttribute("data-tip", "replace-in-selection");
  await expect(card.getByTestId("tip-more")).toHaveAttribute("href", "/en/help/draw#replace-in-selection");
  await card.getByTestId("tip-next").click();
  // override has been used: its tip is skipped
  await expect(card).toHaveAttribute("data-tip", "picker");
  await card.getByTestId("tip-show").click();
  await expect(page.locator("[class*=ring]")).toHaveCount(1);
  await card.getByRole("button", { name: "Close" }).click();
  await expect(card).toHaveCount(0);
  const state = await editorState<{ day: string; shown: Record<string, number> }>(page, "(ed) => ed.tips.state");
  expect(Object.keys(state.shown)).toEqual(["replace-in-selection", "picker"]);
  expect(state.day).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  await openAppMenu(page);
  await page.getByRole("menuitem", { name: /^Tip of the day/ }).click();
  // the next one not seen yet
  await expect(card).toHaveAttribute("data-tip", "ambiguous");
});

test("Fabric: either a generic base or a real fabric from the catalogue — never both; the grid has its own section (SPEC §15.69)", async ({ page }) => {
  await openEditor(page);
  await page.getByTestId("rail-fabric").click();
  const panel = page.locator("[data-section=fabric]");
  // generic to start with: base, count, thickness, colour
  await expect(panel.getByTestId("fabric-generic")).toHaveAttribute("aria-checked", "true");
  // a design made before has its cream cloth
  await expect(panel.getByTestId("fabric-clear")).not.toBeChecked();
  await expect(panel.getByTestId("base")).toBeVisible();
  await expect(panel.getByTestId("fabric-sizes")).toHaveCount(0);
  // the catalogue: its fabric picked first
  await panel.getByTestId("fabric-catalogue").click();
  await page.getByTestId("fabric-pick-search").fill("lugana");
  await page.getByTestId("fabric-pick-list").getByRole("option", { name: /Lugana 25 ct · 101/ }).click();
  await page.getByRole("radio", { name: "over two (12.5 ct)" }).click();
  await page.getByRole("button", { name: "Use this fabric" }).click();
  await expect(panel.getByTestId("real-fabric")).toContainText("Zweigart Lugana 25 ct · 101");
  await expect(panel.getByTestId("real-fabric-count")).toHaveText("Count: 12.5 ct");
  await expect(panel.getByTestId("base")).toHaveCount(0);
  await expect(panel.getByTestId("thickness")).toHaveCount(0);
  expect(await editorState<[number, string]>(page, "(ed) => [ed.doc.count, ed.doc.fabricRef.id]")).toEqual([12.5, "fabric:zweigart-3835/101"]);
  // back to generic: the real fabric let go, its count kept
  await panel.getByTestId("fabric-generic").click();
  await expect(panel.getByTestId("real-fabric")).toHaveCount(0);
  await expectChosen(panel.getByTestId("fabric-count"), "12.5");
  expect(await editorState<unknown>(page, "(ed) => ed.doc.fabricRef ?? null")).toBeNull();
  // the grid, the size and the numbering: a section of their own
  await page.getByTestId("rail-grid").click();
  await expect(page.getByTestId("fabric-sizes")).toBeVisible();
  await expect(page.locator("[data-section=grid]").getByRole("button", { name: "Resize…" })).toBeVisible();
});

for (const [locale, name, less, more, cutBy] of [["en", "Margins, cm each side", "Decrease", "Increase", "."], ["uk", "Поля, см з кожного боку", "Зменшити", "Збільшити", ","]] as const)
  test(`Grid & size: the margins are seen, stepped and typed, and what to cut follows; emptied, the default is back (${locale}, SPEC §15.67)`, async ({ page }) => {
    await openEditor(page, locale);
    await page.getByTestId("rail-grid").click();
    const margin = page.getByTestId("margin"), stepper = page.getByRole("group", { name }), cut = page.getByTestId("fabric-cut").locator("p b").first();
    const width = async () => Number((await cut.textContent())!.replace(",", "."));
    const kept = () => editorState<number | null>(page, "(ed) => ed.doc.margin ?? null");
    await expect(margin).toHaveValue("5");
    // the number has its room, and nothing leaves the frame
    expect((await margin.boundingBox())!.width).toBeGreaterThan(30);
    expect(await stepper.evaluate((el) => [...el.children].every((c) => c.getBoundingClientRect().right <= el.getBoundingClientRect().right + 0.5 && c.scrollWidth <= c.clientWidth + 1))).toBe(true);
    const design = (await width()) - 10;
    await stepper.getByRole("button", { name: more }).click();
    await expect(margin).toHaveValue(`5${cutBy}5`);
    await expect.poll(width).toBeCloseTo(design + 11, 1);
    await stepper.getByRole("button", { name: less }).click();
    await expect(margin).toHaveValue("5");
    await margin.fill("8");
    await margin.press("Enter");
    await expect.poll(width).toBeCloseTo(design + 16, 1);
    expect(await kept()).toBe(8);
    await margin.fill("");
    await margin.press("Enter");
    await expect(margin).toHaveValue("5");
    expect(await kept()).toBeNull();
    await expect.poll(width).toBeCloseTo(design + 10, 1);
  });

test("the side panel's settings stand evenly, a line 44 high each, the fold's 32; groups are 20 apart", async ({ page }) => {
  await openEditor(page);
  /** The lines of a section: where each starts after the one before it, and how high it is. */
  const lines = (id: string, names: string[]) => page.locator(`[data-section=${id}]`).evaluate((el, names) => {
    const at = names.map((name) => {
      const word = [...el.querySelectorAll("label, [role=group], button, div")].filter((x) => x.firstElementChild?.textContent === name && x.getBoundingClientRect().height > 30).pop();
      return word!.getBoundingClientRect();
    });
    return at.map((r, i) => [i ? Math.round(r.top - at[i - 1]!.bottom) : 0, Math.round(r.height)]);
  }, names);
  // the section before it leaves as a still picture: only the open one is measured
  const open = async (id: string) => {
    await page.getByTestId(`rail-${id}`).click();
    await expect(page.locator("[data-section]")).toHaveCount(1);
    await expect(page.locator(`[data-section=${id}]`)).toBeVisible();
  };
  await open("fabric");
  expect(await lines("fabric", ["Base", "Count", "Thickness", "Colour"])).toEqual([[0, 44], [0, 44], [0, 44], [0, 44]]);
  await open("totals");
  await page.locator("[data-section=totals]").getByRole("button", { name: "More settings" }).click();
  await expect.poll(() => lines("totals", ["Ease", "More settings", "Tails"])).toEqual([[0, 44], [0, 32], [0, 44]]);
  await open("grid");
  expect(await lines("grid", ["First column", "First row", "Label every"])).toEqual([[0, 44], [0, 44], [0, 44]]);
  const gaps = await page.locator("[data-section=grid]").evaluate((el) => [...el.children].slice(1).map((c, i) => Math.round(c.getBoundingClientRect().top - el.children[i]!.getBoundingClientRect().bottom)));
  expect(gaps).toEqual([20, 20, 20]);
});

test("typing past a text's limit stops at it: a name 50, instructions 2000 (B68 §12)", async ({ page }) => {
  const name = page.getByRole("textbox", { name: "Design name" });
  await name.fill("N".repeat(70));
  await expect(name).toHaveValue("N".repeat(50));
  await page.getByTestId("rail-info").click();
  const info = page.getByTestId("info-panel");
  await info.getByLabel("Author (designer)").fill("D".repeat(80));
  await expect(info.getByLabel("Author (designer)")).toHaveValue("D".repeat(50));
  await info.getByLabel("Instructions").fill("I".repeat(2100));
  await expect(info.getByLabel("Instructions")).toHaveValue("I".repeat(2000));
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

test("the sync sign is in the top bar; the status bar says in words where the work is kept", async ({ page }) => {
  await expect(page.locator("header").getByTestId("sync-status")).toBeVisible();
  const bar = page.getByTestId("status-bar");
  await expect(bar.getByTestId("sync-status")).toHaveCount(0);
  // signed out: in words, the sign in the top bar says the rest
  await expect(bar.getByTestId("save-status")).toHaveText("Only in this browser");
});

test("the parts of a cross are chosen where the brush sizes are, while that tool is on", async ({ page }) => {
  const brush = page.getByRole("group", { name: "Brush size" }), parts = page.getByRole("group", { name: /^Partial stitches/ });
  await expect(brush).toBeVisible();
  await expect(parts).toHaveCount(0);
  const at = await brush.boundingBox();
  await page.locator("[data-guide=tool-partial]").click();
  await expect(brush).toHaveCount(0);
  await parts.getByRole("button", { name: "Three-quarter" }).click();
  expect(await editorState<string>(page, "(ed) => ed.state.partialKind")).toBe("threeQuarter");
  // the same place, the same width: nothing beside it moves
  const now = (await parts.boundingBox())!;
  expect(Math.abs(now.x + now.width / 2 - (at!.x + at!.width / 2))).toBeLessThan(2);
});

test("the selection's buttons stand just above what is selected, cropping last", async ({ page }) => {
  await page.keyboard.press("s");
  await dragCells(page, [18, 20], [28, 29]);
  const bar = page.getByTestId("selection-bar"), from = await cellPoint(page, 18, 20), to = await cellPoint(page, 28, 29);
  const box = (await bar.boundingBox())!;
  expect(box.y + box.height).toBeLessThan(from.y);
  expect(box.y + box.height).toBeGreaterThan(from.y - 40);
  expect(Math.abs(box.x + box.width / 2 - (from.x + to.x) / 2)).toBeLessThan(4);
  await expect(bar.getByRole("button").filter({ hasText: /\S/ }).last()).toHaveText("Crop to selection");
});

test("the toolbar shares the top row when there's room; else it goes under it, over the chart alone or across", async ({ page }) => {
  const toolbar = page.getByTestId("toolbar"), panel = page.locator("aside"), header = page.locator("header").first();
  // (the toolbar is drawn anew where it moves to)
  const top = async (l: typeof toolbar) => (await l.boundingBox())?.y ?? -1;
  await page.setViewportSize({ width: 1600, height: 900 });
  await expect.poll(() => top(toolbar)).toBeLessThan(40);
  // the chart's column holds the tools, the side panel doesn't: they stay out of the panel's way
  await page.setViewportSize({ width: 1340, height: 800 });
  await expect.poll(() => top(toolbar)).toBeGreaterThan(50);
  const bar = (await header.boundingBox())!;
  expect(await top(panel)).toBeCloseTo(bar.y + bar.height, 0);
  expect((await toolbar.boundingBox())!.x + (await toolbar.boundingBox())!.width).toBeLessThan((await panel.boundingBox())!.x);
  // narrower than the tools: the whole window's width
  await page.setViewportSize({ width: 920, height: 800 });
  await expect.poll(() => top(panel)).toBeGreaterThan((await top(toolbar)) + 30);
});

test("opened at 1440 px, signed in: the toolbar is in the top row at once", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signedInAccount(page.context());
  await page.reload();
  await expect(page.locator("header").first()).toHaveAttribute("data-place", "one");
  expect((await page.getByTestId("toolbar").boundingBox())!.y).toBeLessThan(40);
});

test("the design's name is as wide as it needs: up to the tools in one row, over the bar when they have their own; they don't move", async ({ page }) => {
  const LONG = "Калина на рушнику: весняний орнамент із птахами", TIGHT = 132;
  const name = page.getByLabel("Design name"), header = page.locator("header").first(), toolbar = page.getByTestId("toolbar");
  const width = async () => (await name.boundingBox())!.width, tools = async () => (await toolbar.boundingBox())!.x;
  const whole = () => name.evaluate((el: HTMLInputElement) => el.scrollWidth <= el.clientWidth);
  await signedInAccount(page.context());
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.reload();
  await expect(header).toHaveAttribute("data-place", "one");
  await name.fill("Bird");
  expect(await width()).toBeCloseTo(172, 0);
  const before = await tools();
  await name.fill(LONG);
  expect(await width()).toBeGreaterThan(300);
  expect(await whole()).toBe(true);
  expect(await tools()).toBeCloseTo(before, 0);
  // a full row: it gives way, but not past its least width
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(header).toHaveAttribute("data-place", "one");
  expect(await width()).toBeGreaterThanOrEqual(TIGHT);
  // the tools in a row of their own: the rest of the bar is the name's
  await page.setViewportSize({ width: 1240, height: 900 });
  await expect(header).not.toHaveAttribute("data-place", "one");
  expect(await width()).toBeGreaterThan(300);
  expect(await whole()).toBe(true);
  await name.fill("Bird");
  expect(await width()).toBeCloseTo(220, 0);
});

test("the page's ground shows round the cloth and under the rulers; panning and zooming leave no trail there", async ({ page }) => {
  expect(await page.locator("[data-editor]").evaluate((el) => getComputedStyle(el).backgroundImage)).toContain("radial-gradient");
  /** Of the pixels round the cloth, the rulers' strips aside, those that aren't see-through; and the ruler's own ground at its far end. */
  const painted = () => page.evaluate(() => new Promise<number[]>((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const ed = window.__xbird as unknown as { state: { viewport: { zoom: number; offX: number; offY: number } }; doc: { w: number; h: number } };
    const c = document.querySelector<HTMLCanvasElement>("[data-testid=chart]")!, d = c.width / c.getBoundingClientRect().width, R = 28 * d;
    const { zoom, offX, offY } = ed.state.viewport, x = (26 + offX) * d, y = (26 + offY) * d, w = ed.doc.w * zoom * d, h = ed.doc.h * zoom * d;
    const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
    let round = 0, bare = 0, ruler = 0;
    for (let j = 0; j < c.height; j += 2) for (let i = 0; i < c.width; i += 2) {
      const alpha = px[(j * c.width + i) * 4 + 3]!, onCloth = i > x - 6 && i < x + w + 6 && j > y - 6 && j < y + h + 6;
      if (i > R && j > R && !onCloth) { bare++; if (alpha) round++; }
      if (i < 20 * d && j < 20 * d && alpha) ruler++;
    }
    done([round, ruler, bare > 1000 ? 1 : 0]);
  }))));
  const box = (await page.getByTestId("chart").boundingBox())!, at = [box.x + box.width / 2, box.y + box.height / 2] as const;
  await expect.poll(painted).toEqual([0, 0, 1]);
  // dragged with the right button, frame by frame
  await page.mouse.move(...at);
  await page.mouse.down({ button: "right" });
  for (let i = 1; i <= 12; i++) {
    await page.mouse.move(at[0] + i * 14, at[1] - i * 9);
    expect(await painted()).toEqual([0, 0, 1]);
  }
  await page.mouse.up({ button: "right" });
  await page.mouse.wheel(0, 240);
  await expect.poll(painted).toEqual([0, 0, 1]);
});

for (const [locale, width] of [["uk", 1440], ["en", 1440], ["uk", 1240]] as const)
  test(`the bar stands where the pages' stands: the logo, the sync sign, ☰ and the account, ${locale} at ${width}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signedInAccount(page.context());
    /** Left, top, right and bottom of the logo and of the last three things (sync, ☰, account); the editor's panel button aside. */
    const places = async (path: string) => {
      await page.goto(path);
      const bar = page.locator("header").first();
      await expect(bar.getByTestId("account")).toBeVisible();
      await expect(bar.getByTestId("sync-status")).toBeVisible();
      return bar.evaluate((el) => {
        const all = [...el.querySelectorAll("a, button")].filter((b) => b.getBoundingClientRect().width && b.getAttribute("data-testid") !== "panel-toggle");
        return [el.querySelector("a svg")!, ...all.slice(-3)].map((b) => { const r = b.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map((v) => Math.round(v * 2) / 2); });
      });
    };
    const pages = await places(`/${locale}/patterns`);
    await expect.poll(() => places(`/${locale}/editor`)).toEqual(pages);
    if (width === 1440) await expect(page.locator("header").first()).toHaveAttribute("data-place", "one");
    // the panel's button: in the right margin, 7 px from the window's edge
    const toggle = (await page.getByTestId("panel-toggle").boundingBox())!;
    expect(width - toggle.x - toggle.width).toBe(7);
    // under 920 the margin is too narrow for it: in the row, after the account
    await page.setViewportSize({ width: 900, height: 900 });
    await expect(page.locator("header").first()).not.toHaveAttribute("data-place", "one");
    const [button, account] = [(await page.getByTestId("panel-toggle").boundingBox())!, (await page.locator("header").first().getByTestId("account").boundingBox())!];
    expect(button.x).toBeGreaterThanOrEqual(account.x + account.width);
    expect(900 - button.x - button.width).toBe(24);
  });

test("unsure marks: their count opens what clears them all", async ({ page }) => {
  const c = await cellPoint(page, 3, 3);
  await page.mouse.move(c.x, c.y);
  await page.keyboard.press("a");
  await page.getByRole("button", { name: "Clear all marks" }).click();
  await page.getByRole("menuitem", { name: "Clear all marks" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Clear marks" }).click();
  expect(await editorState<number>(page, "(ed) => ed.doc.layers.ambiguous.size")).toBe(0);
});

test("a button moves the view with a glide; the chart is at its new place at once", async ({ page }) => {
  const before = await editorState<number>(page, "(ed) => ed.state.viewport.zoom");
  await page.getByRole("button", { name: /^Zoom in/ }).click();
  const [zoom, gliding] = await editorState<[number, boolean]>(page, "(ed) => [ed.state.viewport.zoom, ed.state.glide?.to === ed.state.viewport]");
  expect(zoom).toBeCloseTo(before * 1.25);
  expect(gliding).toBe(true);
  // the wheel never glides
  const at = await cellPoint(page, 10, 10);
  await page.mouse.move(at.x, at.y);
  await page.mouse.wheel(0, 100);
  await expect.poll(() => editorState<boolean>(page, "(ed) => ed.state.glide?.to === ed.state.viewport")).toBe(false);
});
