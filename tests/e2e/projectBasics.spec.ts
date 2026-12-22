// The everyday things typed by hand (SPEC §15.71, §15.91, §15.69, §15.28): a project without a pattern, the days of it,
// a fabric and a floss colour of one's own — each checked where the account keeps it.
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import type { ItemKindId } from "../../src/core/items/items";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";

async function account(context: BrowserContext, server = new SyncServer()) {
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  return server;
}
const stored = (server: SyncServer, kind: ItemKindId) => [...server.items(kind).values()] as unknown as Record<string, unknown>[];

/** A day of the month before this one, as "YYYY-MM-DD" and as the time a project keeps for it (noon). */
function lastMonth(day: number) {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setMonth(d.getMonth() - 1, day);
  const two = (n: number) => String(n).padStart(2, "0");
  return { day: `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(day)}`, at: d.getTime() };
}
/** Picks a day in a date field's calendar, which opens on this month (or on the value's). */
async function pick(page: Page, testId: string, day: string) {
  await page.getByTestId(testId).click();
  const calendar = page.getByTestId(`${testId}-calendar`);
  const cell = calendar.locator(`[data-day="${day}"]:not([data-outside])`);
  if (!(await cell.count())) await calendar.getByRole("button", { name: "Previous month" }).click();
  await cell.click();
  await expect(calendar).toHaveCount(0);
}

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

test("a project by hand: in the list and in the account, with its maker; finished before, with both dates", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/projects");
  await newByHand(page, "Autumn sampler", "Riolis");
  await create(page);
  await expect.poll(() => stored(server, "project")).toMatchObject([{ name: "Autumn sampler", maker: "Riolis", status: "wish" }]);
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

test("days of a project: typed today, several at once, one deleted and brought back", async ({ page, context }) => {
  const server = new SyncServer();
  seed(server, "project", [{ id: "project:winter1", name: "Winter window", sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, status: "active", stitches: 10000, created: Date.now() - 864e5 * 90 }]);
  await account(context, server);
  const days = () => stored(server, "progress").map((d) => d.stitches as number).sort((a, b) => a - b);
  await page.goto("/en/projects");
  await page.getByText("Winter window").first().click();
  // the list has a "+ today" of its own: type on the project's page, not on the way to it
  await expect(page.getByTestId("diary")).toBeVisible();

  await page.getByTestId("quick-log").fill("120");
  await page.getByTestId("quick-log-add").click();
  await expect(page.getByTestId("history-day")).toHaveCount(1);
  await expect.poll(days).toEqual([120]);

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

test("a fabric of one's own is kept with the maker, line and count typed", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/fabrics");
  await page.getByTestId("fabric-add").click();
  const dialog = page.getByTestId("fabric-dialog");
  await dialog.getByLabel("Maker").fill("Home Weaver");
  await dialog.getByTestId("fabric-line").fill("Soft Linen");
  await dialog.getByLabel("Count").fill("30");
  await dialog.getByTestId("fabric-dmc-0").fill("310");
  await dialog.getByTestId("fabric-dmc-0").press("Tab");
  await dialog.getByTestId("fabric-save").click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "fabric")).toMatchObject([{ maker: "Home Weaver", line: "Soft Linen", count: 30 }]);
});

test("a floss colour of one's own is kept with its series", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/threads");
  await page.getByRole("button", { name: "+ Floss" }).click();
  const dialog = page.getByTestId("thread-dialog");
  await dialog.getByLabel("Brand").fill("Silk Road");
  await dialog.getByTestId("thread-series").fill("Gilded");
  await dialog.getByLabel("Code").fill("SR-7");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "floss")).toMatchObject([{ brand: "Silk Road", series: "Gilded", code: "SR-7" }]);
});

test("the numbered organizer's name can't be typed as a brand of one's own", async ({ page, context }) => {
  const server = await account(context);
  await page.goto("/en/threads");
  await page.getByRole("button", { name: "+ Floss" }).click();
  const dialog = page.getByTestId("thread-dialog");
  await dialog.getByLabel("Brand").fill("numbered organizer");
  await dialog.getByLabel("Code").fill("7");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toContainText("This name is reserved for the numbered organizer. Pick another brand name.");
  expect(stored(server, "floss")).toEqual([]);
  // another name goes through, and is the only colour kept
  await dialog.getByLabel("Brand").fill("Silk Road");
  await dialog.getByRole("button", { name: "Add", exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect.poll(() => stored(server, "floss")).toMatchObject([{ brand: "Silk Road", code: "7" }]);
});
