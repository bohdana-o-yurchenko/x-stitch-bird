import { expect, test, type Page } from "@playwright/test";
import { editorState, localRecords, openEditor, addToKey, settled } from "./helpers";
import { pullPage, signedInAccount } from "./account";

// Floss, Fabrics and Stitches: the catalogues with one's own among them, and drawing a special stitch of one's own.

test.beforeEach(async ({ page }) => openEditor(page));

/** How many the list has: it draws only the rows in view, so its head says it. */
const total = (page: Page) => page.locator("[data-list-head] h1 + span").innerText().then((x) => Number(x.replace(/\D/g, "")));

test("Floss: the whole catalogue with your own among it — Only mine, colour families, search; a colour's panel: other brands, shades, similar (SPEC §15.57)", async ({ page, context }) => {
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  // one's own floss: a record of the account (B68 016), by the pull
  const pull = pullPage({ floss: [{ id: "custom:mine", kind: "thread", brand: "DMC", code: "310-old", name: "Old black", hex: "#111111" }] });
  await page.route("**/api/sync/pull*", (r) => r.fulfill({ json: pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)) }));
  await context.addCookies([{ name: "neon-auth.session_token", value: "x", domain: "localhost", path: "/" }]);
  // the demo pattern saved in this browser: one of "your patterns"
  await page.keyboard.press("ControlOrMeta+s");
  await expect.poll(() => editorState<number>(page, "(ed) => ed.persistence.patterns.list().then((l) => l.length)")).toBeGreaterThan(0);
  await page.goto("/en/threads");
  const list = page.getByTestId("thread-list");
  // All brands at first; DMC picked
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  // DMC, whole: hundreds of colours, yours among them with its dot
  await expect(page.getByRole("heading", { name: "DMC", exact: true })).toBeVisible();
  // a wide screen: the panel is always there, on the list's first colour, with nothing to close
  const panel = page.getByTestId("colour-panel");
  await expect(panel.getByRole("heading", { name: "DMC 01" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Close", exact: true })).toHaveCount(0);
  await expect.poll(() => total(page)).toBeGreaterThan(400);
  // only mine
  await page.getByTestId("only-mine").click();
  await expect(list.locator("[data-colour]")).toHaveCount(1);
  await expect(list.locator('[data-colour="custom:mine"]').getByTestId("own-mark")).toBeVisible();
  await page.getByTestId("only-mine").click();
  // the arrows move the pick
  await list.locator('[data-colour="dmc:01"]').click();
  await page.keyboard.press("ArrowRight");
  await expect(panel.getByRole("heading", { name: "DMC 02" })).toBeVisible();
  // in my patterns: just the demo's floss, DMC 798 among them
  await page.getByTestId("in-patterns").click();
  await expect(list.locator('[data-colour="dmc:798"]')).toBeVisible();
  expect(await list.locator("[data-colour]").count()).toBeLessThan(20);
  await page.getByTestId("in-patterns").click();
  // a colour family, then a search within it
  await page.locator("[data-family=blue]").click();
  await expect.poll(() => total(page)).toBeLessThan(120);
  expect(await total(page)).toBeGreaterThan(20);
  await page.locator("[data-family=blue]").click();
  await page.getByTestId("thread-search").fill("310");
  await list.locator('[data-colour="dmc:310"]').click();
  // its panel: Anchor 403 by the chart, its shades, similar DMC, the patterns (none here)
  await expect(panel.getByRole("heading", { name: "DMC 310" })).toBeVisible();
  // equivalents and shades are folded away at first (SPEC §15.79)
  await panel.getByTestId("colour-more-toggle").click();
  await expect(panel.getByTestId("colour-other-brands")).toContainText("403");
  await expect(panel.getByTestId("colour-other-brands").getByRole("option", { name: /403.*chart/ })).toBeVisible();
  await expect(panel.getByTestId("colour-shades").getByRole("button", { name: "DMC 310", exact: true })).toHaveAttribute("aria-current", "true");
  await expect(panel.getByTestId("colour-patterns")).toContainText("Not in any of my designs yet.");
  // hop to Anchor 403
  await panel.getByTestId("colour-other-brands").getByRole("option", { name: /403/ }).click();
  await expect(panel.getByRole("heading", { name: "Anchor 403" })).toBeVisible();
  // a catalogue colour can be duplicated into one of your own
  await panel.getByTestId("panel-more").click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.keyboard.press("Escape");
  // only the list scrolls — the page, the brands and the panel stay put
  await page.getByTestId("thread-search").fill("");
  const top = (id: string) => page.getByTestId(id).evaluate((el) => Math.round(el.getBoundingClientRect().top));
  const before = [await top("thread-brands"), await top("colour-panel")];
  await page.getByTestId("thread-scroll").hover();
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.getByTestId("thread-scroll").evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect([await top("thread-brands"), await top("colour-panel")]).toEqual(before);
  expect(await page.evaluate(() => [...document.querySelectorAll("main")].every((m) => m.parentElement!.scrollTop === 0))).toBe(true);
  // DMC's lines one level under it (SPEC §15.102)
  await page.getByTestId("bead-series").getByRole("button", { name: /Étoile/ }).click();
  await expect(page.getByRole("heading", { name: /DMC · Étoile/ })).toBeVisible();
  await expect(list.locator("[data-colour]")).toHaveCount(35);
  await expect(list.locator('[data-colour="dmc:C310"]')).toBeVisible();
  // Beads: a brand's series one level under it
  await page.goto("/en/beads");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^Mill Hill\b/ }).click();
  await page.getByTestId("bead-series").getByRole("button", { name: /Antique Glass/ }).click();
  await expect(page.getByRole("heading", { name: /Mill Hill · Antique Glass/ })).toBeVisible();
  await expect.poll(() => total(page)).toBe(73);
});

