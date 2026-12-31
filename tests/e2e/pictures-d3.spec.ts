// Redesign D3: the pictures of the sync sign, its panel in its states, its dialogs and messages, to lay beside the
// canvas's board S5-sync-web-parts. Not a test — only with REDESIGN_PICTURES=1. They go to the main folder:
//   REDESIGN_PICTURES=1 E2E_PORT=3213 pnpm exec playwright test pictures-d3 --project=desktop --workers=2
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { asInstalled, seed, signedInAccount } from "./account";
import { seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/D3");
const WIDTHS = [1440, 1240, 920, 720];
const LOOKS = [["light", "937-light"], ["dark", "550-dark"]] as const;
const DAY = 864e5;
const black = (skeins: number) => ({ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins, metres: 0 });
const never = () => new Promise<never>(() => {});

async function prepare(context: BrowserContext, look: string) {
  await seen(context);
  await context.addInitScript((l) => {
    localStorage.setItem("xbird.look", l);
    localStorage.setItem("xbird.mode", "stitch");
  }, look);
}
function account(context: BrowserContext, server = new SyncServer()) {
  // once per server: two browsers of one account share its devices
  if (!("devices" in server)) Object.assign(server, {
    devices: { phone: "Android · Chrome", pad: "iPad · Safari" },
    seen: { phone: { at: Date.now() - DAY, pending: 0 }, pad: { at: Date.now() - 3 * DAY, pending: 2 } },
  });
  return signedInAccount(context, { server });
}
async function openBlack(page: Page) {
  await page.goto("/uk/threads");
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await expect(page.getByTestId("stash-section")).toBeVisible();
}
const skein = (page: Page) => page.getByTestId("stash-section").getByTestId("add-skein").click();
const synced = (page: Page) => expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 20_000 });
async function offline(page: Page) {
  await page.context().setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
}
const openPanel = async (page: Page) => {
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("sync-panel")).toBeVisible();
};

/** The page as it now stands, in a window of each width; `panel`: opened again if the new width shut it. */
async function shoot(page: Page, state: string, shade: string, panel = false) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    if (panel && !(await page.getByTestId("sync-panel").isVisible())) await openPanel(page);
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.fonts.ready);
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    await page.screenshot({ path: `${OUT}/S5-sync-web-parts-${state}-${shade}-${width}.png` });
  }
}

