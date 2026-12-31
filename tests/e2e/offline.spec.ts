// B68 step C (§14; ported from archive/offline-app): opening without the internet. Never installed: one page saying
// to install the app. Installed here: the whole app saved, opening offline. A tab: the editor stays editable.
import { expect, test, type Page } from "@playwright/test";
import { countToasts, openEditor, toastsSaid } from "./helpers";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { createPattern } from "../../src/core/pattern/createPattern";
import { serializePattern } from "../../src/core/formats/json/serialize";

/** The tiny service worker, once it serves this page (any visit registers it). */
async function tinyReady(page: Page) {
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? null), { timeout: 30_000 }).toMatch(/\/sw\.js$/);
}

test("never installed: offline, a page says to install the app — not the browser's error", async ({ page, context }) => {
  await page.goto("/en/help");
  await tinyReady(page);
  await page.reload();
  await context.setOffline(true);
  await page.goto("/en/patterns").catch(() => {});
  await expect(page.getByTestId("offline-page")).toContainText("Install the app to use it without the internet");
  await context.setOffline(false);
});

test("never installed: the offline page has the stork by its candle, on the chosen theme's ground (redesign D1)", async ({ page, context }) => {
  await page.goto("/en/help");
  await tinyReady(page);
  await page.evaluate(() => localStorage.setItem("xbird.look", "550-dark"));
  await page.reload();
  await context.setOffline(true);
  await page.goto("/en/patterns").catch(() => {});
  await expect(page.getByTestId("offline-page").locator("svg[data-bird=offline]")).toBeVisible();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(23, 20, 37)");
  await context.setOffline(false);
});

test("never installed: the help is saved and reads offline — its pictures too", async ({ page, context }) => {
  await page.goto("/en/patterns");
  await tinyReady(page);
  await context.setOffline(true);
  await page.goto("/en/help/draw");
  await expect(page.getByRole("heading", { level: 1, name: "Draw" })).toBeVisible();
  const shot = page.locator("figure img").first();
  await shot.scrollIntoViewIfNeeded();
  await expect.poll(() => shot.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.goto("/en/help");
  await expect(page.getByRole("heading", { level: 1, name: "Help" })).toBeVisible();
  await context.setOffline(false);
});

test("installed: the whole app is saved and opens offline — the editor, the pages, the other language", async ({ page, context }) => {
  test.setTimeout(120_000);
  await openEditor(page);
  // as the browser tells the page once the app is installed
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration("/");
    return r?.active?.scriptURL.endsWith("/sw-app.js") && r.active.state === "activated";
  }), { timeout: 90_000 }).toBe(true);
  await context.setOffline(true);
  const broken: string[] = [];
  page.on("console", (m) => m.text().includes("worker bootstrap") && broken.push(m.text()));
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await page.goto("/uk/support");
  await expect(page.getByTestId("support")).toBeVisible();
  await page.goto("/en/stitches");
  await expect(page.getByTestId("stitch-list")).toBeVisible();
  expect(broken).toEqual([]);
  await context.setOffline(false);
});

test("installed from the landing page: the app is saved all the same", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/en");
  await tinyReady(page);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? null), { timeout: 90_000 }).toMatch(/\/sw-app\.js$/);
});

test("a browser tab offline: the editor stays editable (§14)", async ({ page, context }) => {
  await openEditor(page);
  await context.setOffline(true);
  await page.keyboard.press("e");
  const before = await page.evaluate(() => window.__xbird!.doc.layers.stitches.filter(Boolean).length);
  const box = (await page.locator("canvas").first().boundingBox())!;
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  expect(await page.evaluate(() => window.__xbird!.doc.layers.stitches.filter(Boolean).length)).not.toBe(before);
  await context.setOffline(false);
});

