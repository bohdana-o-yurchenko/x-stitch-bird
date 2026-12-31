import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { seed, signedInAccount } from "./account";
import { openBlack } from "./helpers";
import { account, floss } from "./demoAccount";
import { SyncServer } from "../support/syncServer";

// B68 step B: the stash on the records engine — kept on this device at once, synced behind; never lost.

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
});

test("a colour put on the list from the Stash view is in Ordering, and Ordered moves it to On its way (To buy on)", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = page.getByTestId("thread-list").locator("li").first();
  await row.hover();
  // the row's ⋯ is named by the row's code (redesign, board StockRow)
  await row.getByRole("button", { name: "More for 310" }).click();
  await page.getByRole("menuitem", { name: "Add to shopping list" }).click();
  await page.getByTestId("view-shopping").click();
  // the To buy filter on: ordered, the colour leaves it, and still moves (it used to vanish from both)
  await page.getByTestId("stash-buy").click();
  const todo = page.getByTestId("order-todo").getByTestId("order-row");
  await expect(todo.getByTestId("to-buy-n")).toHaveValue("1");
  // the amount changed: saved, and said
  await todo.getByTestId("to-buy-n").fill("2");
  await todo.getByTestId("to-buy-n").press("Enter");
  await expect(page.getByTestId("page-toast")).toContainText("on the shopping list");
  await expect.poll(() => [...account.server.items("want").values()][0], { timeout: 15_000 }).toMatchObject({ n: 2 });
  await todo.getByTestId("order").click();
  await expect(page.getByTestId("page-toast")).toContainText("310");
  await expect(page.getByTestId("order-way").getByTestId("order-row")).toHaveCount(1);
  await expect(todo).toHaveCount(0);
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ ordered: { skeins: 2 } });
  // ordered: off the list by hand
  await expect.poll(() => account.server.items("want").size).toBe(0);
  // the amount on its way changed in a dialog, whose button has its word
  const way = page.getByTestId("order-way").getByTestId("order-row");
  await way.hover();
  await way.getByRole("button", { name: "More for DMC 310" }).click();
  await page.getByRole("menuitem", { name: "Change the amount…" }).click();
  await expect(page.getByRole("dialog").getByRole("button", { name: "Save", exact: true })).toBeVisible();
});

test("a fabric's note is the fabric's, not a piece's: one field, with or without pieces", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await page.goto("/en/fabrics");
  const panel = page.getByTestId("stash-section");
  await expect(panel.getByTestId("stash-note-input")).toHaveCount(1);
  await panel.getByTestId("stash-note-input").fill("blue box");
  await panel.getByTestId("stash-note-input").press("ControlOrMeta+Enter");
  await expect.poll(() => [...account.server.items("note").values()]).toMatchObject([{ what: "fabric", text: "blue box" }]);
  expect(account.server.items("stash").size).toBe(0);
});

test("a fabric's panel, stitching: In my projects instead of In my designs, as Floss and Beads", async ({ page, context }) => {
  await signedInAccount(context);
  await page.goto("/en/fabrics");
  const section = page.getByTestId("fabric-patterns");
  await expect(section.getByRole("heading", { name: "In my projects" })).toBeVisible();
  await expect(section).toContainText("Not in any of my projects yet.");
});

test("a note is the colour's, in the stash or not: kept through a reload and a skein added, under its name in the Stash view", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await openBlack(page);
  const panel = page.getByTestId("stash-section");
  await panel.getByTestId("stash-note-input").fill("for the owl");
  await panel.getByTestId("stash-note-input").press("ControlOrMeta+Enter");
  await expect.poll(() => account.server.items("note").get("note:dmc:310")).toMatchObject({ what: "thread", ref: "dmc:310", text: "for the owl" });
  expect(account.server.items("stash").size).toBe(0);
  // a skein in: the note stays the colour's
  await panel.getByTestId("add-skein").click();
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 1 });
  await page.reload();
  await expect(panel.getByTestId("stash-note-input")).toHaveValue("for the owl");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = page.getByTestId("thread-list").locator("li").first();
  // a note is a sign in the row: the whole of it when pointed at (redesign, board StockRow)
  await expect(row.getByTestId("row-note")).toHaveAttribute("title", "for the owl");
  // the row is as tall as one without a note
  const rows = page.getByTestId("thread-list").locator("li");
  await page.getByTestId("thread-search").fill("31");
  await expect(rows.nth(1)).toBeVisible();
  const heights = await rows.evaluateAll((all) => all.slice(1, 5).map((r) => r.getBoundingClientRect().height));
  expect(new Set(heights.map(Math.round)).size).toBe(1);
});