test("series (SPEC §15.103): + adds into the series being looked at; a fabric of the maker's picked brings its article", async ({ page, context }) => {
  // own floss and fabrics are records on the account (B68 016): the model account keeps them
  const account = await signedInAccount(context);
  await context.addCookies([{ name: "neon-auth.session_token", value: "x", domain: "localhost", path: "/" }]);

  // Floss: DMC ▸ Étoile open, + Floss: the dialog is in Étoile; the new one is listed there
  await page.goto("/en/threads");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("bead-series").getByRole("button", { name: /Étoile/ }).click();
  await page.getByRole("button", { name: "+ Floss" }).click();
  const dialog = page.getByTestId("thread-dialog");
  await expect(dialog.getByTestId("thread-series")).toHaveValue("Étoile");
  await dialog.getByLabel("Code").fill("C5555");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => [...account.server.items("floss").values()].at(-1)).toMatchObject({ brand: "DMC", code: "C5555", series: "Étoile" });
  await expect(page.getByRole("heading", { name: /DMC · Étoile/ })).toBeVisible();
  await expect(page.getByTestId("thread-list").locator("[data-colour]")).toHaveCount(36);

  // Fabrics: Zweigart ▸ Lugana 25 ct open, + : the dialog is in Lugana, a colour of its own to fill in
  await page.goto("/en/fabrics");
  await page.getByTestId("fabric-makers").getByRole("button", { name: /Zweigart/ }).click();
  await page.getByTestId("bead-series").getByRole("button", { name: /Lugana 25 ct/ }).click();
  await page.getByTestId("fabric-add").click();
  const fabric = page.getByTestId("fabric-dialog");
  await expect(fabric.getByTestId("fabric-line")).toHaveValue("Lugana");
  await expect(fabric.getByLabel("Count")).toHaveValue("25");
  // another of the maker's fabrics picked: its count and type come along
  await fabric.getByTestId("fabric-line").fill("Belfast");
  await expect(fabric.getByLabel("Count")).toHaveValue("32");
  await expect(fabric.getByRole("radio", { name: "Linen" })).toBeChecked();
});