test("installed, signed in, offline: one document for the whole app — a project, back, another tab: no page loads, nothing asked again", async ({ page, context }) => {
  test.setTimeout(120_000);
  const account = await signedInAccount(context);
  seed(account.server, "project", [{ id: "project:k7m2x9qa", name: "Storks", status: "planned", fabric: { from: "stash" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1 }]);
  await asInstalled(context);
  await page.goto("/en/projects");
  await expect(page.getByText("Storks").first()).toBeVisible();
  await expect.poll(() => page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration("/");
    return r?.active?.scriptURL.endsWith("/sw-app.js") && r.active.state === "activated";
  }), { timeout: 90_000 }).toBe(true);
  // offline for real: the account doesn't answer either
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByText("Storks").first()).toBeVisible();
  // from here on, going from page to page: the same document (the mark stays), no page or its data asked of the server
  await page.evaluate(() => ((window as Window & { stillHere?: boolean }).stillHere = true));
  const asked: string[] = [];
  page.on("request", (r) => {
    if (r.isNavigationRequest() || r.url().includes("_rsc=") || r.url().includes("/api/auth/get-session")) asked.push(r.url());
  });
  await page.getByText("Storks").first().click();
  await expect(page).toHaveURL(/\/en\/projects\/k7m2x9qa$/);
  await expect(page.getByTestId("project-name")).toContainText("Storks");
  await expect(page.getByTestId("offline-page")).toHaveCount(0);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
  await expect(page.getByText("Storks").first()).toBeVisible();
  await page.getByTestId("tab-threads").click();
  await expect(page).toHaveURL(/\/en\/threads$/);
  await page.goForward().catch(() => {});
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
  expect(await page.evaluate(() => (window as Window & { stillHere?: boolean }).stillHere)).toBe(true);
  expect(asked).toEqual([]);
  // opened from its address (a whole-page load): the app's one saved document draws it
  await page.getByText("Storks").first().click();
  await expect(page).toHaveURL(/\/en\/projects\/k7m2x9qa$/);
  await page.reload();
  await expect(page.getByTestId("project-name")).toContainText("Storks");
  await context.setOffline(false);
});

test("installed, signed in: every pattern is downloaded on the first open, with its progress — then each opens offline", async ({ page, context }) => {
  test.setTimeout(150_000);
  await signedInAccount(context);
  // the account's patterns: twelve (more than a tab keeps), none ever opened here
  const docs = Array.from({ length: 12 }, (_, i) => ({ ...serializePattern(createPattern(10, 10, `Bird ${i + 1}`)), id: `pat${String(i + 1).padStart(2, "0")}` }));
  const list = docs.map((d, i) => ({ id: d.id, name: d.name, w: d.w, h: d.h, updatedAt: 1_700_000_000_000 + i }));
  await context.route("**/api/sync/manifest", (r) => r.fulfill({ json: { seq: 0, records: { n: 0, bytes: 0 }, patterns: { n: docs.length, bytes: 0 }, pictures: { n: 0, bytes: 0 }, inProgress: [], recent: [] } }));
  await context.route("**/api/patterns", (r) => r.fulfill({ json: list }));
  // slowed down, so the progress shows
  await context.route("**/api/patterns/batch", async (r) => {
    await new Promise((d) => setTimeout(d, 1500));
    const ids = (r.request().postDataJSON() as { ids: string[] }).ids;
    return r.fulfill({ json: { docs: docs.filter((d) => ids.includes(d.id)).map((doc) => ({ id: doc.id, rev: 1, doc })), later: [], single: [], missing: [] } });
  });
  await context.route(/\/api\/patterns\/[^/]+\/pictures$/, (r) => r.fulfill({ json: { refs: [], underlay: null, rev: 0 } }));
  await asInstalled(context);
  await countToasts(context, "works offline");
  await page.goto("/en/patterns");
  await expect(page.getByTestId("backfill-bar")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("backfill-bar")).toBeHidden({ timeout: 60_000 });
  await expect(page.getByText("The app is saved — it works offline now")).toBeVisible({ timeout: 90_000 });
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL.endsWith("/sw-app.js")), { timeout: 90_000 }).toBe(true);
  // the app and the designs, both here: said once (C6)
  await page.waitForTimeout(1000);
  expect(await toastsSaid(page)).toBe(1);
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.setOffline(true);
  for (const id of ["pat01", "pat12"]) {
    await page.goto(`/en/editor?open=${id}`);
    await expect.poll(() => page.evaluate(() => window.__xbird?.doc.id ?? null), { timeout: 20_000 }).toBe(id);
  }
  await context.setOffline(false);
});

