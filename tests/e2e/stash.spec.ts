// B68 step 0c: a stash change that the account doesn't take is sent again, whole — never quietly dropped.
import { expect, test, type BrowserContext } from "@playwright/test";

/** Signed in with stitching, an empty stash; PUT / PATCH of stash entries recorded (the first `failFirst` PUTs fail). */
async function signedIn(context: BrowserContext, failFirst = 0) {
  const puts: unknown[] = [], patches: unknown[] = [];
  let failures = 0;
  await context.addInitScript(() => localStorage.setItem("stitchwork.mode", "stitch"));
  await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: true, roles: { design: "use", stitch: "use" } } }));
  await context.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 0, maxPatterns: 500, photos: 0, maxPhotos: 2147483648, plan: "pro" } }));
  await context.route("**/api/items/stash**", (r) => {
    const m = r.request().method();
    if (m === "PUT") {
      if (failures++ < failFirst) return r.fulfill({ status: 500, json: { error: "down" } });
      puts.push(r.request().postDataJSON());
      return r.fulfill({ json: { ok: true } });
    }
    if (m === "PATCH") {
      patches.push(r.request().postDataJSON());
      return r.fulfill({ json: { ok: true } });
    }
    return r.fulfill({ json: [] });
  });
  return { puts, patches };
}

async function openBlack(page: import("@playwright/test").Page) {
  await page.goto("/en/threads");
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await expect(page.getByTestId("stash-section")).toBeVisible();
}

test("a stash save the server refuses is sent again until it's taken (0c)", async ({ page, context }) => {
  const { puts } = await signedIn(context, 2);
  await openBlack(page);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  await expect(page.getByTestId("stash-section").getByTestId("stash-amount")).toContainText("1");
  // 500, 500, then 200 — after the 1 s and 2 s waits
  await expect.poll(() => puts.length, { timeout: 15_000 }).toBe(1);
  expect(puts[0]).toMatchObject({ id: "stash:dmc:310", ref: "dmc:310", skeins: 1 });
});

test("closing the page right after a change still sends it (0c, keepalive)", async ({ page, context }) => {
  const { puts, patches } = await signedIn(context);
  await openBlack(page);
  await page.getByTestId("stash-section").getByTestId("add-skein").click();
  // the page is being closed within the 0.4 s before the save (Playwright can't route a request sent while a page
  // unloads, so the event is fired here; the browser's own pagehide runs the same handler)
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide")));
  await expect.poll(() => patches.length, { timeout: 5_000 }).toBe(1);
  expect(patches[0]).toMatchObject({ put: [{ id: "stash:dmc:310", skeins: 1 }], remove: [] });
});