test("Fabrics, In my designs (SPEC §15.69): only the fabrics saved designs are set to; brands without one go", async ({ page, context }) => {
  await signedInAccount(context);
  await context.addCookies([{ name: "neon-auth.session_token", value: "x", domain: "localhost", path: "/" }]);
  // the demo pattern set to a real fabric, saved
  await editorState(page, `(ed) => (ed.doc.fabricRef = { id: "fabric:zweigart-3835/101", name: "Lugana 25 ct" }, ed.changed({}), 0)`);
  await editorState(page, `(ed) => (ed.commands.run("file.save"), 0)`);
  await expect.poll(() => editorState<number>(page, "(ed) => ed.state.savedAt ?? 0")).toBeGreaterThan(0);
  await page.goto("/en/fabrics");
  const used = page.getByTestId("in-patterns");
  await expect(used).toContainText("1");
  await used.locator("input").check();
  await expect(page.getByTestId("thread-list").locator("[data-colour]")).toHaveCount(1);
  await expect(page.getByTestId("thread-list").locator('[data-colour="fabric:zweigart-3835/101"]')).toBeVisible();
  await expect(page.getByTestId("fabric-makers").getByRole("button", { name: /^Zweigart\b/ })).toBeVisible();
  await expect(page.getByTestId("fabric-makers").getByRole("button", { name: /^DMC\b/ })).toHaveCount(0);  // its panel: the design set to it, as Floss and Beads list theirs
  await expect(page.getByTestId("fabric-patterns").locator("li")).toHaveCount(1);
  await page.getByTestId("in-patterns").locator("input").uncheck();
  await page.getByTestId("fabric-makers").getByRole("button", { name: /Zweigart/ }).click();
  await page.getByTestId("bead-series").getByRole("button", { name: /Lugana 25 ct/ }).click();
  await page.getByTestId("thread-list").locator('[data-colour="fabric:zweigart-3835/100"]').click();
  await expect(page.getByTestId("fabric-patterns")).toContainText("Not in any of my designs yet.");
});

test("drawing a special stitch of one's own: one stitch at a time, as it's sewn; rows dragged to change the order (SPEC §15.58)", async ({ page }) => {
  await editorState(page, `(ed) => (ed.commands.run("specials.open"), 0)`);
  const editor = page.getByTestId("special-editor");
  // the size typed as in the New dialog: nonsense becomes the nearest size
  await editor.getByTestId("special-h").fill("0");
  await editor.getByTestId("special-h").press("Tab");
  await expect(editor.getByTestId("special-h")).toHaveValue("1");
  await editor.getByTestId("special-w").fill("2");
  await editor.getByTestId("special-w").press("Tab");
  await editor.getByTestId("special-h").fill("2");
  await editor.getByTestId("special-h").press("Tab");
  const area = (await editor.getByTestId("special-area").boundingBox())!;
  // the block sits 16 px in, as large as the stage allows
  const cell = (area.width - 32) / 2;
  const at = (x: number, y: number) => ({ x: area.x + 16 + x * cell, y: area.y + 16 + y * cell });
  const click = async (x: number, y: number, o: { button?: "right" } = {}) => page.mouse.click(at(x, y).x, at(x, y).y, o);
  const lines = editor.getByTestId("special-line");
  // up, down: one stitch; the next click starts a new one, not from where the last went down
  await click(0, 2);
  await click(2, 0);
  await expect(lines).toHaveCount(1);
  await click(2, 2);
  await expect(lines).toHaveCount(1);
  await click(0, 0);
  await expect(lines).toHaveCount(2);
  // a new one may start where an old one went down
  await click(2, 0);
  await click(0, 1);
  await expect(lines).toHaveCount(3);
  // a drag: one stitch
  await page.mouse.move(at(1, 0).x, at(1, 0).y);
  await page.mouse.down();
  await page.mouse.move(at(1, 2).x, at(1, 2).y, { steps: 5 });
  await page.mouse.up();
  await expect(lines).toHaveCount(4);
  // a stitch begun is let go with Esc or a right-click, the dialog stays
  await click(0, 0);
  await page.keyboard.press("Escape");
  await click(2, 1);
  await click(2, 1, { button: "right" });
  await click(1, 1);
  await click(2, 1);
  await expect(lines).toHaveCount(5);
  await expect(editor).toBeVisible();
  // "12" typed (through "1") keeps every stitch
  await editor.getByTestId("special-w").fill("12");
  await editor.getByTestId("special-w").press("Tab");
  await expect(lines).toHaveCount(5);
  await editor.getByTestId("special-w").fill("2");
  await editor.getByTestId("special-w").press("Tab");
  // the last stitch dragged to the top of the order
  const rows = editor.getByTestId("special-row");
  await rows.nth(4).dragTo(rows.nth(0));
  await editor.getByTestId("special-name").fill("Mine");
  await editor.getByTestId("special-save").click();
  await expect(editor).toHaveCount(0);
  const saved = await editorState<{ x1: number; y1: number; x2: number; y2: number }[]>(page, "(ed) => Object.values(ed.doc.specialDefs).find((d) => d.name === 'Mine').lines");
  expect(saved).toHaveLength(5);
  expect(saved[0]).toEqual({ x1: 1, y1: 1, x2: 2, y2: 1 });
  expect(saved[1]).toEqual({ x1: 0, y1: 2, x2: 2, y2: 0 });
});