// Redesign C2 (S3-stash-web-parts, S3-floss-web, board StockRow): one thing to press in a row — the amount

const skein = (code: string, skeins: number, metres = 0) => ({ id: `stash:dmc:${code}`, what: "thread", ref: `dmc:${code}`, skeins, metres });
const inStash = (server: SyncServer, code: string) => {
  const i = server.items("stash").get(`stash:dmc:${code}`) as { skeins?: number; metres?: number } | undefined;
  return i && [i.skeins, i.metres];
};
const rowOf = (page: Page, id: string) => page.getByTestId("thread-list").locator(`[data-colour="${id}"]`);
const amountOf = (page: Page, id: string) => rowOf(page, id).getByTestId("row-amount");

/** DMC in the Stash view, the account's stash as given. */
async function stashView(page: Page, context: BrowserContext, stash: ReturnType<typeof skein>[] = []) {
  const server = new SyncServer();
  seed(server, "stash", stash);
  await signedInAccount(context, { server });
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("31");
  await expect(amountOf(page, "dmc:310")).toBeVisible();
  return server;
}

const lanes = (page: Page) => page.getByTestId("amount-lanes");
/** Held till the columns are there; the middle of the button. */
async function hold(page: Page, id: string) {
  const b = (await amountOf(page, id).boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(lanes(page).locator("[data-cell]").first()).toBeVisible();
  return { x, y };
}
/** Held and slid: the `column`th of the first steps, then `far` steps farther. Not let go yet. */
async function slideTo(page: Page, id: string, side: "up" | "down", column: number, far = 0) {
  const from = await hold(page, id), by = side === "up" ? -1 : 1;
  await page.mouse.move(from.x, from.y + by * 45, { steps: 3 });
  const c = (await lanes(page).locator("[data-cell]").nth(column).boundingBox())!, x = c.x + c.width / 2;
  await page.mouse.move(x, from.y + by * 45, { steps: 3 });
  const y = from.y + by * (far ? 72 + 30 * (far - 0.5) : 45);
  await page.mouse.move(x, y, { steps: 4 });
  return { ...from, sx: x, sy: y };
}
const chosen = (page: Page) => lanes(page).locator("[data-chosen]");

test("the amount: a press adds a skein; slid up adds, down takes — saved, said, undone (31 Dec 2026)", async ({ page, context }) => {
  const server = await stashView(page, context);
  const toast = page.getByTestId("page-toast"), knob = amountOf(page, "dmc:310");
  await expect(rowOf(page, "dmc:310").getByRole("button", { name: /^[−+]/ })).toHaveCount(0);
  await knob.click();
  await expect(knob).toContainText("1 skein");
  await expect(toast).toContainText("+1 skein — DMC 310");
  await expect.poll(() => inStash(server, "310")).toEqual([1, 0]);
  await slideTo(page, "dmc:310", "up", 0, 2);
  await expect(chosen(page)).toHaveText("3 skeins");
  // the button says the new total all the time
  await expect(knob).toContainText("4 skeins");
  expect(inStash(server, "310")).toEqual([1, 0]);
  await page.mouse.up();
  await expect(toast.last()).toContainText("+3 skeins — DMC 310");
  await expect.poll(() => inStash(server, "310")).toEqual([4, 0]);
  await slideTo(page, "dmc:310", "up", 2, 2);
  await expect(chosen(page)).toHaveText("2.5 m");
  await page.mouse.up();
  await expect(toast.last()).toContainText("+2.5 m — DMC 310");
  await expect.poll(() => inStash(server, "310")).toEqual([4, 2.5]);
  await toast.last().getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => inStash(server, "310")).toEqual([4, 0]);
});

