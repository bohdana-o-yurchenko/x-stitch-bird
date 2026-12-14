// The phone and tablet UI (docs/mobile-plan.md). Runs in the `phone` and `tablet` projects only (touch, narrow).
import { expect, test } from "@playwright/test";
import { signedInAccount } from "./account";

test("2.4: a dialog is a sheet from the bottom; Android back closes it first, then goes back a page", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.getByTestId("tab-projects").waitFor({ state: "attached" }).catch(() => {});
  await page.goto("/en/account");
  await page.getByTestId("account-delete").click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toBeVisible();
  // a sheet: as wide as the screen, at its bottom, its buttons touch-sized
  const view = page.viewportSize()!;
  await expect.poll(async () => { const b = (await dialog.boundingBox())!; return [Math.round(b.width), Math.round(b.y + b.height)]; }).toEqual([view.width, view.height]);
  expect((await dialog.getByRole("button", { name: "Cancel" }).boundingBox())!.height).toBeGreaterThanOrEqual(47);
  // back: the dialog first, the page after
  await page.goBack();
  await expect(dialog).toHaveCount(0);
  await expect(page).toHaveURL(/\/en\/account$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
});

test("2.4: closing a sheet from the screen leaves the history as it was", async ({ page, context }) => {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context);
  await page.goto("/en/projects");
  await page.goto("/en/account");
  const before = await page.evaluate(() => history.length);
  await page.getByTestId("account-delete").click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "Cancel" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.waitForTimeout(300);
  await page.goBack();
  await expect(page).toHaveURL(/\/en\/projects$/);
  expect(before).toBeGreaterThan(0);
});
