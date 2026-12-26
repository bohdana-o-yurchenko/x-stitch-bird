import { expect, test } from "@playwright/test";
import { account, floss, openColour } from "./demoAccount";

// undefined

test("while the session's answer is awaited, the pages show the account of the person here last time (8.8)", async ({ page, context }) => {
  await account(context, { projects: [floss()], mode: "design" });
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").filter({ hasText: "Bird" })).toBeVisible();

  // from now on the answer waits until let go
  let answer!: () => void;
  const awaited = new Promise<void>((done) => (answer = done));
  await context.route("**/api/auth/get-session*", async (r) => {
    await awaited;
    await r.fallback();
  });
  const pending = () => expect(page.getByTestId("account-skeleton")).toBeVisible();
  await page.goto("/en/patterns");
  await expect(page.getByTestId("home-pattern").filter({ hasText: "Bird" })).toBeVisible();
  await pending();
  await page.goto("/en/projects");
  await expect(page.getByText("Storks", { exact: true }).first()).toBeVisible();
  await pending();
  // Floss lists its colours once the answer is there (one's own among them): the account's designs are known then too
  await page.goto("/en/threads");
  await expect(page.getByTestId("thread-search")).toBeVisible();
  await pending();
  answer();
  await expect(page.getByTestId("account-skeleton")).toHaveCount(0);
  await openColour(page);
  await expect(page.getByTestId("colour-patterns")).toContainText("Bird");
});
