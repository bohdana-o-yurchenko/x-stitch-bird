// Redesign D1: the pictures of the Account page, the guards and the offline page, to lay beside the canvas's boards
// (S5-account-web, -dark, -parts). Not a test — only with REDESIGN_PICTURES=1. They go to the main folder:
//   REDESIGN_PICTURES=1 E2E_PORT=3213 pnpm exec playwright test pictures-d1 --project=desktop --workers=2
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { createPattern } from "../../src/core/pattern/createPattern";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, signedInAccount } from "./account";
import { seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/D1");
const MB = 1024 * 1024;
const WIDTHS = [1440, 1240, 920, 720];
const LOOKS = [["light", "937-light"], ["dark", "550-dark"]] as const;

/** The board's account: Оксана, who stitches and designs, 8 of 150 MB (or, dark, 1 810 of 2 048 on Pro). */
async function account(page: Page, o: { look?: string; pro?: boolean; stitch?: boolean; usage?: object } = {}) {
  const context = page.context();
  await seen(context);
  await context.addInitScript((look) => {
    localStorage.setItem("xbird.look", look);
    localStorage.setItem("xbird.mode", "stitch");
  }, o.look ?? "937-light");
  // as many designs as the account says it holds (the app counts them from the list)
  const server = new SyncServer();
  for (let i = 0; i < (o.pro ? 212 : 6); i++) server.savePattern({ ...serializePattern(createPattern(10, 10, `Дизайн ${i + 1}`)), id: `d${i + 1}`, name: `Дизайн ${i + 1}` });
  await signedInAccount(context, { server, stitch: o.stitch });
  await patternRoutes(context, server);
  await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "oksana@example.com", name: "Оксана", createdAt: "2026-03-14T12:00:00.000Z", emailVerified: true } } }));
  const usage = o.usage ?? (o.pro
    ? { patterns: 212, maxPatterns: 500, photos: 1810 * MB, maxPhotos: 2048 * MB, references: 1680 * MB, projectFiles: 130 * MB, plan: "pro" }
    : { patterns: 6, maxPatterns: 20, photos: 8 * MB, maxPhotos: 150 * MB, references: 6 * MB, projectFiles: 2 * MB, plan: "free" });
  await context.route("**/api/usage", (r) => r.fulfill({ json: usage }));
}

async function shot(page: Page, name: string, full = false) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
  await page.screenshot({ path: `${OUT}/${name}.png`, fullPage: full });
}

const size = (page: Page, width: number) => page.setViewportSize({ width, height: 1000 });

for (const [shade, look] of LOOKS)
  for (const width of WIDTHS)
    test(`the account page, ${shade} ${width}`, async ({ page }) => {
      await size(page, width);
      await account(page, { look, pro: shade === "dark" });
      await page.goto("/uk/account");
      await expect(page.getByTestId("account-space")).toBeVisible();
      await shot(page, `S5-account-web-${shade}-${width}`);
      // the page scrolls inside the window: the rest of it
      if (width < 920) {
        await page.getByTestId("account-delete").scrollIntoViewIfNeeded();
        await shot(page, `S5-account-web-end-${shade}-${width}`);
      }
    });

for (const [shade, look] of LOOKS) {
  test(`the account menu, room nearly full, ${shade}`, async ({ page }) => {
    await size(page, 1440);
    await account(page, { look, usage: { patterns: 6, maxPatterns: 20, photos: 146 * MB, maxPhotos: 150 * MB, references: 138 * MB, projectFiles: 8 * MB, plan: "free" } });
    await page.goto("/uk/account");
    await expect(page.getByTestId("more-space")).toBeVisible();
    await shot(page, `S5-account-web-parts-full-${shade}-1440`);
    await page.getByTestId("account").getByRole("button").click();
    await expect(page.getByTestId("account-usage")).toBeVisible();
    await shot(page, `S5-account-web-parts-menu-${shade}-1440`);
  });

  for (const width of [1440, 720]) {
    test(`not for you, ${shade} ${width}`, async ({ page }) => {
      await size(page, width);
      await account(page, { look, stitch: false });
      await page.goto("/uk/projects");
      await expect(page.getByTestId("not-for-you")).toBeVisible();
      await shot(page, `S5-account-web-parts-not-for-you-${shade}-${width}`);
    });

    test(`deleted, ${shade} ${width}`, async ({ page }) => {
      await size(page, width);
      await account(page, { look });
      await page.context().route("**/api/account", (r) => r.fulfill({ json: {} }));
      await page.goto("/uk/account");
      await page.getByTestId("account-delete").click();
      await page.getByTestId("account-delete-email").fill("oksana@example.com");
      await page.getByRole("dialog").getByRole("button").last().click();
      await expect(page.getByTestId("account-deleted")).toBeVisible();
      await shot(page, `S5-account-web-parts-deleted-${shade}-${width}`);
    });

    test(`the room being read, then not read, ${shade} ${width}`, async ({ page }) => {
      await size(page, width);
      await account(page, { look });
      let fail = () => {};
      const asked = new Promise<void>((r) => (fail = r));
      await page.context().route("**/api/usage", async (r) => {
        await asked;
        await r.abort();
      });
      await page.goto("/uk/account");
      await expect(page.getByTestId("account-panel")).toBeVisible();
      await page.waitForTimeout(1300);
      await shot(page, `S5-account-web-parts-waiting-${shade}-${width}`);
      fail();
      await expect(page.getByTestId("retry")).toBeVisible();
      await shot(page, `S5-account-web-parts-unread-${shade}-${width}`);
    });

    test(`sign in first, not found, unreachable, offline, ${shade} ${width}`, async ({ page, context }) => {
      await size(page, width);
      await seen(context);
      await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look);
      await context.route("**/api/**", (r) => r.fulfill({ json: [] }));
      await context.route("**/api/auth/get-session*", (r) => r.fulfill({ json: null }));
      await page.goto("/uk/account");
      await expect(page.getByTestId("sign-in-first")).toBeVisible();
      await shot(page, `S5-account-web-parts-sign-in-first-${shade}-${width}`);
      await page.goto("/uk/nothing-here");
      await expect(page.getByTestId("not-found")).toBeVisible();
      await shot(page, `S5-account-web-parts-not-found-${shade}-${width}`);
      await expect.poll(() => page.evaluate(async () => (await navigator.serviceWorker.getRegistration("/"))?.active?.state ?? null), { timeout: 30_000 }).toBe("activated");
      await page.reload();
      await context.setOffline(true);
      await page.goto("/uk/patterns").catch(() => {});
      await expect(page.getByTestId("offline-page")).toBeVisible();
      await shot(page, `S5-account-web-parts-offline-${shade}-${width}`);
      await context.setOffline(false);
    });

    test(`unreachable, ${shade} ${width}`, async ({ page }) => {
      await size(page, width);
      await account(page, { look });
      await page.context().route("**/api/account/access", () => new Promise<void>(() => {}));
      await page.goto("/uk/projects");
      await expect(page.getByTestId("account-unreachable")).toBeVisible({ timeout: 15_000 });
      await shot(page, `S5-account-web-parts-unreachable-${shade}-${width}`);
    });
  }
}
