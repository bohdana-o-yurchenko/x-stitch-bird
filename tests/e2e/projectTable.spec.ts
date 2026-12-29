import { expect, test } from "@playwright/test";
import { account, AIDA, floss } from "./demoAccount";

// A project's materials table: what's bought and ordered from it.

test("a project's table: Bought puts the colour in the stash, Ordered puts it on its way", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  await page.getByTestId("tab-materials").click();
  const row = (code: string) => page.getByTestId("row-floss").filter({ hasText: `DMC ${code}` });
  await page.getByTestId("filter-buy").click();
  await row("310").getByTestId("bought").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await row("321").getByTestId("order").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ ordered: { skeins: 2 } });
  await row("321").getByTestId("received").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 2 });
});

test("a project's All and To buy: a code pressed is copied; any fabric has none to copy (redesign L19)", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText());
  await account(context, { projects: [floss(), floss({ id: "project:floss002", fabric: { from: "stash", ref: AIDA, name: "DMC Aida 14 ct · White" }, needs: { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30, ref: AIDA }, manual: true } })] });
  // started: its materials are a tab of their own
  const open = async (id: string) => {
    await page.goto(`/en/projects/${id}`);
    await page.getByTestId("tab-materials").click();
    await expect(page.getByTestId("project-fabric")).toBeVisible();
  };
  await open("floss001");
  await expect(page.getByTestId("project-fabric").getByTestId("copy-code")).toHaveCount(0);
  const code = (n: string) => page.locator("li[data-row]").filter({ hasText: `DMC ${n}` }).getByTestId("copy-code");
  await page.getByTestId("filter-all").click();
  await code("310").click();
  await expect(page.getByTestId("page-toast")).toContainText("DMC 310 copied");
  expect(await clipboard()).toBe("DMC 310");
  await page.getByTestId("filter-buy").click();
  await code("321").click();
  await expect(page.getByTestId("page-toast")).toContainText("DMC 321 copied");
  expect(await clipboard()).toBe("DMC 321");
  await open("floss002");
  await page.getByTestId("project-fabric").getByTestId("copy-code").click();
  expect(await clipboard()).toMatch(/^DMC Aida 14 ct /);
});

test("a row's tint goes past the words at both sides, not cut by the fold it stands in (redesign 4b, B3)", async ({ page, context }) => {
  await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  await page.getByTestId("tab-materials").click();
  await page.getByTestId("filter-all").click();
  const row = page.locator("li[data-row]").filter({ hasText: "DMC 310" });
  await row.scrollIntoViewIfNeeded();
  // what is cut can't be pointed at: 2 px inside its left and its right edge it is still the row
  expect(await row.evaluate((el) => {
    const b = el.getBoundingClientRect(), y = b.top + b.height / 2;
    return [b.left + 2, b.right - 2].map((x) => el.contains(document.elementFromPoint(x, y)));
  })).toEqual([true, true]);
});