test("slid down: 2 m of a whole skein open it; only what there is can be taken; Ctrl+Z puts it back", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 1)]);
  const knob = amountOf(page, "dmc:310");
  await slideTo(page, "dmc:310", "down", 1, 1);
  await expect(chosen(page)).toHaveText("2 m");
  await expect(knob).toHaveText("6\u00a0m");
  await page.mouse.up();
  await expect(page.getByTestId("page-toast").last()).toContainText("−2 m — DMC 310");
  await expect.poll(() => inStash(server, "310")).toEqual([0, 6]);
  // no skein to take: pale, nothing chosen, nothing done
  await slideTo(page, "dmc:310", "down", 0, 1);
  await expect(chosen(page)).toHaveCount(0);
  await expect(lanes(page).locator("[data-cell]")).toHaveCount(3);
  await page.mouse.up();
  await expect(knob).toHaveText("6\u00a0m");
  // one slide is one change of the sitting
  await knob.focus();
  await page.keyboard.press("ControlOrMeta+z");
  await expect.poll(() => inStash(server, "310")).toEqual([1, 0]);
});

test("past the first step the column holds, however far it drifts; back in it another is chosen", async ({ page, context }) => {
  await stashView(page, context, [skein("310", 1)]);
  const at = await slideTo(page, "dmc:310", "up", 1, 2);
  await expect(chosen(page)).toHaveText("3 m");
  await page.mouse.move(at.sx + 60, at.sy, { steps: 6 });
  await expect(chosen(page)).toHaveText("3 m");
  await page.mouse.move(at.sx + 60, at.y - 45, { steps: 6 });
  await expect(chosen(page)).toHaveText("0.5 m");
  await page.mouse.move(at.sx - 68, at.y - 45, { steps: 6 });
  await expect(chosen(page)).toHaveText("skein");
  await page.keyboard.press("Escape");
  await page.mouse.up();
});

test("a slide given up saves nothing: off to the side, back on the button, Escape, held without a slide", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 2)]);
  const knob = amountOf(page, "dmc:310"), same = async () => {
    await expect(lanes(page)).toHaveCount(0);
    await expect(knob).toHaveText("2\u00a0skeins");
  };
  let at = await slideTo(page, "dmc:310", "up", 1, 2);
  await page.mouse.move(at.sx - 90, at.sy, { steps: 6 });
  await expect(chosen(page)).toHaveCount(0);
  await expect(knob).toHaveText("2\u00a0skeins");
  // back in the column it is chosen again
  await page.mouse.move(at.sx, at.sy, { steps: 6 });
  await expect(chosen(page)).toHaveText("3 m");
  await page.mouse.move(at.sx - 90, at.sy, { steps: 6 });
  await page.mouse.up();
  await same();

  at = await slideTo(page, "dmc:310", "up", 0, 1);
  await page.mouse.move(at.x, at.y, { steps: 6 });
  await page.mouse.up();
  await same();

  await slideTo(page, "dmc:310", "up", 0, 1);
  await page.keyboard.press("Escape");
  await same();
  await page.mouse.up();
  await same();

  await hold(page, "dmc:310");
  await page.waitForTimeout(400);
  await page.mouse.up();
  await same();
  await expect(page.getByTestId("page-toast")).toHaveCount(0);
  expect(inStash(server, "310")).toEqual([2, 0]);
});