/** Each state from a quiet browser: what to do, then whether the panel is in the picture. */
const STATES: Record<string, { panel?: boolean; make: (page: Page, context: BrowserContext) => Promise<void> }> = {
  "synced": { make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
  } },
  "panel-synced": { panel: true, make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await openPanel(page);
  } },
  "panel-installed": { panel: true, make: async (page, context) => {
    await asInstalled(context);
    await account(context);
    await openBlack(page);
    await synced(page);
    await openPanel(page);
  } },
  "panel-syncing": { panel: true, make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await page.route("**/api/sync/pull*", never);
    await openPanel(page);
    await page.getByTestId("sync-now").click();
    await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "syncing");
  } },
  "panel-offline": { panel: true, make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await offline(page);
    await skein(page);
    await expect(page.getByTestId("sync-word")).toBeVisible();
    await openPanel(page);
  } },
  "panel-first-read": { panel: true, make: async (page, context) => {
    const server = Object.assign(new SyncServer(), { page: 2 });
    seed(server, "stash", ["310", "321", "666", "700", "796", "838"].map((c) => ({ ...black(1), id: `stash:dmc:${c}`, ref: `dmc:${c}` })));
    await account(context, server);
    // the first page of the read arrives, the next never does
    await page.route("**/api/sync/pull*", (r) => (/[?&]since=0\b/.test(r.request().url()) ? r.fallback() : never()));
    await page.goto("/uk/threads");
    await expect(page.getByTestId("loading-bar")).toBeVisible();
    await openPanel(page);
  } },
  "panel-problems": { panel: true, make: async (page, context) => {
    const a = await account(context);
    await openBlack(page);
    await synced(page);
    a.answer(413, { error: "too_large" });
    await skein(page);
    await expect(page.getByTestId("sync-word")).toBeVisible();
    await openPanel(page);
  } },
  "problem-toast": { make: async (page, context) => {
    const a = await account(context);
    await openBlack(page);
    await synced(page);
    a.answer(413, { error: "too_large" });
    await skein(page);
    await expect(page.getByTestId("page-toast")).toBeVisible();
  } },
  "session-word": { make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await page.route("**/api/sync/pull*", (r) => r.fulfill({ status: 401, json: {} }));
    await skein(page);
    await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "attention");
  } },
  "reset": { make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await page.route(/\/api\/items\/stash\//, (r) => r.abort());
    await skein(page);
    await openPanel(page);
    await page.getByTestId("sync-reset").click();
    await expect(page.getByTestId("sync-reset-dialog")).toBeVisible();
  } },
  "discard": { make: async (page, context) => {
    const a = await account(context);
    await openBlack(page);
    await synced(page);
    a.answer(413, { error: "too_large" });
    await skein(page);
    await expect(page.getByTestId("sync-word")).toBeVisible();
    await openPanel(page);
    await page.getByTestId("sync-problems").getByRole("button", { name: "Відкинути мою зміну…" }).click();
    await expect(page.getByRole("dialog", { name: "Відкинути цю зміну?" })).toBeVisible();
  } },
  "sign-out": { make: async (page, context) => {
    await account(context);
    await openBlack(page);
    await synced(page);
    await page.route(/\/api\/items\/stash\//, (r) => r.abort());
    await skein(page);
    await page.getByTestId("account").getByRole("button").first().click();
    await page.getByRole("menuitem", { name: "Вийти" }).click();
    await expect(page.getByRole("button", { name: "Однаково вийти" })).toBeVisible();
  } },
  "db-outdated": { make: async (page, context) => {
    await account(context);
    await page.goto("/uk/threads");
    await synced(page);
    const other = await context.newPage();
    await other.goto("/en/privacy");
    await other.evaluate(() => new Promise((ok) => {
      const r = indexedDB.open("xbird-u-u", 3);
      r.onsuccess = () => ok(r.result.close());
    }));
    await expect(page.getByTestId("db-outdated")).toBeVisible();
  } },
  "db-blocked": { make: async (page, context) => {
    await account(context);
    const old = await context.newPage();
    await old.goto("/icon.svg");
    await old.evaluate(() => new Promise((ok) => {
      const r = indexedDB.open("xbird-u-u", 1);
      r.onsuccess = () => ok(((window as unknown as { held: IDBDatabase }).held = r.result) && true);
    }));
    await page.goto("/uk/threads");
    await expect(page.getByTestId("db-blocked")).toBeVisible();
  } },
};

for (const [shade, look] of LOOKS) {
  for (const [state, { panel, make }] of Object.entries(STATES))
    test(`${state}, ${shade}`, async ({ page, context }) => {
      await prepare(context, look);
      await make(page, context);
      await shoot(page, state, shade, panel);
    });

  // two devices typed a different amount: the second keeps its own, and both ways out stand in the panel
  test(`panel-conflict, ${shade}`, async ({ browser }) => {
    const server = new SyncServer();
    seed(server, "stash", [black(1)]);
    const [one, two] = await Promise.all([1, 2].map(async () => {
      const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
      await asInstalled(context);
      await prepare(context, look);
      await context.addInitScript(() => localStorage.setItem("xbird.threadsView", "compact"));
      await account(context, server);
      const page = await context.newPage();
      await page.goto("/uk/threads");
      await page.getByTestId("thread-search").fill("310");
      await expect(page.locator("[data-colour='dmc:310'] [data-testid=row-amount]").first()).toBeVisible();
      return page;
    })) as [Page, Page];
    await two.context().setOffline(true);
    const type = async (page: Page, v: string) => {
      const field = page.locator("[data-colour='dmc:310'] [data-testid=row-amount]").first();
      await field.focus();
      await page.keyboard.type(v);
      await page.keyboard.press("Enter");
    };
    await type(one, "3");
    await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
    await type(two, "5");
    await two.context().setOffline(false);
    await two.evaluate(() => window.dispatchEvent(new Event("online")));
    await expect(two.getByTestId("sync-word")).toBeVisible({ timeout: 15_000 });
    await openPanel(two);
    await shoot(two, "panel-conflict", shade, true);
    await one.context().close();
    await two.context().close();
  });
}
