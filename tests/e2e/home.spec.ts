// My designs (SPEC §15.46): starting something new from the page itself, with no editor open around it — and what the
// list does with the designs there (§15.37): delete, duplicate, rename, continue, order, views, move to the account.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, signedInAccount } from "./account";
import { choose, editorState, expectChosen, openEditor } from "./helpers";

const file = (id: string, name: string, designer?: string) => {
  const doc = { ...serializePattern(createPattern(10, 10, name)), id, name };
  return designer ? { ...doc, meta: { ...doc.meta, designer } } : doc;
};

async function installed(context: BrowserContext, server: SyncServer) {
  await asInstalled(context);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  const page = await context.newPage();
  await page.goto("/en/patterns");
  return page;
}
const stored = (page: Page, db = "xbird-u-u") => page.evaluate(async (name) => {
  // not there yet: not made by looking
  const idb = await new Promise<IDBDatabase | null>((ok) => { const r = indexedDB.open(name); r.onupgradeneeded = () => r.transaction!.abort(); r.onsuccess = () => ok(r.result); r.onerror = (e) => (e.preventDefault(), ok(null)); });
  if (!idb) return [];
  const keys = await new Promise<IDBValidKey[]>((ok) => { const q = idb.transaction("patterns").objectStore("patterns").getAllKeys(); q.onsuccess = () => ok(q.result); });
  idb.close();
  return keys.sort();
}, db);

const inAccount = (server: SyncServer) => server.listPatterns().map((p) => p.name).sort();
const tile = (page: Page, name: string) => page.getByTestId("home-pattern").filter({ hasText: name });
const action = async (page: Page, name: string, item: string) => {
  // in the list: the card on top has the same ⋯
  await tile(page, name).getByTitle(`More for “${name}”`).click();
  await page.getByRole("menuitem", { name: item }).click();
};

/**
 * A browser tab of the account with these designs — for what's said in a toast: the installed app says its own there
 * too (its first download), over whichever one is up.
 */
async function inTab(context: BrowserContext, ...docs: ReturnType<typeof file>[]) {
  const server = new SyncServer();
  for (const d of docs) {
    server.savePattern(d);
    // each a little later than the one before: their order is by time
    await new Promise((r) => setTimeout(r, 3));
  }
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  const page = await context.newPage();
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern")).toHaveCount(docs.length);
  return { server, page };
}

/** The installed app with these designs, all of them downloaded to it. */
async function designs(context: BrowserContext, ...docs: ReturnType<typeof file>[]) {
  const server = new SyncServer();
  for (const d of docs) server.savePattern(d);
  const page = await installed(context, server);
  await expect.poll(() => stored(page)).toEqual(docs.map((d) => d.id).sort());
  await expect(page.getByTestId("home-pattern")).toHaveCount(docs.length);
  return { server, page };
}

test("Delete from a design's ⋯: asked first, gone from the list and the account, said with Undo — which brings it back", async ({ context }) => {
  const { server, page } = await inTab(context, file("bird", "Bird"), file("owl", "Owl"));
  await action(page, "Owl", "Delete…");
  await expect(page.getByRole("dialog")).toContainText("Owl");
  await expect(page.getByTestId("confirm-delete")).toBeVisible();
  await page.getByRole("button", { name: "Delete", exact: true }).click();
  await expect(tile(page, "Owl")).toHaveCount(0);
  await expect.poll(() => inAccount(server)).toEqual(["Bird"]);
  await expect(page.getByTestId("page-toast")).toContainText("“Owl” deleted");
  await page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect(tile(page, "Owl")).toHaveCount(1);
  await expect.poll(() => inAccount(server)).toEqual(["Bird", "Owl"]);
});

test("Duplicate makes a second one, here and in the account", async ({ context }) => {
  const { server, page } = await inTab(context, file("owl", "Owl"));
  await action(page, "Owl", "Duplicate");
  await expect(page.getByTestId("page-toast")).toContainText("“Owl (copy)” is made.");
  await expect(page.getByTestId("home-pattern")).toHaveCount(2);
  await expect(tile(page, "Owl (copy)")).toHaveCount(1);
  await expect.poll(() => inAccount(server)).toEqual(["Owl", "Owl (copy)"]);
});

test("Rename: the new name in the list and in the account", async ({ context }) => {
  const { server, page } = await inTab(context, file("owl", "Owl"));
  await action(page, "Owl", "Rename…");
  await page.getByTestId("rename-input").fill("Barn owl");
  await page.getByTestId("rename-input").press("Enter");
  await expect(tile(page, "Barn owl")).toHaveCount(1);
  await expect.poll(() => inAccount(server)).toEqual(["Barn owl"]);
});

