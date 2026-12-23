import { existsSync, readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { cellPoint, dragCells, editorState, fileAction, fixture, gridPoint, loadFixture, localRecords, openAppMenu, openEditor, pretendSignedIn, exportAction, saveFile } from "./helpers";
import { pullPage, signedInAccount } from "./account";

/*
 * The main things people do, start to finish: make a pattern, draw it, keep it, open it again, bring in pictures
 * and files, move parts around, every kind of stitch, and get it back out.
 */

test.beforeEach(async ({ page }) => openEditor(page));

const count = (page: Page, expr: string) => editorState<number>(page, `(ed) => ${expr}`);
const fulls = (page: Page) => count(page, "ed.doc.layers.stitches.filter(Boolean).length");

/** + Add to key → a floss by number → Add. `type`: the stitch type tab, as named in the form. */
async function addFloss(page: Page, code: string, type?: string) {
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  const form = page.getByTestId("key-form");
  if (type) await form.getByRole("radio", { name: type }).click();
  await page.getByPlaceholder("Search DMC colours").fill(code);
  await page.locator(`[data-id='dmc:${code}']`).click();
  await form.getByRole("button", { name: "Add to key", exact: true }).click();
  await expect(form).toHaveCount(0);
}

/** How many the list has: it draws only the rows in view, so its head says it. */
const total = (page: Page) => page.locator("[data-list-head] h2 + span").innerText().then((x) => Number(x.replace(/\D/g, "")));

test("a blank pattern: build the key, draw with line, rectangles and fill, save, and find it again after a reload", async ({ page }) => {
  await fileAction(page, "New", "Blank pattern…");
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
  await expect(page.getByRole("textbox", { name: "Pattern name" })).toHaveValue("Tulip");
  await expect(page.getByTestId("totals")).toContainText("73 full");
  // signed out, it's the one working pattern: the untouched demo it replaced is gone, nothing else to open
  await page.getByRole("button", { name: /^Pattern ▾$/ }).click();
  await expect(page.getByRole("menuitem", { name: /^New/ })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: /^Open…/ })).toHaveCount(0);
});

test("signed out, replacing a pattern with work in it asks first: download it, sign in, or replace it", async ({ page }) => {
  await page.keyboard.press("l");
  await dragCells(page, [1, 1], [4, 1]);
  await fileAction(page, "New", "Blank pattern…");
  await page.getByRole("dialog").getByLabel("Name").fill("Second");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  const ask = page.getByTestId("keep-pattern");
  await expect(ask).toContainText("only in this browser");
  // "Sign in to keep it": the sign-in dialog, and the pattern stays
  await page.getByRole("button", { name: "Sign in to keep it" }).click();
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("textbox", { name: "Pattern name" })).toHaveValue("Untitled pattern");
  // "Download it, then continue": the work file, then the new pattern
  await fileAction(page, "New", "Blank pattern…");
  await page.getByRole("dialog").getByLabel("Name").fill("Second");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  const file = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download it, then continue" }).click();
  expect((await file).suggestedFilename()).toMatch(/\.xbird$/);
  await expect(page.getByRole("textbox", { name: "Pattern name" })).toHaveValue("Second");
  // the old one left this browser; an untouched pattern is replaced without asking
  await fileAction(page, "New", "Blank pattern…");
  await page.getByRole("dialog").getByRole("button", { name: "Create" }).click();
  await expect(ask).toHaveCount(0);
  await page.getByRole("button", { name: /^Pattern ▾$/ }).click();
  await expect(page.getByRole("menuitem", { name: /^Open…/ })).toHaveCount(0);
});

test("signing in by email: back from fetching the code in another tab, the dialog still waits for it", async ({ page }) => {
  await page.route("**/api/auth/email-otp/send-verification-otp", (r) => r.fulfill({ json: { success: true } }));
  await page.getByTestId("sign-in").click();
  await page.getByTestId("sign-in-email").fill("me@example.com");
  await page.getByTestId("sign-in-submit").click();
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
  // back on the tab: the session is checked again (slowly here), and nothing of the dialog is lost meanwhile
  let checked!: () => void;
  const check = new Promise<void>((done) => (checked = done));
  await page.route("**/api/auth/get-session*", async (r) => {
    checked();
    await new Promise((done) => setTimeout(done, 1500));
    await r.fulfill({ json: null });
  });
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await check;
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
  await expect(page.getByTestId("sign-in-dialog")).toContainText("me@example.com");
  await page.waitForTimeout(1600);
  await expect(page.getByTestId("sign-in-code")).toBeVisible();
});

