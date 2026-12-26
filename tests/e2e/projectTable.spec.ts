import { expect, test } from "@playwright/test";
import { account, floss } from "./demoAccount";

// A project's materials table: what's bought and ordered from it.

test("a project's table: Bought puts the colour in the stash, Ordered puts it on its way", async ({ page, context }) => {
  const { server } = await account(context, { projects: [floss()] });
  await page.goto("/en/projects/floss001");
  const row = (code: string) => page.getByTestId("row-floss").filter({ hasText: `DMC ${code}` });
  await row("310").getByTestId("bought").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 3 });
  await row("321").getByTestId("order").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ ordered: { skeins: 2 } });
  await row("321").getByTestId("received").click();
  await expect.poll(() => server.items("stash").get("stash:dmc:321")).toMatchObject({ skeins: 2 });
});