test("On top, the three last worked on: the one open in the editor first, the rest by when they were changed; the list and its search keep them all (redesign L4)", async ({ context }) => {
  const { page } = await inTab(context, file("bird", "Bird"), file("owl", "Owl"), file("wren", "Wren"), file("crane", "Crane"));
  const onTop = () => page.getByTestId("home-continue").allInnerTexts().then((all) => all.map((x) => x.match(/Bird|Owl|Wren|Crane/)?.[0]));
  // saved in this order, so the newest is Crane
  await expect.poll(onTop).toEqual(["Crane", "Wren", "Owl"]);
  await expect(page.getByTestId("home-pattern")).toHaveCount(4);
  await page.getByTestId("home-search").fill("bird");
  await expect(page.getByTestId("home-pattern")).toHaveCount(1);
  expect(await onTop()).toEqual(["Crane", "Wren", "Owl"]);
  await page.getByTestId("home-search").fill("");
  // opened, not changed: it goes first
  await tile(page, "Bird").getByRole("link").first().click();
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Bird");
  await page.goto("/en/patterns");
  await expect.poll(onTop).toEqual(["Bird", "Crane", "Wren"]);
  await expect(page.getByTestId("home-pattern")).toHaveCount(4);
  // any of the three opens
  await page.getByTestId("home-continue").nth(1).getByRole("link", { name: "Continue", exact: true }).click();
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Crane");
});

test("Continue opens the design worked on last", async ({ context }) => {
  const { page } = await inTab(context, file("bird", "Bird"), file("owl", "Owl"));
  await tile(page, "Owl").getByRole("link").first().click();
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Owl");
  await page.goto("/en/patterns");
  const card = page.getByTestId("home-continue").first();
  await expect(card).toContainText("Owl");
  // listed below too
  await expect(page.getByTestId("home-pattern")).toHaveCount(2);
  await card.getByRole("link", { name: "Continue", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/editor/);
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Owl");
});

test("the order: by name, or in groups by designer", async ({ context }) => {
  // saved in this order, so the newest — first as the page opens — is Crane
  const { page } = await designs(context, file("bird", "Bird", "Zoe"), file("ant", "Ant"), file("crane", "Crane", "Ann"));
  const names = () => page.getByTestId("home-pattern").allInnerTexts().then((all) => all.map((x) => x.match(/Ant|Bird|Crane/)?.[0]));
  await choose(page.getByTestId("home-sort"), "name");
  await expect.poll(names).toEqual(["Ant", "Bird", "Crane"]);
  await choose(page.getByTestId("home-sort"), "designer");
  const groups = page.getByTestId("designer-group");
  await expect(groups).toHaveCount(3);
  // A–Z, those with no designer last
  await expect(groups.nth(0)).toContainText("Ann");
  await expect(groups.nth(0).getByTestId("home-pattern")).toContainText("Crane");
  await expect(groups.nth(1)).toContainText("Zoe");
  await expect(groups.nth(1).getByTestId("home-pattern")).toContainText("Bird");
  await expect(groups.nth(2)).toContainText("No designer");
  await expect(groups.nth(2).getByTestId("home-pattern")).toContainText("Ant");
});

test("a designer's group folds by its name, and stays folded after a reload", async ({ context }) => {
  const { page } = await designs(context, file("bird", "Bird", "Zoe"), file("ant", "Ant", "Ann"));
  await choose(page.getByTestId("home-sort"), "designer");
  const toggle = page.getByTestId("designer-group-toggle").filter({ hasText: "Zoe" });
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
});

test("Gallery or list, remembered after a reload", async ({ context }) => {
  const { page } = await designs(context, file("owl", "Owl"));
  await expect(page.getByTestId("home-view-list")).toHaveAttribute("aria-pressed", "true");
  // a list's row says what the design is in one line; a gallery's tile doesn't
  const facts = page.getByTestId("home-pattern").getByTestId("home-facts");
  await expect(facts).toContainText("W 10 × H 10");
  await page.getByTestId("home-view-gallery").click();
  await expect(facts).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("home-view-gallery")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("home-pattern")).toHaveCount(1);
  await expect(facts).toHaveCount(0);
});

test("a design made signed out, then signed in: said to be only in this browser, and moved to the account", async ({ page, context }) => {
  const server = new SyncServer();
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  await openEditor(page);
  await page.keyboard.press("ControlOrMeta+s");
  await expect.poll(() => editorState<number>(page, "(ed) => ed.persistence.patterns.list().then((l) => l.length)")).toBe(1);
  const id = await editorState<string>(page, "(ed) => ed.doc.id");
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await page.goto("/en/patterns");
  const move = page.getByTestId("home-move");
  await expect(move).toContainText("1 design is only in this browser");
  expect(server.patterns.has(id)).toBe(false);
  await move.getByRole("button", { name: "Move to my account" }).click();
  await expect.poll(() => server.patterns.has(id)).toBe(true);
  await expect(move).toHaveCount(0);
});