test("the old shopping address leads to Floss", async ({ page }) => {
  for (const locale of ["en", "uk"]) {
    await page.goto(`/${locale}/projects/buy`);
    await expect(page).toHaveURL(new RegExp(`/${locale}/threads$`));
  }
});

test("the main pages share one bar: from tab to tab it stays put, only the page under it changes", async ({ page }) => {
  // signed in, as far as the pages can tell (the account itself isn't asked)
  const now = new Date().toISOString();
  const later = new Date(Date.now() + 86_400_000).toISOString();
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "e2e", token: "t", expiresAt: later, createdAt: now, updatedAt: now }, user: { id: "e2e", email: "e2e@example.com", name: "", emailVerified: true, createdAt: now, updatedAt: now } } }));
  await page.goto("/en/stitches");
  const bar = page.getByTestId("pages-bar");
  await expect(bar.getByRole("link", { name: "Floss", exact: true })).toBeVisible();
  await bar.evaluate((el) => ((el as unknown as { kept: boolean }).kept = true));
  for (const [tab, path] of [["Floss", "/threads"], ["Beads", "/beads"], ["App check", "/check"], ["Designs", "/patterns"], ["Stitches", "/stitches"]]) {
    await bar.getByRole("link", { name: tab, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(bar.getByRole("link", { name: tab, exact: true })).toHaveAttribute("aria-current", "page");
    // the same bar, not a new one
    expect(await bar.evaluate((el) => (el as unknown as { kept?: boolean }).kept)).toBe(true);
  }
});

for (const signedIn of [false, true]) {
  test(`while the session is checked (signed ${signedIn ? "in" : "out"} last time), nothing in the bars moves when it's known`, async ({ page }) => {
    const now = new Date().toISOString();
    const later = new Date(Date.now() + 86_400_000).toISOString();
    const session = signedIn ? { session: { id: "s", userId: "e2e", token: "t", expiresAt: later, createdAt: now, updatedAt: now }, user: { id: "e2e", email: "e2e@example.com", name: "", emailVerified: true, createdAt: now, updatedAt: now } } : null;
    // what this browser remembers from last time; the answer itself slow to come
    await page.addInitScript((on) => (on ? localStorage.setItem("xbird.signedIn", "1") : localStorage.removeItem("xbird.signedIn")), signedIn);
    await page.route("**/api/auth/get-session*", async (r) => {
      await new Promise((done) => setTimeout(done, 2500));
      await r.fulfill({ json: session });
    });
    const skeleton = page.getByTestId("account-skeleton");
    // the placeholder holds the very room the account's button then takes: nothing beside it moves
    const settles = async (url: string) => {
      await page.goto(url);
      await expect(skeleton).toBeVisible();
      const held = (await skeleton.boundingBox())!;
      const menu = page.getByTestId("pages-menu");
      const menuAt = (await menu.count()) ? await menu.boundingBox() : null;
      await expect(skeleton).toHaveCount(0, { timeout: 10_000 });
      const button = page.getByTestId(signedIn ? "account" : "sign-in");
      await expect(button).toBeVisible();
      const came = (await button.boundingBox())!;
      for (const k of ["x", "y", "width", "height"] as const) expect(Math.abs(came[k] - held[k]), `${url} ${k}`).toBeLessThan(0.5);
      if (menuAt) expect(await menu.boundingBox()).toEqual(menuAt);
    };
    await settles("/en/stitches");
    await settles("/en/editor");
  });
}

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
  const dialog = page.getByRole("dialog", { name: "Turn a picture into a pattern" });
  await dialog.getByLabel("Width (stitches)").fill("20");
  await dialog.getByLabel("Max colours").fill("4");
  await expect(dialog.getByText(/^W 20 × H 10 stitches/)).toBeVisible();
  await dialog.getByRole("button", { name: "Create pattern" }).click();
  await expect(page.getByText(/^Pattern created — \d colours/)).toBeVisible();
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
  await expect(page.getByRole("button", { name: "Create pattern" })).toBeVisible();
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
  await page.getByRole("button", { name: "Create pattern" }).click();
  await expect(page.getByTestId("chart")).toBeVisible();
  await expect(page.getByTestId("editor-arriving")).toHaveCount(0);
  expect(await editorState<string>(page, "(ed) => ed.doc.name")).toBe("Image pattern");
});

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
  await expect(panel.getByTestId("colour-other-brands").getByRole("button", { name: /403.*chart/ })).toBeVisible();
  await expect(panel.getByTestId("colour-shades").getByRole("button", { name: "DMC 310", exact: true })).toHaveAttribute("aria-current", "true");
  await expect(panel.getByTestId("colour-patterns")).toContainText("Not in any of my designs yet.");
  // hop to Anchor 403
  await panel.getByTestId("colour-other-brands").getByRole("button", { name: /403/ }).click();
  await expect(panel.getByRole("heading", { name: "Anchor 403" })).toBeVisible();
  // a catalogue colour can be duplicated into one of your own
  await panel.getByRole("button", { name: "Duplicate" }).click();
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