test("a quick press never shows the columns; let go of a slide they fold once, and the number never goes back", async ({ page, context }) => {
  await stashView(page, context, [skein("310", 1)]);
  const knob = amountOf(page, "dmc:310");
  // every state the page goes through: the columns that came, the pictures of them that fold, what the button says
  await page.evaluate(() => {
    const seen = { came: 0, folds: 0, words: [] as string[] };
    Object.assign(window, { seen });
    new MutationObserver((all) => {
      for (const m of all) for (const n of m.addedNodes) if (n instanceof HTMLElement && n.querySelector("[data-cell]")) {
        if (n.dataset.testid === "amount-lanes") seen.came++;
        else if ("still" in n.dataset) seen.folds++;
      }
      const w = document.querySelector('[data-colour="dmc:310"] [data-testid="row-amount"]')?.textContent ?? "";
      if (seen.words.at(-1) !== w) seen.words.push(w);
    }).observe(document.body, { childList: true, subtree: true, characterData: true });
  });
  const seen = () => page.evaluate(() => (window as unknown as { seen: { came: number; folds: number; words: string[] } }).seen);
  await knob.click();
  await expect(knob).toHaveText("2\u00a0skeins");
  await page.waitForTimeout(300);
  expect(await seen()).toMatchObject({ came: 0, folds: 0 });
  await slideTo(page, "dmc:310", "up", 0, 1);
  await expect(knob).toHaveText("4\u00a0skeins");
  await page.mouse.up();
  await expect(page.locator("[data-still] [data-cell]")).toHaveCount(0);
  await expect(lanes(page)).toHaveCount(0);
  await expect(page.getByTestId("page-toast").last()).toContainText("+2 skeins");
  await page.waitForTimeout(300);
  const { came, folds, words } = await seen();
  expect([came, folds]).toEqual([1, 1]);
  expect(words.at(-1)).toBe("4\u00a0skeins");
  // once it says the new total it stays there
  expect(words.slice(words.lastIndexOf("3\u00a0skeins") + 1)).toEqual(["4\u00a0skeins"]);
});

test("near the window's edge the steps get lower, then fewer; nothing goes outside", async ({ page, context }) => {
  await page.setViewportSize({ width: 1240, height: 560 });
  await stashView(page, context);
  await page.getByTestId("thread-search").fill("");
  const all = page.getByTestId("thread-list").getByTestId("row-amount");
  const inside = async () => {
    const boxes = await lanes(page).locator("[data-cell]").evaluateAll((els) => els.map((e) => e.getBoundingClientRect()).map((b) => [b.left, b.top, innerWidth - b.right, innerHeight - b.bottom]));
    expect(boxes.length).toBeGreaterThan(2);
    for (const b of boxes) expect(Math.min(...b)).toBeGreaterThanOrEqual(0);
  };
  for (const [row, by] of [[all.first(), -1], [all.nth(4), 1]] as const) {
    const b = (await row.boundingBox())!, x = b.x + b.width / 2, y = b.y + b.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await expect(lanes(page).locator("[data-cell]").first()).toBeVisible();
    await inside();
    await page.mouse.move(x, by < 0 ? 2 : 558, { steps: 5 });
    await inside();
    await page.keyboard.press("Escape");
    await page.mouse.up();
    await expect(lanes(page)).toHaveCount(0);
  }
});

test("the amount's keys: Enter one more, ↑ ↓ a skein, ← → a metre; a number types it, Enter saves and goes to the next row", async ({ page, context }) => {
  const server = await stashView(page, context);
  const knob = amountOf(page, "dmc:310");
  await knob.focus();
  await page.keyboard.press("Enter");
  await expect.poll(() => inStash(server, "310")).toEqual([1, 0]);
  await page.keyboard.press("ArrowUp");
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => inStash(server, "310")).toEqual([2, 1]);
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => inStash(server, "310")).toEqual([1, 0]);
  await page.keyboard.type("2");
  const typed = rowOf(page, "dmc:310").getByTestId("row-amount-typed");
  await expect(typed).toHaveValue("2");
  await typed.fill("2 + 3m");
  await typed.press("Enter");
  await expect.poll(() => inStash(server, "310")).toEqual([2, 3]);
  await expect(amountOf(page, "dmc:311")).toBeFocused();
});

test("the amount typed so that it can't be read: said in the row and in a toast, nothing saved", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 2)]);
  await amountOf(page, "dmc:310").focus();
  await page.keyboard.type("7");
  const typed = rowOf(page, "dmc:310").getByTestId("row-amount-typed");
  await typed.fill("abc");
  await typed.press("Enter");
  await expect(rowOf(page, "dmc:310").getByRole("alert")).toHaveText("Try 2, ½ or 3m");
  await expect(page.getByTestId("page-toast")).toContainText("That’s not an amount");
  expect(inStash(server, "310")).toEqual([2, 0]);
});

