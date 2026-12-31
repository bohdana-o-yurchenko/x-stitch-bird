// Redesign I2: the admin's two pages, to lay beside the canvas's boards S7-usage-web and S7-access-web. Not a test — only with
// REDESIGN_PICTURES=1. They go to the main folder:
// REDESIGN_PICTURES=1 E2E_PORT=3216 pnpm exec playwright test tests/e2e/pictures-i2.spec.ts --project=desktop
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { NOW, sample, seen } from "./sample";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/I2");

async function shot(page: Page, path: string, testId: string, name: string, answer: () => Promise<unknown>) {
  const context = page.context();
  await seen(context);
  const admin = { id: "u", email: "e2e@example.com", role: "admin" };
  await signedInAccount(context, { server: sample(), user: admin });
  await answer();
  await page.setViewportSize({ width: 1440, height: 937 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.goto(`/uk${path}`);
  await expect(page.getByTestId(testId).first()).toBeVisible();
  await page.waitForLoadState("networkidle");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: `${OUT}/${name}.png` });
}

test("usage", async ({ page }) => {
  const rows = [["undo", 5120, 4310], ["draw:full", 8420, 310], ["erase", 2210, 1840], ["setView:both", 1904, 220], ["fill:area", 1480, 96], ["zoom:in", 640, 870], ["autofill:accept", 1210, 0], ["addKey:thread", 980, 0], ["exportPdf:chart", 312, 0], ["exportOxs", 288, 0], ["playSpecial", 64, 0], ["mirrorFromCentre", 21, 0]] as const;
  await shot(page, "/stats", "stats-table", "usage", () => page.context().route(/\/api\/stats/, (r) => r.fulfill({ json: rows.map(([feature, clicksIn, keysIn]) => ({ feature, clicksIn, keysIn, clicksOut: 0, keysOut: 0 })) })));
});

test("access", async ({ page }) => {
  const both = [{ role: "design" }, { role: "stitch" }];
  const who = (id: string, email: string, extra = {}) => ({ id, email, admin: false, created: NOW, plan: "free", grants: both, ...extra });
  await shot(page, "/access", "access-row", "access", () => page.context().route("**/api/admin/access?*", (r) => r.fulfill({ json: [
    who("u1", "admin@example.com", { admin: true }),
    who("u2", "oksana@example.com", { plan: "pro", planUntil: "2027-12-31T21:59:59Z", note: "тестує вишивку" }),
    who("u3", "olena@example.com", { grants: [{ role: "design" }] }),
    who("u4", "oleksandra.kovalchuk-vyshyvalnytsia@example.com", { grants: [{ role: "stitch" }] }),
  ] })));
});
