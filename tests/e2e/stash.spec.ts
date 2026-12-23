// B68 step B: the stash on the records engine — kept on this device at once, synced behind; never lost.
import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";

async function openBlack(page: Page) {
  await page.goto("/en/threads");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await expect(page.getByTestId("stash-section")).toBeVisible();
}

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
});

test("a change the account refuses for now is sent again until it's taken; the status says synced after", async ({ page, context }) => {
  const account = await signedInAccount(context);
  account.fail(2);
  await openBlack(page);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("1");
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ skeins: 1 });
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
});

test("installed app, offline: the change is kept on this device, through a reload, and goes up once back online", async ({ page, context }) => {
  // the installed app's own window (B68 §14: offline allowed there)
  await context.addInitScript(() => {
    const real = window.matchMedia.bind(window);
    window.matchMedia = (q: string) => {
      const m = real(q);
      if (!q.includes("display-mode: standalone")) return m;
      return new Proxy(m, { get: (t, k) => (k === "matches" ? true : typeof Reflect.get(t, k) === "function" ? (Reflect.get(t, k) as (...a: unknown[]) => unknown).bind(t) : Reflect.get(t, k)) });
    };
  });
  const account = await signedInAccount(context);
  await openBlack(page);
  await context.setOffline(true);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("2");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", /offline|syncing|synced/);
  expect(account.server.items("stash").has("stash:dmc:310")).toBe(false);
  // closed and opened again, still offline: it's there
  await context.setOffline(false);
  await page.route("**/api/**", (r) => r.abort(), { times: 1000 });
  await page.reload();
  // (the page opens on the colour picked last: its panel is there again)
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("2");
  await expect(page.getByTestId("sync-word")).toContainText("2");
  // back: it goes up, applied once
  await page.unroute("**/api/**");
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ skeins: 2 });
});

test("a browser tab offline: the stash stays editable, told to install the app — and the change goes up with the connection (B69 D1)", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await openBlack(page);
  await context.setOffline(true);
  await expect(page.getByTestId("sync-word")).toContainText("Offline");
  await expect(page.getByTestId("page-toast")).toContainText("Install the app");
  // (a mocked route answers even "offline": the push must not get there yet)
  await page.route(/\/api\/items\//, (r) => r.abort());
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("1");
  await page.unroute(/\/api\/items\//);
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ skeins: 1 });
});

test("a colour put on the list from the Stash view is in Ordering, and Ordered moves it to On its way (To buy on)", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = page.getByTestId("thread-list").locator("li").first();
  await row.hover();
  await row.getByRole("button", { name: "More for DMC 310" }).click();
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
  await expect(row.getByTestId("row-note")).toHaveText("for the owl");
  // the row is as tall as one without a note
  const rows = page.getByTestId("thread-list").locator("li");
  await page.getByTestId("thread-search").fill("31");
  await expect(rows.nth(1)).toBeVisible();
  const heights = await rows.evaluateAll((all) => all.slice(1, 5).map((r) => r.getBoundingClientRect().height));
  expect(new Set(heights.map(Math.round)).size).toBe(1);
});


test("the Stash view's − / + open their amounts anywhere over the row's height, and close when the pointer leaves — after a click too", async ({ page, context }) => {
  await signedInAccount(context);
  await page.goto("/en/threads");
  await page.getByTestId("view-compact").click();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = page.getByTestId("thread-list").locator("li").first();
  const add = row.getByTestId("add-skein");
  const opts = add.locator("xpath=..");
  const box = (await row.boundingBox())!, control = (await row.getByTestId("row-stash").boundingBox())!;
  // the row's top edge, over the + side
  await page.mouse.move(control.x + control.width - 60, box.y + 2);
  await expect(opts).toHaveCSS("opacity", "1");
  await add.click();
  await page.mouse.move(5, 5);
  await expect(opts).toHaveCSS("opacity", "0");
});
