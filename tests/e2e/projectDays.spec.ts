import { expect, test } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed } from "./account";
import { account, stored, lastMonth, pick } from "./byHand";

// The days of a project (SPEC §15.71).

test("days of a project: typed today, several at once, one deleted and brought back", async ({ page, context }) => {
  const server = new SyncServer();
  seed(server, "project", [{ id: "project:winter1", name: "Winter window", sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, status: "active", stitches: 10000, created: Date.now() - 864e5 * 90 }]);
  await account(context, server);
  const days = () => stored(server, "progress").map((d) => d.stitches as number).sort((a, b) => a - b);
  await page.goto("/en/projects");
  await page.getByText("Winter window").first().click();
  // the list has a "+ today" of its own: type on the project's page, not on the way to it
  await expect(page.getByTestId("progress-card")).toBeVisible();

  await page.getByTestId("quick-log").fill("120");
  await page.getByTestId("quick-log-add").click();
  await expect(page.getByTestId("history-day")).toHaveCount(1);
  await expect.poll(days).toEqual([120]);

  // the whole diary is a tab of its own
  await page.getByTestId("tab-diary").click();
  await page.getByTestId("diary-add").click();
  await page.getByTestId("add-days").click();
  await pick(page, "days-from", lastMonth(10).day);
  await pick(page, "days-to", lastMonth(12).day);
  await page.getByTestId("days-crosses").fill("50");
  await expect(page.getByTestId("days-summary")).toContainText("150");
  await page.getByRole("dialog").getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.getByTestId("history-day")).toHaveCount(4);
  await expect.poll(days).toEqual([50, 50, 50, 120]);

  await page.getByTestId("history-day").filter({ hasText: "+120" }).getByTestId("delete-day").click();
  await expect(page.getByTestId("history-day")).toHaveCount(3);
  await expect.poll(days).toEqual([50, 50, 50]);
  await page.getByTestId("page-toast").getByRole("button", { name: "Undo" }).click();
  await expect(page.getByTestId("history-day")).toHaveCount(4);
  await expect.poll(days).toEqual([50, 50, 50, 120]);
});

test("a day's crosses added by the handful; a percent over 100 is refused in the dialog", async ({ page, context }) => {
  const server = new SyncServer();
  seed(server, "project", [{ id: "project:handful1", name: "Handful", sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, status: "active", stitches: 10000, created: Date.now() - 864e5 }]);
  await account(context, server);
  await page.goto("/en/projects/handful1");
  await page.getByTestId("tab-diary").click();
  await page.getByTestId("diary-add").click();
  await page.getByTestId("add-day").click();
  const dialog = page.getByRole("dialog");
  await dialog.getByTestId("log-add-100").click();
  await dialog.getByTestId("log-add-10").click();
  await expect(dialog.getByTestId("log-value")).toHaveValue("110");
  await dialog.getByTestId("log-mode-percent").click();
  await expect(dialog.getByRole("alert")).toContainText("100 at most");
  await expect(dialog.getByRole("button", { name: "Save" })).toBeDisabled();
});
