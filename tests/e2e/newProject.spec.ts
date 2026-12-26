import { expect, test, type Page } from "@playwright/test";
import { signedInAccount } from "./account";
import { listRows } from "./helpers";
import { account, stored, lastMonth, pick } from "./byHand";

// New project: typed by hand (SPEC §15.71, §15.91), with its colours.

async function newByHand(page: Page, name: string, maker: string) {
  await page.getByTestId("project-add").click();
  await page.getByTestId("new-without-pattern").click();
  await page.getByTestId("new-project-name").fill(name);
  await page.getByTestId("new-project-maker").fill(maker);
  await page.getByTestId("new-project-maker").press("Tab");
}
const create = async (page: Page) => {
  await page.getByRole("dialog").getByRole("button", { name: "Create", exact: true }).click();
  await expect(page.getByTestId("new-project-about")).toHaveCount(0);
};

test("adding a colour to a project by hand: brands on the left, a search, one button", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.getByTestId("project-add").click();
  await page.getByTestId("new-without-pattern").click();
  await page.getByTestId("new-source-floss-stash").click();
  await page.getByTestId("add-floss").click();
  const brands = page.getByTestId("sub-brands");
  await brands.getByRole("button", { name: /^Anchor\b/ }).click();
  await expect(listRows(page).first()).toHaveAttribute("data-colour", /^anchor:/);
  await brands.getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("sub-search").fill("666");
  await page.getByTestId("sub-all").locator('[data-colour="dmc:666"]').click();
  await page.getByRole("button", { name: "Add DMC 666" }).click();
  await expect(page.getByTestId("manual-floss")).toContainText("666");
});

test("a project by hand: in the list and in the account, with its maker; finished before, with both dates", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/projects");
  await newByHand(page, "Autumn sampler", "VDV");
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ name: "Autumn sampler", maker: "VDV", status: "wish" }]);
  await page.goto("/en/projects");
  await expect(page.getByText("Autumn sampler").first()).toBeVisible();

  const from = lastMonth(10), to = lastMonth(20);
  await newByHand(page, "Old robin", "Dimensions");
  await page.getByTestId("new-status").click();
  await page.getByTestId("new-done").click();
  await pick(page, "new-started", from.day);
  await pick(page, "new-finished", to.day);
  await create(page);
  await expect.poll(() => stored(server, "project").find((p) => p.name === "Old robin")).toMatchObject({
    maker: "Dimensions", status: "done", started: from.at, finished: to.at,
    events: [{ day: from.day, status: "active" }, { day: to.day, status: "done" }],
  });
  await page.goto("/en/projects");
  // finished ones are folded
  await page.getByTestId("group-done").getByRole("button").first().click();
  await expect(page.getByTestId("group-done").getByText("Old robin").first()).toBeVisible();
});
