// B68 step B (§16.2): the records engine as a person meets it — the sync status, Problems, two tabs, two devices,
// Reset this device, signing out with changes waiting, and a warm open that never waits for the server (I12).
import { expect, test, type Browser, type BrowserContext, type Page, type Route } from "@playwright/test";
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
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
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

test("changed offline, back online with the session ended: kept, a sign-in overlay (not a banner), then it goes up (mobile 1.10)", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  await openBlack(page);
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("sync-word")).toHaveText("1 waiting");
  expect(account.server.items("stash").has("stash:dmc:310")).toBe(false);
  // days later: the network is back, the session is over
  const signedOut = (r: Route) => r.fulfill({ json: null });
  await context.route("**/api/auth/get-session*", signedOut);
  const refused = (r: Route) => r.fulfill({ status: 401, json: { error: "session" } });
  await context.route("**/api/sync/pull*", refused);
  await context.setOffline(false);
  await page.reload();
  const overlay = page.getByTestId("sign-in-dialog");
  await expect(overlay).toBeVisible();
  await expect(overlay).toContainText("Your session ended");
  // who it was is already in the field (redesign D2)
  await expect(overlay.getByTestId("sign-in-email")).toHaveValue("e2e@example.com");
  // still the person's own data, not a guest's: the change is there and waits
  await page.getByTestId("sign-in-dialog").getByRole("button", { name: /close/i }).click();
  await expect(page.getByTestId("sync-word")).toContainText("Sign in again to sync");
  await expect(page.getByTestId("account")).toBeVisible();
  expect(account.server.items("stash").has("stash:dmc:310")).toBe(false);
  // signed in again
  await context.unroute("**/api/auth/get-session*", signedOut);
  await context.unroute("**/api/sync/pull*", refused);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => account.server.items("stash").get("stash:dmc:310"), { timeout: 20_000 }).toMatchObject({ skeins: 1 });
});