test("the Stitches page (SPEC §15.62), laid out as Floss and Beads: built-in ones to look at; your own made from one, changed, deleted", async ({ page }) => {
  await page.goto("/en/stitches");
  const groups = page.getByTestId("stitch-groups"), list = page.getByTestId("stitch-list"), onlyMine = page.getByTestId("only-mine").locator("input");
  await expect(list.getByTestId("stitch-card")).toHaveCount(7);
  // none of your own yet: a filter that would show nothing can't be turned on
  await expect(onlyMine).toBeDisabled();
  // a built-in one in the panel beside the list: large, numbered, its steps; your own made from it
  await list.locator("[data-special='rhodesHeartSmall']").click();
  const view = page.getByTestId("stitch-view");
  await expect(view).toContainText("3 × 3 cells, 8 stitches");
  await expect(view.getByTestId("special-line")).toHaveCount(8);
  await expect(view.getByTestId("stitch-steps")).toContainText("up 15 → down 16");
  await expect(view.getByTestId("stitch-patterns")).toContainText("Not in any of your designs yet.");
  await view.getByRole("button", { name: "Make my own from it" }).click();
  const editor = page.getByTestId("special-editor");
  await expect(editor.getByTestId("special-name")).toHaveValue("Small Rhodes heart");
  await editor.getByTestId("special-name").fill("My heart");
  await editor.getByTestId("special-save").click();
  await expect(view).toContainText("My heart");
  await expect(view).toContainText("yours");
  await onlyMine.check();
  await expect(list.getByTestId("stitch-card")).toHaveCount(1);
  // kept for the editor too (signed out: in this browser)
  await expect.poll(async () => (await localRecords<{ name: string }>(page, "special")).map((d) => d.name)).toEqual(["My heart"]);
  await expect(groups).toContainText("Signed out, your own are kept in this browser");
  // deleted with no question: a toast says so, and Undo brings it back
  await view.getByTestId("panel-more").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(list.getByTestId("stitch-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(list.getByTestId("stitch-card")).toHaveCount(1);
  await view.getByTestId("panel-more").click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await expect(list.getByTestId("stitch-card")).toHaveCount(0);
});

test("Stitches page, In my patterns: the list and Only mine's count alike — only what saved patterns use", async ({ page }) => {
  // a saved pattern with one Smyrna cross over 4 cells; one stitch of your own, used nowhere
  await page.evaluate(() => localStorage.setItem("xbird.mySpecials", JSON.stringify([{ id: "own:a", name: "Mine", w: 1, h: 1, lines: [{ x1: 0, y1: 0, x2: 1, y2: 1 }] }])));
  await editorState(page, `(ed) => {
    const k = ed.doc.key.push({ t: "special", src: "dmc:321", n: 2, sym: "line:solid", special: "smyrna2" }) - 1;
    ed.doc.specialsOn = ["smyrna2"];
    ed.doc.layers.specials.push({ x: 1, y: 1, w: 2, h: 2, def: "smyrna2", k });
    ed.changed({ keys: true });
    return 0;
  }`);
  await editorState(page, `(ed) => (ed.commands.run("file.save"), 0)`);
  await expect.poll(() => editorState<number>(page, "(ed) => ed.state.savedAt ?? 0")).toBeGreaterThan(0);
  await page.goto("/en/stitches");
  const list = page.getByTestId("stitch-list");
  await expect(page.getByTestId("only-mine")).toContainText("1");
  await expect(list.getByTestId("stitch-card")).toHaveCount(8);
  await page.getByTestId("only-used").locator("input").check();
  await expect(page.getByTestId("only-used")).toContainText("1");
  await expect(list.getByTestId("stitch-card")).toHaveCount(1);
  await expect(page.getByTestId("only-mine")).toContainText("0");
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
    // the dialog may still be opening
    await settled(editor);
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
  await page.getByTestId("stitch-view").getByTestId("panel-more").click();
  await page.getByRole("menuitem", { name: "Change" }).click();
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
