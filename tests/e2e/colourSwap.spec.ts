import { expect, test, type Page, type BrowserContext } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { signedInAccount, seed } from "./account";
import { listRows } from "./helpers";

// Replacing a colour in a project (docs/refactor-plan.md, task 4.1).

/** Signed in, one project typed by hand that needs DMC 310, and Anchor 403 in the stash. */
async function project(context: BrowserContext) {
  const server = new SyncServer();
  const black = { ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 12 };
  seed(server, "project", [{ id: "project:pick0001", name: "Bird", status: "planned", fabric: { from: "kit" }, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: 1, needs: { threads: [black], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } }]);
  seed(server, "stash", [{ id: "stash:anchor:403", what: "thread", ref: "anchor:403", skeins: 0, metres: 4 }]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  return server;
}
const subs = (server: SyncServer) => (server.items("project").get("project:pick0001") as { subs?: object } | undefined)?.subs ?? null;
const replace = async (page: Page) => {
  await page.goto("/en/projects/pick0001");
  await page.getByTestId("project-floss").locator("li[data-row]").getByTestId("from").click();
  await page.getByRole("menuitem", { name: "Replace with another colour…" }).click();
  await expect(page.getByTestId("sub-replaced")).toBeVisible();
};

test("replacing a colour: the closest four, a brand's colours only, only my stash's", async ({ page, context }) => {
  await project(context);
  await replace(page);
  await expect(page.getByTestId("sub-pick")).toHaveCount(4);
  await page.getByTestId("sub-brand").selectOption("Anchor");
  await expect(listRows(page).first()).toHaveAttribute("data-colour", /^anchor:/);
  await expect(page.getByTestId("sub-all").locator('[data-colour^="dmc:"]')).toHaveCount(0);
  await page.getByTestId("sub-in-stash").check();
  await expect(listRows(page)).toHaveCount(1);
  await expect(listRows(page)).toHaveAttribute("data-colour", "anchor:403");
  await page.getByTestId("sub-brand").selectOption("");
  await page.getByTestId("sub-in-stash").uncheck();
  await page.getByTestId("sub-search").fill("310");
  // the colour being replaced is not offered
  await expect(page.getByTestId("sub-all").locator('[data-colour="dmc:310"]')).toHaveCount(0);
});

test("replacing a colour: a double click on a closest one, or on a row, replaces at once", async ({ page, context }) => {
  const server = await project(context);
  await replace(page);
  await page.getByTestId("sub-pick").first().dblclick();
  await expect(page.getByTestId("sub-replaced")).toHaveCount(0);
  await expect.poll(() => subs(server)).toEqual({ "dmc:310": "anchor:403" });
  await page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect.poll(() => subs(server)).toBeNull();
  await replace(page);
  await page.getByTestId("sub-search").fill("666");
  await page.getByTestId("sub-all").locator('[data-colour="dmc:666"]').dblclick();
  await expect.poll(() => subs(server)).toEqual({ "dmc:310": "dmc:666" });
});