test("the session ended: it is said once, not by two messages one over the other (redesign D3)", async ({ page, context }) => {
  await prepare(context);
  await signedInAccount(context);
  await openBlack(page);
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("sync-word")).toHaveText("1 waiting");
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
  let refused = 0;
  await context.route("**/api/sync/pull*", (r) => {
    refused++;
    return r.fulfill({ status: 401, json: { error: "session" } });
  });
  // every message that ever comes to the page, counted as it is put there
  await context.addInitScript(() => {
    const said: string[] = [];
    (window as unknown as { __said: string[] }).__said = said;
    new MutationObserver((list) => {
      for (const m of list) {
        for (const n of m.addedNodes) {
          if (!(n instanceof HTMLElement)) continue;
          const toasts = n.matches("[data-testid=page-toast]") ? [n] : [...n.querySelectorAll("[data-testid=page-toast]")];
          for (const t of toasts) said.push(t.textContent ?? "");
        }
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await context.setOffline(false);
  await page.reload();
  await page.getByTestId("sign-in-dialog").getByRole("button", { name: /close/i }).click();
  await expect(page.getByTestId("sync-word")).toContainText("Sign in again to sync");
  // another page of the app, and the tab looked at again: still the same session, nothing new to say
  await page.getByRole("link", { name: "Beads" }).click();
  await expect(page).toHaveURL(/\/beads/);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect(page.getByTestId("sync-word")).toContainText("Sign in again to sync");
  await page.waitForLoadState("networkidle");
  const said = await page.evaluate(() => (window as unknown as { __said: string[] }).__said.filter((t) => t.includes("Sign in again to sync")));
  expect(said, `the account refused ${refused} reads`).toHaveLength(1);
});

test("the editor says the sync's moments too: offline, as a toast (mobile 1.5)", async ({ page, context }) => {
  await prepare(context);
  await signedInAccount(context);
  await page.goto("/en/editor");
  await page.waitForFunction(() => window.__xbird?.state.ready === true);
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByTestId("page-toast")).toContainText("Offline — changes wait until you're back");
});

test("the browser is asked to keep this device's copy — and asked again once installed (mobile 1.11)", async ({ page, context }) => {
  await prepare(context);
  await context.addInitScript(() => {
    (window as unknown as { __asked: number }).__asked = 0;
    Object.defineProperty(navigator, "storage", { configurable: true, value: { persisted: async () => false, persist: async () => { (window as unknown as { __asked: number }).__asked++; return false; }, estimate: async () => ({}) } });
  });
  await signedInAccount(context);
  await page.goto("/en/threads");
  const asked = () => page.evaluate(() => (window as unknown as { __asked: number }).__asked);
  await expect.poll(asked).toBeGreaterThan(0);
  const before = await asked();
  // installed: the browser may grant now what it refused in a tab
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(asked).toBeGreaterThan(before);
});

test("Reset this device waits for the internet: off while offline, and says why", async ({ page, context }) => {
  await prepare(context);
  await signedInAccount(context);
  await openBlack(page);
  await context.setOffline(true);
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "offline");
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("sync-reset")).toBeDisabled();
  await expect(page.getByTestId("sync-reset-hint")).toContainText("offline");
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
  // the message leads to its answers
  await page.getByTestId("page-toast").getByRole("button", { name: "Details" }).click();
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
  // (what was seen — the version — goes to the account by itself, SPEC §15.109)
  expect(account.pushes.filter((p) => p.base !== null && p.id !== "tips")).toHaveLength(1);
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
    await expect(page.locator("[data-colour='dmc:310'] [data-testid=row-amount]")).toBeVisible();
    return { context, page };
  }));
  const [one, two] = devices as [typeof devices[0], typeof devices[0]];
  await two.context.setOffline(true);
  const type = async (page: Page, v: string) => {
    // typed on the row's amount (redesign C2)
    await page.locator("[data-colour='dmc:310'] [data-testid=row-amount]").focus();
    await page.keyboard.type(v);
    await page.keyboard.press("Enter");
  };
  await type(one.page, "3");
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await type(two.page, "5");
  await two.context.setOffline(false);
  await two.page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect(two.page.getByTestId("page-toast")).toContainText(/DMC 310 was also changed on .+, .+ — kept yours/, { timeout: 15_000 });
  // kept yours: this device's amount stays (and goes up)
  await expect(two.page.locator("[data-colour='dmc:310'] [data-testid=row-amount]")).toContainText("5 skeins");
  // Take theirs (while the toast is there; it names the device and the time): the other device's amount comes back
  await two.page.getByTestId("page-toast").getByRole("button", { name: /^Take the one from \w+, \d\d:\d\d$/ }).click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  // Undo: this device's again, and the question with it — answered from the panel this time (redesign L9)
  await expect(two.page.getByTestId("page-toast")).toContainText(/DMC 310: took the version from \w+/);
  await two.page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 5 });
  await two.page.getByTestId("sync-button").click();
  const problems = two.page.getByTestId("sync-problems");
  await expect(problems).toContainText("DMC 310 was changed on two devices. Now it’s this one’s version.");
  await expect(problems.getByRole("button", { name: /^Take the one from \w+, \d\d:\d\d$/ })).toBeVisible();
  await problems.getByRole("button", { name: /^Keep this device's, \d\d:\d\d$/ }).click();
  await expect(two.page.getByTestId("page-toast")).toContainText("DMC 310: kept this device's version");
  await expect(two.page.getByTestId("sync-problems")).toHaveCount(0);
  expect(server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 5 });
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
  // the dialog stands on its own: a press in it doesn't close it with the panel
  const dialog = page.getByTestId("sync-reset-dialog");
  await dialog.getByRole("heading").click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Cancel", exact: true })).toBeVisible();
  // the read again held: its progress shows on the status icon and in its panel
  let release = () => {};
  const held = new Promise<void>((r) => (release = r));
  await page.route(/\/api\/sync\/pull/, async (r) => {
    await held;
    await r.fallback();
  });
  await dialog.getByRole("button", { name: "Reset", exact: true }).click();
  await expect(page.getByTestId("page-toast")).toContainText("This device is reset");
  await expect(page.getByTestId("loading-bar")).toBeVisible();
  await expect(page.getByTestId("sync-button")).toHaveAccessibleName(/Reading your account|Loading/);
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("sync-loading")).toBeVisible();
  release();
  await expect(page.getByTestId("page-toast")).toContainText("Everything is back on this device", { timeout: 15_000 });
  await expect(page.getByTestId("loading-bar")).toHaveCount(0);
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
  // both ways are plain buttons: neither is pushed (redesign D3)
  const way = (name: string) => page.getByRole("dialog").getByRole("button", { name }).getAttribute("class");
  expect(await way("Sign out anyway")).toBe(await way("Wait for sync"));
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

// B69 H1, H2: a notice is kept in Problems until answered, and answered for the kind it's about