test("New ▸ Blank design: the form opens on the page, a preset is saved, Create opens the editor on it", async ({ page, context }) => {
  const server = new SyncServer();
  server.savePattern({ ...serializePattern(createPattern(10, 10, "Bird")), id: "bird", name: "Bird" });
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "design"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  await page.goto("/en/patterns");
  await page.getByTestId("home-new").getByRole("button").click();
  await page.getByRole("menuitem", { name: "Blank design" }).click();
  const dlg = page.getByTestId("new-pattern");
  await expect(dlg).toBeVisible();

  await dlg.getByTestId("new-uses").getByRole("switch", { name: "Partial stitches" }).click();
  await dlg.getByTestId("save-preset").getByRole("button").click();
  await dlg.getByPlaceholder("Preset name").fill("My own");
  await dlg.getByPlaceholder("Preset name").press("Enter");
  await expect(page.getByTestId("page-toast")).toContainText("Saved as “My own”");
  await expect(dlg.getByTestId("presets").getByRole("radio", { name: /My own/ })).toHaveAttribute("aria-checked", "true");

  await dlg.getByRole("textbox").first().fill("Wren");
  await page.getByRole("button", { name: "Create", exact: true }).click();
  await expect(page).toHaveURL(/\/en\/editor/);
  await expect.poll(() => editorState<string>(page, "(ed) => ed.doc.name").catch(() => "")).toBe("Wren");
});

test("it opens by designer, the designers at the left; one pressed: only theirs, in every order", async ({ context }) => {
  const many = (designer: string, n: number) => Array.from({ length: n }, (_, i) => file(`${designer}${i}`, `${designer} bird ${i}`, designer));
  const { page } = await designs(context, ...many("Ann", 9), ...many("Zoe", 9), file("owl", "Owl"));
  const nav = page.getByTestId("designer-nav"), names = nav.getByRole("button"), chosen = nav.locator("[aria-current]");
  await expect(names).toHaveText([/^All designers\s*19$/, /^Ann\s*9$/, /^Zoe\s*9$/, /^No designer\s*1$/]);
  await expect(chosen).toContainText("All designers");
  // the list alone scrolls, the three at the right stay, nothing else is chosen
  const card = page.getByTestId("home-continue").first(), at = await card.boundingBox();
  const list = page.locator("[data-list-scroller]");
  await list.evaluate((e) => (e.scrollTop = 600));
  expect(await card.boundingBox()).toEqual(at);
  await expect(chosen).toContainText("All designers");
  await names.nth(2).click();
  await expect(page.getByRole("heading", { level: 1, name: "Zoe", exact: true })).toBeVisible();
  await expect(page.getByTestId("designer-group")).toHaveCount(0);
  await expect(page.getByTestId("home-pattern")).toHaveCount(9);
  expect(await list.evaluate((e) => e.scrollTop)).toBe(0);
  await choose(page.getByTestId("home-sort"), "name");
  await expect(chosen).toContainText("Zoe");
  await expect(page.getByTestId("home-pattern")).toHaveCount(9);
  await names.first().click();
  await expect(page.getByTestId("home-pattern")).toHaveCount(19);
  await expect(page.getByTestId("designer-group")).toHaveCount(0);
  await page.reload();
  await expectChosen(page.getByTestId("home-sort"), "name");
  await expect(names).toHaveCount(4);
});

test("a search changes the designers' numbers, not their names; nothing found: Clear filters clears the designer too", async ({ context }) => {
  const { page } = await designs(context, file("bird", "Bird", "Ann"), file("owl", "Owl", "Zoe"), file("wren", "Wren", "Zoe"));
  const names = page.getByTestId("designer-nav").getByRole("button");
  await page.getByTestId("home-search").fill("owl");
  await expect(names).toHaveText([/^All designers\s*1$/, /^Ann\s*0$/, /^Zoe\s*1$/]);
  await names.nth(1).click();
  await expect(page.getByTestId("home-none")).toBeVisible();
  await expect(page.getByTestId("home-continue")).toHaveCount(3);
  await page.getByTestId("home-none").getByRole("button", { name: "Clear filters" }).click();
  await expect(names).toHaveText([/^All designers\s*3$/, /^Ann\s*1$/, /^Zoe\s*2$/]);
  await expect(names.first()).toHaveAttribute("aria-current", "true");
});

test("under 920 the designers are behind a button, which says who is chosen", async ({ context }) => {
  const { page } = await designs(context, file("bird", "Bird", "Ann"), file("owl", "Owl", "Zoe"));
  await page.setViewportSize({ width: 800, height: 900 });
  const button = page.getByTestId("materials-filters");
  await expect(page.getByTestId("designer-nav")).toBeHidden();
  await expect(button).toHaveText("All designers");
  await button.click();
  await page.getByRole("dialog").getByRole("button", { name: /^Zoe/ }).click();
  await page.keyboard.press("Escape");
  await expect(button).toHaveText("Zoe");
  await expect(page.getByTestId("home-pattern")).toHaveCount(1);
});
