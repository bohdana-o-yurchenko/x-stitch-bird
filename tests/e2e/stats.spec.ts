import { expect, test } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed } from "./account";
import { account, lastMonth } from "./byHand";
import { choose } from "./helpers";

// My stats (SPEC §15.75): the period is in the address.

test("the period: months by the arrows, a year by the list, all time — the address and the numbers follow", async ({ page, context }) => {
  const server = new SyncServer();
  const day = lastMonth(10).day, month = day.slice(0, 7), thisYear = new Date().getFullYear();
  const old = `${thisYear - 2}-03-05`;
  seed(server, "project", [{ id: "project:stats1", name: "Winter window", sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, status: "active", stitches: 10000, created: Date.parse(old) }]);
  seed(server, "progress", [[day, 120], [old, 70]].map(([d, stitches]) => ({ id: `progress:stats1:${d}`, project: "project:stats1", day: d, stitches })));
  await account(context, server);
  await page.goto("/en/projects/stats");
  const panel = page.getByTestId("stats-panel");
  const crosses = panel.getByRole("listitem").first();

  await page.getByTestId("stats-view-month").click();
  await page.getByTestId("stats-prev-month").click();
  await expect(page).toHaveURL(new RegExp(`/projects/stats/${month}$`));
  await expect(crosses).toContainText("120");
  await page.getByTestId("stats-next-month").click();
  await expect(crosses).toContainText("0");

  await page.getByTestId("stats-view-year").click();
  await choose(page.getByTestId("stats-year"), String(thisYear - 2));
  await expect(page).toHaveURL(new RegExp(`/projects/stats/${thisYear - 2}$`));
  await expect(crosses).toContainText("70");

  await page.getByTestId("stats-view-all").click();
  await expect(page).toHaveURL(/\/projects\/stats\/all$/);
  await expect(crosses).toContainText("190");
});

test("a month: every week is as high as the others, a day without crosses is bare cloth, paler in the days to come", async ({ page, context }) => {
  await page.clock.setFixedTime("2026-11-18T12:00:00"); // Sunday the 1st stands alone in its week, Monday the 30th too
  const server = new SyncServer();
  seed(server, "project", [{ id: "project:stats1", name: "Winter window", sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, status: "active", stitches: 10000, created: Date.parse("2026-11-02") }]);
  seed(server, "progress", ["2026-11-03", "2026-11-17"].map((day) => ({ id: `progress:stats1:${day}`, project: "project:stats1", day, stitches: 120 })));
  await account(context, server);
  await page.goto("/uk/projects/stats/2026-11");
  const day = (n: number) => page.locator(`[data-day="2026-11-${String(n).padStart(2, "0")}"]`);
  await expect(day(3)).toContainText("120");
  for (const width of [1440, 920, 600]) {
    await page.setViewportSize({ width, height: 900 });
    // the first week, one with crosses, one without, the last
    const heights = await Promise.all([1, 3, 10, 17, 24, 30].map(async (n) => (await day(n).boundingBox())!.height));
    for (const h of heights) expect(h, `${width}: ${heights}`).toBeCloseTo(heights[1]!, 0);
  }
  const cloth = (n: number) => day(n).locator("[data-bare]");
  await expect(cloth(3)).toHaveCount(0);
  await expect(cloth(10)).toHaveAttribute("aria-hidden", "true");
  const strength = (n: number) => cloth(n).evaluate((el) => getComputedStyle(el).opacity);
  expect([await strength(10), await strength(24)]).toEqual(["1", "0.5"]);
});

test("projects that can't be read are said, and Try again reads them", async ({ page, context }) => {
  const server = new SyncServer();
  await account(context, server);
  let reachable = false;
  await context.route("**/api/sync/pull*", (r) => (reachable ? r.fallback() : r.abort()));
  await page.goto("/en/projects/stats");
  await expect(page.getByTestId("stats-view")).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  reachable = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("add-finished")).toBeVisible();
});