const storks = { id: "project:k7m2x9qa", name: "Storks", status: "planned", fabric: { from: "stash" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1 };

async function device(browser: Browser, server: SyncServer) {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  await asInstalled(context);
  await prepare(context);
  await signedInAccount(context, { server });
  return { context, page: await context.newPage() };
}
const backOnline = async (d: { context: BrowserContext; page: Page }) => {
  await d.context.setOffline(false);
  await d.page.evaluate(() => window.dispatchEvent(new Event("online")));
};

test("a project deleted on another device while changed here, in a hidden tab: kept in Problems; Restore brings it back on both", async ({ browser }) => {
  const server = new SyncServer();
  seed(server, "project", [storks]);
  const a = await device(browser, server), b = await device(browser, server);
  await a.page.goto("/en/projects/k7m2x9qa");
  await b.page.goto("/en/projects");
  await expect(b.page.getByText("Storks")).toBeVisible();
  await a.page.getByTestId("project-name").click();
  await a.context.setOffline(true);
  await a.page.getByTestId("project-name-input").fill("White storks");
  await a.page.getByTestId("project-name-input").press("Enter");
  // the tab goes to the background, and the other device deletes the project
  await a.page.evaluate(() => {
    let state = "hidden";
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => state });
    (window as unknown as { show: () => void }).show = () => {
      state = "visible";
      document.dispatchEvent(new Event("visibilitychange"));
    };
  });
  server.push("project", storks.id, null, server.rows.get(`project/${storks.id}`)!.rev, ["b-del"], "c-other");
  await backOnline(a);
  await expect(a.page.getByTestId("sync-word")).toContainText("1 problem", { timeout: 15_000 });
  await expect(a.page.getByTestId("page-toast").filter({ hasText: "was removed" })).toHaveCount(0);
  await a.page.evaluate(() => (window as unknown as { show: () => void }).show());
  await expect(a.page.getByTestId("page-toast")).toContainText("“White storks” was removed");
  // …and it's still there after the toast is gone and the page opened again
  await a.page.reload();
  await expect(a.page.getByTestId("sync-word")).toContainText("1 problem");
  await a.page.getByTestId("sync-button").click();
  await expect(a.page.getByTestId("sync-problems")).toContainText("“White storks” was removed");
  await a.page.getByTestId("sync-problems").getByRole("button", { name: "Restore it" }).click({ timeout: 5000 });
  await expect.poll(() => server.items("project").get(storks.id)).toMatchObject({ name: "White storks" });
  await expect(a.page.getByTestId("sync-word")).toHaveCount(0);
  await b.page.reload();
  await expect(b.page.getByText("White storks")).toBeVisible();
  for (const d of [a, b]) await d.context.close();
});

test("Taking theirs on a colour to buy brings back the other device's amount — of the shopping list, not the stash", async ({ browser }) => {
  const server = new SyncServer();
  const want = { id: "want:dmc:310", what: "thread", ref: "dmc:310", unit: "skeins", n: 1, at: 1 };
  seed(server, "want", [want]);
  const a = await device(browser, server);
  await a.page.goto("/en/threads");
  await a.page.getByRole("button", { name: "Ordering" }).click();
  const n = a.page.getByTestId("to-buy-n").first();
  await expect(n).toHaveValue("1");
  await a.context.setOffline(true);
  await n.fill("5");
  await n.press("Enter");
  server.push("want", want.id, { ...want, n: 3 }, server.rows.get(`want/${want.id}`)!.rev, ["b-3"], "c-other");
  await backOnline(a);
  await a.page.getByTestId("page-toast").getByRole("button", { name: /^Take the one from / }).click({ timeout: 15_000 });
  await expect.poll(() => server.items("want").get(want.id)).toMatchObject({ n: 3 });
  await expect(n).toHaveValue("3");
  expect(server.items("stash").size).toBe(0);
  await a.context.close();
});

/** A colour of the floss list opened by its code: its panel with the amount. */
async function openColour(page: Page, code: string) {
  await page.getByTestId("thread-search").fill(code);
  await page.getByTestId("thread-list").getByText(code, { exact: true }).first().click();
  await expect(page.getByTestId("colour-panel").getByRole("heading", { name: `DMC ${code}` })).toBeVisible();
}

