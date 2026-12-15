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

test("Ordering view, the To buy filter turned off: any colour can be ordered — not only what's needed or listed (quick wins QW2)", async ({ page, context }) => {
  const account = await signedInAccount(context);
  await page.goto("/en/threads");
  await page.getByRole("button", { name: "Ordering" }).click();
  // the view turns "To buy" on once; the filters stay the person's to change
  const toBuy = page.getByTestId("stash-filters").getByRole("switch", { name: /To buy/ });
  await expect(toBuy).toBeChecked();
  await page.getByTestId("stash-buy").click();
  await expect(toBuy).not.toBeChecked();
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  const row = page.getByTestId("shop-row").first();
  await expect(row.getByTestId("to-buy-n")).toHaveValue("1");
  await row.getByTestId("order").click();
  await expect(page.getByTestId("page-toast")).toBeVisible();
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 15_000 }).toMatchObject({ ordered: { skeins: 1 } });
  // ordering doesn't put it on the shopping list
  expect(account.server.items("want").size).toBe(0);
});

test("a fabric's panel, stitching: In my projects instead of In my designs, as Floss and Beads", async ({ page, context }) => {
  await signedInAccount(context);
  await page.goto("/en/fabrics");
  const section = page.getByTestId("fabric-patterns");
  await expect(section.getByRole("heading", { name: "In my projects" })).toBeVisible();
  await expect(section).toContainText("Not in any of my projects yet.");
});