// B69 H4: the editor's own threads come from this device and are kept there
test("installed, offline: the editor's key offers one's own floss; one added there is in the account once back", async ({ page, context }) => {
  test.setTimeout(120_000);
  const account = await signedInAccount(context);
  seed(account.server, "floss", [{ id: "custom:mine", kind: "thread", brand: "DMC", code: "310-old", name: "Old black", hex: "#111111" }]);
  await asInstalled(context);
  await openEditor(page);
  await expect.poll(() => page.evaluate(async () => {
    const r = await navigator.serviceWorker.getRegistration("/");
    return r?.active?.scriptURL.endsWith("/sw-app.js") && r.active.state === "activated";
  }), { timeout: 90_000 }).toBe(true);
  await expect.poll(() => page.evaluate(() => ((window.__xbird!.state as unknown as { inventory: unknown[] | null }).inventory ?? []).length)).toBe(1);
  await context.unrouteAll({ behavior: "ignoreErrors" });
  await context.setOffline(true);
  await page.reload();
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  const form = page.getByTestId("key-form");
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill("310-old");
  await expect(form.locator("[data-id='custom:mine']")).toBeVisible();
  await page.getByRole("searchbox", { name: "Search DMC colours" }).fill("");
  await form.getByRole("button", { name: "+ Custom thread" }).click();
  await form.getByLabel("Code").fill("OFF-1");
  await form.getByRole("button", { name: "Add", exact: true }).click();
  // back: the account's routes answer again
  const back = await signedInAccount(context, { server: account.server });
  await context.setOffline(false);
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
  await expect.poll(() => [...back.server.items("floss").values()].map((c) => (c as { code?: string }).code).sort(), { timeout: 20_000 }).toEqual(["310-old", "OFF-1"]);
  await page.goto("/en/threads");
  await page.getByTestId("only-mine").click();
  await expect(page.getByTestId("thread-list").locator("[data-colour]")).toHaveCount(2);
});