test("two devices offline, a colour each, back online together: both show both without a reload", async ({ browser }) => {
  test.setTimeout(60_000);
  const server = new SyncServer();
  const a = await device(browser, server), b = await device(browser, server);
  const amount = (page: Page) => page.getByTestId("stash-section").getByTestId("stash-amount");
  for (const [d, code] of [[a, "310"], [b, "321"]] as const) {
    await openBlack(d.page);
    await openColour(d.page, code);
    await d.context.setOffline(true);
    await d.page.getByTestId("stash-section").getByTestId("add-skein").click();
    await expect(amount(d.page)).toContainText("1 skein");
  }
  // both look before either has sent (the slow line of a phone): the case one look can't finish
  let asked = 0;
  let release = () => {};
  const both = new Promise<void>((r) => (release = r));
  for (const d of [a, b]) {
    let first = true;
    await d.page.route(/\/api\/sync\/pull/, async (r) => {
      if (first) {
        first = false;
        if (++asked === 2) release();
        await both;
      }
      await r.fallback();
    });
  }
  // (the browser says "online" itself: a second event from here would hide the fault with a second cycle)
  await Promise.all([a.context.setOffline(false), b.context.setOffline(false)]);
  await expect.poll(() => [...server.items("stash").keys()].sort(), { timeout: 15_000 }).toEqual(["stash:dmc:310", "stash:dmc:321"]);
  // each looks at the other's colour: it arrives by itself
  for (const [d, code] of [[a, "321"], [b, "310"]] as const) {
    await openColour(d.page, code);
    await expect(amount(d.page)).toContainText("1 skein", { timeout: 30_000 });
    await expect(d.page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  }
  for (const d of [a, b]) await d.context.close();
});

test("Sync now is there when all is synced, and brings the other device's change", async ({ page, context }) => {
  await prepare(context);
  const account = await signedInAccount(context);
  await openBlack(page);
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  seed(account.server, "stash", [black(4)]);
  await page.getByTestId("sync-button").click();
  await page.getByTestId("sync-now").click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("4 skeins");
});

test("what was seen on one device doesn't come again on the next: the guide, What's new (C5)", async ({ browser }) => {
  test.setTimeout(60_000);
  const server = new SyncServer();
  const shown = () => (server.items("tips").get("tips") as unknown as { shown: Record<string, number> } | undefined)?.shown ?? {};
  const a = await device(browser, server), b = await device(browser, server);
  // a new account: the guide opens
  await a.page.goto("/en/editor");
  await expect(a.page.getByTestId("guide")).toBeVisible({ timeout: 15_000 });
  await a.page.getByTestId("guide").getByRole("button", { name: "Skip" }).click();
  await expect.poll(shown, { timeout: 15_000 }).toMatchObject({ "seen-guide": expect.any(Number), "seen-version": expect.any(Number) });
  // another device, nothing stored in it: none of it comes
  await b.page.goto("/en/editor");
  await b.page.waitForFunction(() => window.__xbird?.state.ready === true);
  await b.page.waitForTimeout(6_000);
  await expect(b.page.getByTestId("guide")).toHaveCount(0);
  await expect(b.page.getByRole("dialog", { name: /What.s new/ })).toHaveCount(0);
  for (const d of [a, b]) await d.context.close();
});

// redesign D3, board S5-sync-web-parts
test("while sync works nothing is said: only the cloud, no word beside it (redesign D3)", async ({ page, context }) => {
  await prepare(context);
  await signedInAccount(context);
  await openBlack(page);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await expect(page.getByTestId("sync-word")).toHaveCount(0);
  await expect(page.getByTestId("sync-button")).toHaveAttribute("aria-label", /^Synced, \d\d:\d\d$/);
});

test("the panel: Copy the details last among a problem's buttons, Reset under this device with its why, the other devices with when and what waits (redesign D3)", async ({ page, context }) => {
  await prepare(context);
  const server = Object.assign(new SyncServer(), { devices: { phone: "Android · Chrome" }, seen: { phone: { at: Date.now() - 864e5, pending: 2 } } });
  const account = await signedInAccount(context, { server });
  await openBlack(page);
  account.answer(413, { error: "too_large" });
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("sync-word")).toContainText("1 problem");
  await page.getByTestId("sync-button").click();
  const buttons = page.getByTestId("sync-problems").getByRole("button");
  await expect(buttons).toHaveCount(3);
  await expect(buttons.last()).toHaveAccessibleName("Copy the details");
  await expect(page.getByTestId("sync-reset-hint")).toHaveText("If something here looks wrong: download everything again from your account.");
  await expect(page.getByTestId("other-devices")).toContainText("Android, Chrome");
  await expect(page.getByTestId("other-devices")).toContainText("synced yesterday, 2 waiting");
  const top = async (id: string) => (await page.getByTestId(id).boundingBox())!.y;
  expect(await top("device-section")).toBeLessThan(await top("sync-reset"));
  expect(await top("sync-reset")).toBeLessThan(await top("other-devices"));
});

test("in Ukrainian, another device's waiting changes are said as drawn: «чекають 2» (redesign D3)", async ({ page, context }) => {
  await prepare(context);
  const server = Object.assign(new SyncServer(), { devices: { phone: "Android · Chrome" }, seen: { phone: { at: Date.now() - 3 * 864e5, pending: 2 } } });
  await signedInAccount(context, { server });
  await page.goto("/uk/threads");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("other-devices")).toContainText("синхронізовано 3 дні тому, чекають 2");
});
