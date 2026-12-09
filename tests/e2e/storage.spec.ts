// B68 R2 and §20: browser storage under the app's name now; keys from before (`stitchwork.*`) moved on load, before
// anything reads one; every key the app keeps is in the registry (I13).
import { expect, test } from "@playwright/test";

const SESSION = { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } };

test("keys saved under the old name are moved on load: the theme and mode from the first paint, own stitches kept (R2)", async ({ page }) => {
  await page.addInitScript(() => {
    if (sessionStorage.getItem("seeded")) return;
    sessionStorage.setItem("seeded", "1");
    localStorage.clear();
    localStorage.setItem("stitchwork.theme", "dark");
    localStorage.setItem("stitchwork.mode", "stitch");
    localStorage.setItem("stitchwork.mySpecials", JSON.stringify([{ id: "own:a", name: "Old one", w: 1, h: 1, lines: [{ x1: 0, y1: 0, x2: 1, y2: 1 }] }]));
    // what the page looked like when its HTML was first parsed: before any script of the app's bundle ran
    document.addEventListener("readystatechange", () => {
      if (document.readyState === "interactive") (window as unknown as { firstLook: object }).firstLook = { theme: document.documentElement.dataset.theme, mode: document.documentElement.dataset.mode };
    }, { once: true });
  });
  await page.goto("/en/stitches");
  expect(await page.evaluate(() => (window as unknown as { firstLook: object }).firstLook)).toEqual({ theme: "dark", mode: "stitch" });
  await expect(page.getByText("Old one").first()).toBeVisible();
  const keys = await page.evaluate(() => Object.keys(localStorage));
  expect(keys.filter((k) => k.startsWith("stitchwork."))).toEqual([]);
  expect(keys).toEqual(expect.arrayContaining(["xbird.theme", "xbird.mode"]));
  // the person's data is read into the local database once (B68 step B), its key gone
  expect(keys).not.toContain("xbird.mySpecials");
});

test("every key in localStorage is registered, and they're small (I13 — only the patterns' bookkeeping still legacy, until step D)", async ({ page, context }) => {
  await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: SESSION }));
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: true, roles: { design: "use", stitch: "use" } } }));
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 0, maxPatterns: 500, photos: 0, maxPhotos: 2147483648, plan: "pro" } }));
  await context.route("**/api/sync/pull*", (r) => r.fulfill({ json: { records: [], patterns: [], next: 0, more: false } }));
  for (const path of ["/en/editor", "/en/patterns", "/en/threads", "/en/beads", "/en/fabrics", "/en/stitches", "/en/projects", "/en/shopping", "/en/check"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  const kept = await page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map((k) => [k, localStorage.getItem(k)!.length])));
  const { keyClass } = await import("../../src/core/storageKey");
  const unknown = Object.keys(kept).filter((k) => !k.startsWith("xbird.") || keyClass(k.slice("xbird.".length)) === null);
  expect(unknown).toEqual([]);
  const bytes = Object.entries(kept).filter(([k]) => k !== "xbird.current").reduce((n, [k, v]) => n + k.length + v, 0);
  expect(bytes).toBeLessThan(32 * 1024);
});