test("going offline is said once — not again on every page after it (quick wins QW1)", async ({ page, context }) => {
  await signedInAccount(context);
  // every "Offline" toast that appears, counted as it's added (a toast leaves after a while)
  await context.addInitScript(() => {
    const w = window as Window & { offlineSaid?: number };
    w.offlineSaid = 0;
    new MutationObserver((list) => {
      for (const m of list)
        for (const n of m.addedNodes)
          if (n instanceof HTMLElement) {
            const t = n.matches("[data-testid=page-toast]") ? n : n.querySelector("[data-testid=page-toast]");
            if (t?.textContent?.includes("Offline")) w.offlineSaid!++;
          }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto("/en/projects");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await context.setOffline(true);
  await page.evaluate(() => window.dispatchEvent(new Event("offline")));
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "offline", { timeout: 15_000 });
  await expect.poll(() => page.evaluate(() => (window as Window & { offlineSaid?: number }).offlineSaid)).toBe(1);
  // from page to page in the same document: the bar is drawn again on each, the toast isn't
  for (const tab of ["tab-threads", "tab-projects", "tab-threads"]) {
    await page.getByTestId(tab).click();
    await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "offline");
  }
  await page.waitForTimeout(1000);
  expect(await page.evaluate(() => (window as Window & { offlineSaid?: number }).offlineSaid)).toBe(1);
  // a page never opened here says so under the bar, and the ones that were still open
  await expect(page.getByTestId("crash")).toContainText("This page can’t be reached");
  if (process.env.EMPTY_PICTURES) await page.screenshot({ path: `${process.env.EMPTY_PICTURES}/offline-page.png` });
  await page.getByTestId("tab-projects").click();
  await expect(page.getByTestId("crash")).toHaveCount(0);
  await context.setOffline(false);
});

test("installing: saving the app for offline is shown, its end said; the sync panel's This device says saved (quick wins QW6, QW7)", async ({ page, context }) => {
  test.setTimeout(120_000);
  // (the end is said once the account's download is done too)
  const account = await signedInAccount(context);
  await patternRoutes(context, account.server);
  await asInstalled(context);
  // every count the worker tells, as the page hears it
  await context.addInitScript(() => {
    const w = window as Window & { saving?: number[] };
    w.saving = [];
    navigator.serviceWorker?.addEventListener("message", (e) => {
      const m = e.data as { type?: string; done?: number };
      if (m?.type === "sw-progress") w.saving!.push(m.done ?? 0);
    });
  });
  await page.goto("/en/projects");
  await expect(page.getByTestId("page-toast")).toContainText("The app is saved — it works offline now", { timeout: 90_000 });
  expect((await page.evaluate(() => (window as Window & { saving?: number[] }).saving!)).length).toBeGreaterThan(0);
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("device-section")).toContainText("Saved here — it opens without the internet.");
});

test("installing from a tab, signed out: \"works offline\" is said once (C6)", async ({ page, context }) => {
  test.setTimeout(120_000);
  await countToasts(context, "works offline");
  await page.goto("/en/patterns");
  await tinyReady(page);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => toastsSaid(page), { timeout: 90_000 }).toBe(1);
  await page.waitForTimeout(2000);
  expect(await toastsSaid(page)).toBe(1);
});

test("a browser tab: the sync panel's This device says how to install the app (quick wins QW6)", async ({ page, context }) => {
  await signedInAccount(context);
  await page.goto("/en/projects");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced", { timeout: 15_000 });
  await page.getByTestId("sync-button").click();
  await expect(page.getByTestId("device-section")).toContainText("Installed, the app opens without the internet.");
  // Chrome without its prompt yet: the button is there, waiting for it
  await expect(page.getByTestId("device-install")).toBeVisible();
});

test("the app uninstalled: the browser offers to install it again — the tab goes back to the tiny worker, the saved copy goes", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/en/help");
  await tinyReady(page);
  // installed from this tab before: the full worker, its copy saved
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 90_000 }).toMatch(/\/sw-app\.js$/);
  await page.reload();
  expect((await page.evaluate(() => caches.keys())).some((k) => k.startsWith("xbird-"))).toBe(true);
  // Chrome offers its prompt only while the app isn't installed
  await page.evaluate(() => {
    const e = Object.assign(new Event("beforeinstallprompt", { cancelable: true }), { prompt: async () => {}, userChoice: Promise.resolve({ outcome: "dismissed" }) });
    window.dispatchEvent(e);
  });
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 30_000 }).toMatch(/\/sw\.js$/);
  await expect.poll(() => page.evaluate(async () => (await caches.keys()).filter((k) => k.startsWith("xbird-")))).toEqual([]);
});

test("a page with the app saved here hydrates without a mismatch (the sync button's words)", async ({ page, context }) => {
  await signedInAccount(context);
  await asInstalled(context);
  await page.goto("/en/projects");
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL ?? ""), { timeout: 90_000 }).toMatch(/\/sw-app\.js$/);
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  await page.reload();
  await expect(page.getByTestId("sync-status")).toBeVisible();
  await page.waitForTimeout(1000);
  expect(errors.filter((e) => /hydrat|didn't match/i.test(e))).toEqual([]);
});
