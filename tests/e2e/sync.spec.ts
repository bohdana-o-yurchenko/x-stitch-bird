// B68 step B (§16.2): the records engine as a person meets it — the sync status, Problems, two tabs, two devices,
// Reset this device, signing out with changes waiting, and a warm open that never waits for the server (I12).
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { asInstalled, seed, signedInAccount } from "./account";

const black = (skeins: number) => ({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins, metres: 0 });

async function prepare(context: BrowserContext, view?: string) {
  await context.addInitScript((v) => {
    localStorage.setItem("xbird.mode", "stitch");
    if (v) localStorage.setItem("xbird.threadsView", v);
  }, view ?? null);
}

async function openBlack(page: Page) {
  await page.goto("/en/threads");
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await expect(page.getByTestId("stash-section")).toBeVisible();
}

test("the session ended: the status says sign in again; the change is kept", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  await openBlack(page);
  await page.route("**/api/sync/pull*", (r) => r.fulfill({ status: 401, json: { error: "session" } }));
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("sync-word")).toContainText("Sign in again to sync");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "attention");
  expect(account.server.items("stash").has("stash:dmc:310")).toBe(false);
});

test("a change the account refuses is set aside in Problems — toast, word, and the list — and the screen goes back", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  await openBlack(page);
  account.answer(413, { error: "too_large" });
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("page-toast")).toContainText("too large to save");
  await expect(page.getByTestId("sync-word")).toContainText("1 problem");
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).not.toContainText("1 skein");
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("sync-problems")).toContainText("DMC 310");
});

test("two tabs: one syncs, both show the change", async ({ context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  const a = await context.newPage(), b = await context.newPage();
  await openBlack(a);
  await openBlack(b);
  await a.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(b.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("1", { timeout: 10_000 });
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 1 });
  expect(account.pushes.filter((p) => p.base !== null)).toHaveLength(1);
});

test("two devices type a different amount of the same colour: the second keeps its own and hears it, naming the first (B2)", async ({ browser }) => {
  const server = new SyncServer();
  seed(server, "stash", [black(1)]);
  const devices = await Promise.all([1, 2].map(async () => {
    const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
    await asInstalled(context);
    await prepare(context, "compact");
    await signedInAccount(context, { server });
    const page = await context.newPage();
    await page.goto("/en/threads");
    await page.getByTestId("thread-search").fill("310");
    await expect(page.locator("[data-ref='dmc:310'][data-testid=row-amount]").first()).toBeVisible();
    return { context, page };
  }));
  const [one, two] = devices as [typeof devices[0], typeof devices[0]];
  await two.context.setOffline(true);
  const type = async (page: Page, v: string) => {
    const field = page.locator("[data-ref='dmc:310'][data-testid=row-amount]").first();
    await field.click();
    await field.fill(v);
    await field.press("Enter");
  };
  await type(one.page, "3");
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await type(two.page, "5");
  await two.context.setOffline(false);
  await two.page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(two.page.getByTestId("page-toast")).toContainText(/DMC 310 was also changed on .+ · .+ — kept yours/, { timeout: 15_000 });
  // kept yours: this device's amount stays (and goes up)
  await expect(two.page.locator("[data-ref='dmc:310'][data-testid=row-amount]").first()).toHaveValue(/^5\b/);
  // Keep theirs (while the toast is there): the other device's amount comes back
  await two.page.getByTestId("page-toast").getByRole("button", { name: "Keep theirs" }).click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  for (const d of devices) await d.context.close();
});

test("Reset this device: read again from the account", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  seed(account.server, "stash", [black(4)]);
  await openBlack(page);
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("4");
  await page.getByTestId("sync-button").click();
  await page.getByTestId("sync-reset").click();
  await page.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("4");
});

test("signing out with changes not in the account yet asks first", async ({ page, context }) => {
  await prepare(context);
  await signedInAccount(context);
  await openBlack(page);
  await page.route(/\/api\/items\/stash\//, (r) => r.abort());
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await page.getByTestId("account").getByRole("button").first().click();
  await page.getByRole("menuitem", { name: "Sign out" }).click();
  await expect(page.getByRole("dialog")).toContainText("1 change hasn't reached your account yet");
  await expect(page.getByRole("button", { name: "Sign out anyway" })).toBeVisible();
});

test("a warm open never waits for the server: with every answer held, the stash shows from this device (I12)", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  seed(account.server, "stash", [black(4)]);
  await openBlack(page);
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("4");
  // the server stops answering at all
  await context.route("**/api/**", () => new Promise(() => {}));
  await page.reload();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("4");
});