test("typed with a sign it adds or takes, one change with one Undo; a number alone is exactly that", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 1)]);
  const knob = amountOf(page, "dmc:310"), toast = page.getByTestId("page-toast").last();
  const type = async (first: string, rest: string) => {
    await knob.focus();
    await page.keyboard.press(first);
    await expect(rowOf(page, "dmc:310").getByTestId("row-amount-typed")).toHaveValue(first);
    await page.keyboard.type(rest);
    await page.keyboard.press("Enter");
  };
  await type("+", "2 + 1.5m");
  await expect.poll(() => inStash(server, "310")).toEqual([3, 1.5]);
  await expect(toast).toContainText("+2 skeins + 1.5 m — DMC 310");
  await toast.getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => inStash(server, "310")).toEqual([1, 0]);
  await type("-", "1m");
  await expect.poll(() => inStash(server, "310")).toEqual([0, 7]);
  await type("-", "20m");
  await expect.poll(() => inStash(server, "310")).toBeUndefined();
  await expect(toast).toContainText("−7 m — DMC 310");
  await type("2", "");
  await expect.poll(() => inStash(server, "310")).toEqual([2, 0]);
});

test("in Ukrainian the toast says 2,5 м", async ({ page, context }) => {
  await account(context, { stash: [skein("310", 3)] });
  await page.goto("/uk/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("31");
  await slideTo(page, "dmc:310", "up", 2, 2);
  await expect(chosen(page)).toHaveText("2,5 м");
  await page.mouse.up();
  await expect(page.getByTestId("page-toast").last()).toContainText("+2,5 м — DMC 310");
});

test("Go to leads to the amount; a number and Enter save it and go back to Go to; a code not there is said", async ({ page, context }) => {
  const server = await stashView(page, context);
  await page.getByTestId("thread-search").fill("");
  await page.getByTestId("go-to").fill("321");
  await page.getByTestId("go-to").press("Enter");
  await expect(amountOf(page, "dmc:321")).toBeFocused();
  await page.keyboard.type("4");
  await page.keyboard.press("Enter");
  await expect.poll(() => inStash(server, "321")).toEqual([4, 0]);
  await expect(page.getByTestId("go-to")).toBeFocused();
  await page.getByTestId("go-to").fill("99999");
  await page.getByTestId("go-to").press("Enter");
  await expect(page.getByRole("alert").filter({ hasText: "No 99999 in this list" })).toBeVisible();
});

test("a row's ⋯: out of the stash, with Undo; without the Pro plan the amounts are only said", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 3)]);
  await rowOf(page, "dmc:310").getByRole("button", { name: "More for 310" }).click();
  await page.getByRole("menuitem", { name: "Remove from my stash" }).click();
  await expect.poll(() => server.items("stash").size).toBe(0);
  await page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => inStash(server, "310")).toEqual([3, 0]);
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "free", admin: false, roles: { design: "use", stitch: "read" } } }));
  await page.reload();
  await expect(page.getByTestId("list-read-only")).toBeVisible();
  // the search isn't kept through a reload, and the list is drawn in part
  await page.getByTestId("thread-search").fill("31");
  await expect(rowOf(page, "dmc:310")).toContainText("3 skeins");
  await expect(amountOf(page, "dmc:310")).toHaveCount(0);
  await expect(rowOf(page, "dmc:310").getByRole("button", { name: /^More for/ })).toHaveCount(0);
});