test("a picture pasted in the editor is asked about as a dropped one (B54)", async ({ page }) => {
  await page.evaluate(() => {
    const data = new DataTransfer();
    data.items.add(new File([new Uint8Array([137, 80, 78, 71])], "image.png", { type: "image/png" }));
    window.dispatchEvent(new ClipboardEvent("paste", { clipboardData: data }));
  });
  await expect(page.getByRole("dialog", { name: "What should this picture be?" })).toBeVisible();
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
  await onlyMine.check();
  await expect(list.getByTestId("stitch-card")).toHaveCount(0);
  // a built-in one in the panel beside the list: large, numbered, its steps; your own made from it
  await onlyMine.uncheck();
  await list.locator("[data-special='rhodesHeartSmall']").click();
  const view = page.getByTestId("stitch-view");
  await expect(view).toContainText("3 × 3 cells · 8 stitches");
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
  await view.getByRole("button", { name: "Delete" }).click();
  await expect(list.getByTestId("stitch-card")).toHaveCount(0);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(list.getByTestId("stitch-card")).toHaveCount(1);
  await view.getByRole("button", { name: "Delete" }).click();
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

test("New pattern: presets set the form, which is always there; a change of one's own saved as a preset — the next New opens on it (SPEC §15.64)", async ({ page }) => {
  await fileAction(page, "New", "Blank pattern…");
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
  await form.getByTestId("uses-beads-mode").locator("[data-mode='organizer']").click();
  expect((await page.getByRole("dialog").boundingBox())!.height).toBe(box!.height);
  await form.getByTestId("uses-beads-mode").locator("[data-mode='several']").click();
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
  await fileAction(page, "New", "Blank pattern…");
  const again = page.getByTestId("presets");
  await expect(again.getByRole("radio", { name: /No partials/ })).toHaveAttribute("aria-checked", "true");
  await again.getByRole("button", { name: "Delete “No partials”" }).click();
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

test("signed out the logo leads to the landing page; My patterns, Floss, Beads, Projects and Account ask to sign in, at their own address (SPEC §15.53, §15.85)", async ({ page }) => {
  await expect(page.getByTestId("to-home")).toHaveAttribute("href", "/en");
  for (const path of ["patterns", "threads", "beads", "projects", "account"]) {
    await page.goto(`/en/${path}`);
    await expect(page.getByTestId("sign-in-first")).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/en/${path}$`));
  }
  await page.getByTestId("sign-in-first").getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByTestId("sign-in-email")).toBeVisible();
});

test("signed in, the account menu leads to My patterns, Floss, Beads and Account", async ({ page }) => {
  await pretendSignedIn(page);
  await page.getByRole("button", { name: /e2e@example\.com/ }).click();
  for (const name of ["Designs", "Floss", "Beads", "Fabrics", "Stitches", "App check", "Account"]) await expect(page.getByRole("menuitem", { name, exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Floss", exact: true }).click();
  // (only pretended signed in here: the page itself knows better, and asks to sign in)
  await page.waitForURL(/\/en\/threads$/);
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
