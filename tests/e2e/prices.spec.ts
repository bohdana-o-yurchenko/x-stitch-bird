// B56: prices — set once (by brand, bead series, cut of fabric), the total on the shopping list and on a project.
import { expect, test, type Page } from "@playwright/test";
import { pullPage } from "./account";

const project = {
  id: "project:abcd1234", name: "Storks", status: "planned", sources: { fabric: "stash", floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1, stitches: 24000,
  needs: {
    threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 20 }, { ref: "dmc:321", brand: "DMC", code: "321", name: "Red", hex: "#C72B3B", metres: 6 }],
    beads: [{ ref: "bead:00020", brand: "Mill Hill", code: "00020", name: "Royal Blue", hex: "#2A3B8F", beads: 600, pack: 500 }],
    fabric: { base: "fabric", count: 14, w: 40, h: 30 },
  },
};

/** Signed in with one project, nothing in the stash; prices kept as the server would. */
async function signedIn(page: Page) {
  let prices: unknown[] = [];
  await page.route("**/api/**", (r) => r.fulfill({ json: [] }));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  await page.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "pro", admin: true, roles: { design: "use", stitch: "use" } } }));
  await page.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 3, maxPatterns: 500, photos: 1, maxPhotos: 2147483648, plan: "pro" } }));
  // the account's records come by the records engine's pull (B68): the project
  const pull = pullPage({ project: [project] });
  await page.route("**/api/sync/pull*", (r) => r.fulfill({ json: pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)) }));
  await page.route("**/api/items/price**", (r) => {
    if (r.request().method() !== "PUT") return r.fulfill({ json: prices });
    prices = [r.request().postDataJSON()];
    return r.fulfill({ json: { ok: true } });
  });
}

test("prices are set once and summed: the shopping list, a project's to buy and all its materials (B56)", async ({ page }) => {
  await signedIn(page);
  await page.goto("/en/shopping");
  await expect(page.getByTestId("buy-cost")).toContainText("Set your prices");
  await page.getByTestId("prices-open").click();
  await page.getByTestId("prices-currency").selectOption("UAH");
  await page.getByTestId("price-floss-DMC").fill("45");
  await page.getByTestId("price-beads-Mill Hill/Glass Seed").fill("60");
  await page.getByTestId("prices-save").click();
  await expect(page.getByText("Prices saved.")).toBeVisible();
  // 3 + 1 skeins, 2 packs; the fabric (40 × 30 → a 35 × 50 piece) has no price yet
  await expect(page.getByTestId("cost-toBuy")).toContainText(`${4 * 45 + 2 * 60}`);
  await expect(page.getByTestId("cost-toBuy")).toContainText("1 without a price");
  await page.goto("/en/projects/abcd1234");
  await expect(page.getByTestId("cost-all")).toContainText(`${4 * 45 + 2 * 60}`);
  await expect(page.getByTestId("stitches-plan")).toContainText(`${24000 / 400} days`);
});
