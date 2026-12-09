// B68 step C (§14; ported from archive/offline-app): opening without the internet. Never installed: one page saying
// to install the app. Installed here: the whole app saved, opening offline. A tab: the editor stays editable.
import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./helpers";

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
  await page.reload();
  await expect(page.locator("[data-entry]").first()).toBeVisible();
  await page.goto("/uk/support");
  await expect(page.getByTestId("support")).toBeVisible();
  await page.goto("/en/stitches");
  await expect(page.getByTestId("stitch-list")).toBeVisible();
  await context.setOffline(false);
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
