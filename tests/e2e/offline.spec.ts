// B68 step C (§14; ported from archive/offline-app): opening without the internet. Never installed: one page saying
// to install the app. Installed here: the whole app saved, opening offline. A tab: the editor stays editable.
import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./helpers";
import { asInstalled, seed, signedInAccount } from "./account";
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
  seed(account.server, "project", [{ id: "project:k7m2x9qa", name: "Storks", status: "planned", sources: { fabric: "stash", floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1 }]);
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
  await page.goto("/en/patterns");
  await expect(page.getByTestId("backfill-bar")).toBeVisible({ timeout: 60_000 });
  await expect(page.getByTestId("backfill-bar")).toBeHidden({ timeout: 60_000 });
  await expect(page.getByText("Everything is on this device")).toBeVisible();
  await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.scriptURL.endsWith("/sw-app.js")), { timeout: 90_000 }).toBe(true);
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
  await page.getByRole("button", { name: "+ Add to key" }).first().click();
  const form = page.getByTestId("key-form");
  await page.getByPlaceholder("Search DMC colours").fill("310-old");
  await expect(form.locator("[data-id='custom:mine']")).toBeVisible();
  await page.getByPlaceholder("Search DMC colours").fill("");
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