test("Preciosa in two sizes: a row each, named with its size; a press adds 5 g", async ({ page, context }) => {
  const server = new SyncServer();
  seed(server, "stash", ["10/0", "11/0"].map((size) => ({ id: `stash:preciosa:10020:${size}`, what: "bead", ref: "preciosa:10020", size, packs: 0, loose: 0, scraps: 0, grams: 5 })));
  await signedInAccount(context, { server });
  await page.goto("/en/beads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^Preciosa\b/ }).click();
  await page.getByTestId("thread-search").fill("10020");
  const rows = rowOf(page, "preciosa:10020");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("10/0");
  await expect(rows.nth(1)).toContainText("11/0");
  await rows.nth(1).getByTestId("row-amount").click();
  await expect(rows.nth(1).getByTestId("row-amount")).toContainText("10 g");
  await expect.poll(() => [...server.items("stash").values()].map((i) => (i as unknown as { grams: number }).grams).sort((a, b) => a - b)).toEqual([5, 10]);
});

test("a list of several brands: a row's ⋯ says the brand too", async ({ page, context }) => {
  await account(context, { stash: [skein("310", 3)] });
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^All brands\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await expect(rowOf(page, "dmc:310").getByRole("button", { name: "More for DMC 310" })).toHaveCount(1);
});

test("designing: the compact list has the same rows, without amounts or stash, and duplicates from ⋯", async ({ page, context }) => {
  await account(context, { mode: "design", stash: [skein("310", 3)] });
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = rowOf(page, "dmc:310");
  await expect(row).toContainText("Black");
  await expect(row).not.toContainText("3 skeins");
  await expect(row.getByTestId("row-amount")).toHaveCount(0);
  await row.getByRole("button", { name: "More for 310" }).click();
  await page.getByRole("menuitem", { name: "Duplicate" }).click();
  await expect(page.getByTestId("thread-dialog")).toBeVisible();
});

test("Ordering: the groups fold and stay folded; a row says what lacks and what is left over; the sum at the foot", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await page.goto("/en/threads");
  await page.getByTestId("view-shopping").click();
  const red = page.getByTestId("order-row").filter({ hasText: "DMC 321" });
  await expect(red).toContainText("Missing 12 m ≈ 2 skeins");
  await expect(red).toContainText("needs 12 m for «Storks», 4 m left over");
  await expect(page.getByTestId("order-foot")).toContainText("2 to order, 5 skeins");
  await page.getByTestId("order-todo-toggle").click();
  await expect(page.getByTestId("order-todo-toggle")).toHaveAttribute("aria-expanded", "false");
  await page.reload();
  await expect(page.getByTestId("order-todo-toggle")).toHaveAttribute("aria-expanded", "false");
  await expect(red).not.toBeVisible();
  await page.getByTestId("order-todo-toggle").click();
  await expect(red).toBeVisible();
});

test("the stash can't be reached: said with Try again, not as an empty stash", async ({ page, context }) => {
  await signedInAccount(context);
  // it comes back with the press only: the sync tries by itself too, and would take the button away
  const pressed = () => page.evaluate(() => "pressed" in window);
  await context.route("**/api/sync/pull*", async (r) => ((await pressed()) ? r.fallback() : r.fulfill({ status: 500, json: {} })));
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await expect(page.getByTestId("stash-failed")).toContainText("The stash can’t be reached");
  const retry = page.getByTestId("stash-failed").locator("..").getByTestId("retry");
  await page.evaluate(() => addEventListener("click", () => Object.assign(window, { pressed: true }), true));
  await retry.click();
  await expect(page.getByTestId("thread-list").getByTestId("row-amount").first()).toBeVisible();
});

test("a slide adds to what another device made meanwhile; a typed number is that number (redesign 4b, B7)", async ({ page, context }) => {
  const server = await stashView(page, context, [skein("310", 3)]);
  await expect(amountOf(page, "dmc:310")).toContainText("3 skeins");
  // the other device has just made it 5; here it isn't known yet
  const row = () => [...server.rows.values()].find((r) => r.id === "stash:dmc:310")!, rev = row().rev;
  server.push("stash", "stash:dmc:310", skein("310", 5) as never, rev, ["other:1"], "other");
  await slideTo(page, "dmc:310", "up", 0, 1);
  await page.mouse.up();
  await expect.poll(() => inStash(server, "310")).toEqual([7, 0]);
  await expect(amountOf(page, "dmc:310")).toContainText("7 skeins");
  server.push("stash", "stash:dmc:310", skein("310", 9) as never, row().rev, ["other:2"], "other");
  await amountOf(page, "dmc:310").focus();
  await page.keyboard.type("4");
  await page.keyboard.press("Enter");
  await expect.poll(() => inStash(server, "310")).toEqual([4, 0]);
  await expect(amountOf(page, "dmc:310")).toContainText("4 skeins");
});
