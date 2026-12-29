// B56: a project's prices — set in the project (its currency, what it uses), the totals on its page.
import { expect, test, type Page } from "@playwright/test";
import { seed, signedInAccount } from "./account";
import { choose } from "./helpers";

const project = {
  id: "project:abcd1234", name: "Storks", status: "planned", fabric: { from: "stash" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1, stitches: 24000,
  checklist: [{ id: "chk:frame001", text: "Frame 30 × 40" }],
  needs: {
    threads: [
      { ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 20 },
      { ref: "dmc:321", brand: "DMC", code: "321", name: "Red", hex: "#C72B3B", metres: 6 },
      { ref: "custom:mine1", brand: "Мої нитки", code: "7", name: "Gold", hex: "#D4AF37", metres: 6 },
    ],
    beads: [{ ref: "bead:00020", brand: "Mill Hill", code: "00020", name: "Royal Blue", hex: "#2A3B8F", beads: 600, pack: 500 }],
    fabric: { base: "fabric", count: 14, w: 40, h: 30 },
  },
};

/** Signed in with one project, nothing in the stash. */
async function signedIn(page: Page) {
  const account = await signedInAccount(page.context());
  seed(account.server, "project", [project]);
  await page.route("**/api/usage", (r) => r.fulfill({ json: { patterns: 3, maxPatterns: 500, photos: 1, maxPhotos: 2147483648, plan: "pro" } }));
  return account;
}

test("a project's prices: only what it uses, own colours and checklist things each, one for the fabric (B56)", async ({ page }) => {
  const account = await signedIn(page);
  await page.goto("/en/projects/abcd1234");
  await expect(page.getByTestId("project-prices")).toContainText("Set prices");
  await page.getByTestId("project-prices").click();
  const dialog = page.getByTestId("prices-dialog");
  // only what this project uses: one DMC row, its own colour, its bead series, the fabric, the frame
  await expect(dialog.getByRole("spinbutton")).toHaveCount(5);
  await choose(page.getByTestId("prices-currency"), "EUR");
  await page.getByTestId("price-floss-DMC").fill("2");
  await page.getByTestId("price-own-custom:mine1").fill("3");
  await page.getByTestId("price-beads-Mill Hill/Glass Seed").fill("4");
  await page.getByTestId("price-fabric-piece").fill("15");
  await page.getByTestId("prices-save").click();
  await expect(page.getByText("Prices saved")).toBeVisible();
  // 3 + 1 DMC skeins, 1 own, 2 packs, the fabric; the frame has no price
  const total = 4 * 2 + 3 + 2 * 4 + 15;
  await expect(page.getByTestId("cost-toBuy")).toContainText(`€${total}`);
  await expect(page.getByTestId("cost-toBuy")).toContainText("1 without a price");
  await expect(page.getByTestId("cost-all")).toContainText(`€${total}`);
  // kept in the project, synced with it
  await expect.poll(() => (account.server.items("project").get(project.id) as { prices?: unknown } | undefined)?.prices)
    .toEqual({ currency: "EUR", floss: { DMC: 2 }, beads: { "Mill Hill/Glass Seed": 4 }, own: { "custom:mine1": 3 }, fabric: 15 });
  await expect(page.getByTestId("stitches-plan")).toContainText(`${24000 / 400} days`);
});
