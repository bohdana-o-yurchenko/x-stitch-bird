import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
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

// ——— a month, a year and all time are one page (step 4b.6) ———
const NOW = "2026-12-18T12:00:00";
type Days = Record<string, [day: string, stitches: number][]>;
/** Winter window finished in November, Robin stitched now, Castle being stitched without a cross, Tulips of the year before. */
const PROJECTS = [
  ["window", "Winter window", "done", "2026-11-28"], ["robin", "Robin", "active"], ["castle", "Castle", "active"], ["tulips", "Tulips", "done", "2025-06-10"], ["foxes", "Fox", "paused"],
] as const;
const LOGGED: Days = {
  window: [["2026-10-04", 500], ["2026-11-07", 160], ["2026-11-16", 60]], robin: [["2026-11-07", 100], ["2026-11-17", 60], ["2026-12-05", 300]], tulips: [["2025-05-01", 900], ["2025-06-01", 700]], foxes: [["2026-11-16", 40]],
};
async function open(page: Page, context: BrowserContext, period: string, { days = LOGGED, only }: { days?: Days; only?: string[] } = {}) {
  await page.clock.setFixedTime(NOW);
  const server = new SyncServer(), there = PROJECTS.filter(([id]) => !only || only.includes(id));
  seed(server, "project", there.map(([id, name, status, finished], i) => ({ id: `project:${id}`, name, status, stitches: 2000, sources: { floss: "kit", beads: "kit" }, fabric: { from: "kit" }, created: Date.parse("2025-01-01") + i, overrides: {}, extra: {},
    ...(finished ? { started: Date.parse("2025-01-02"), finished: Date.parse(`${finished}T12:00:00`), needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 10 }], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30, name: "Aida 14 ct" }, manual: true } } : {}) })));
  seed(server, "progress", Object.entries(days).filter(([id]) => there.some(([x]) => x === id)).flatMap(([id, l]) => l.map(([day, stitches]) => ({ id: `progress:${id}:${day}`, project: `project:${id}`, day, stitches, minutes: 30 }))));
  await account(context, server);
  await page.goto(`/en/projects/stats/${period}`);
  await expect(page.getByTestId("stats-finished").or(page.getByTestId("stats-none")).first()).toBeVisible();
}
const bar = (page: Page, key: string) => page.getByTestId("stats-graph").locator(`[data-bar="${key}"]`);
const tiles = (page: Page) => page.getByTestId("stats-projects").getByTestId("stats-project");
const tile = (page: Page, name: string) => tiles(page).filter({ has: page.getByRole("link", { name, exact: true }) });
const labels = (page: Page) => page.getByTestId("stats-panel").getByRole("listitem").locator("> span").allTextContents();

test("a month, a year and all time are one page: the same numbers in one order, the graph, the projects, the finished, colours and fabrics", async ({ page, context }) => {
  await open(page, context, "2026-11");
  const seen: Record<string, unknown> = {};
  for (const [view, title, graph, projects, bars] of [["month", "My November 2026 in stitching", "Crosses a day", "Projects of the month 3", 30], ["year", "My 2026 in stitching", "Crosses a month", "Projects of the year 4", 12], ["all", "All my stitching", "Crosses a month", "Projects 5", 24]] as const) {
    if (view !== "month") await page.getByTestId(`stats-view-${view}`).click();
    const main = page.getByTestId("stats-page");
    await expect(main.getByRole("heading", { level: 1 })).toContainText(title);
    await expect(main.getByRole("heading", { name: graph })).toBeVisible();
    await expect(page.getByTestId("stats-projects").getByRole("heading")).toHaveText(projects);
    await expect(page.getByTestId("stats-graph").locator("[data-bar]")).toHaveCount(bars);
    await expect(page.getByTestId("stats-finished").getByRole("heading")).toHaveText(`Finished ${view === "all" ? 2 : 1}`);
    await expect(main.getByText("Aida 14 ct")).toBeVisible();
    // the fastest from two finished on
    await expect(main.getByText("Fastest:")).toHaveCount(view === "all" ? 1 : 0);
    seen[view] = (await labels(page)).map((l) => l.replace(/,.*/, ""));
  }
  expect(seen.month).toEqual(["crosses", "finished", "days stitched", "days in a row at most", "a day on average", "best day", "an hour"]);
  expect([seen.year, seen.all]).toEqual([seen.month, seen.month]);
  await expect(page.getByRole("link", { name: /Add a finished project/ })).toHaveCount(0);
});

const pale = (l: Locator) => expect(l).toHaveAttribute("data-pointed", "pale");
test("a project of the period pointed at stands alone in the graph, a finished one changes nothing; a bar pointed at says what was stitched; Esc gives it back", async ({ page, context }) => {
  await open(page, context, "2026-11");
  const graph = page.getByTestId("stats-graph"), said = page.getByTestId("stats-graph-bubble"), finished = page.getByTestId("stats-finished");
  await tile(page, "Robin").hover();
  await expect(graph).toHaveAttribute("data-on", "series");
  await expect(bar(page, "2026-11-07")).toContainText("100");
  await expect(tile(page, "Robin")).toHaveAttribute("data-pointed", "ring");
  await pale(tile(page, "Fox"));
  await pale(finished.locator("[data-pointed]"));
  await page.keyboard.press("Escape");
  await expect(graph).not.toHaveAttribute("data-on");
  await expect(bar(page, "2026-11-07")).toContainText("260");
  // "Finished" stands lower, where the graph is out of sight: by the mouse and by the keyboard nothing changes there
  const done = finished.getByRole("link", { name: "Winter window" });
  await done.hover();
  await page.waitForTimeout(300);
  await expect(graph).not.toHaveAttribute("data-on");
  await tile(page, "Fox").getByRole("link").focus();
  await expect(graph).toHaveAttribute("data-on", "series");
  await page.keyboard.press("Tab");
  await expect(done).toBeFocused();
  await expect(graph).not.toHaveAttribute("data-on");
  await expect(page.locator("[data-pointed]")).toHaveCount(0);

  await bar(page, "2026-11-16").hover();
  await expect(said).toContainText("16 November, Mon: 100");
  await expect(said.locator("div")).toHaveText(["Winter window: 60", "Fox: 40"]);
  await pale(tile(page, "Robin"));
  await expect(tile(page, "Fox")).not.toHaveAttribute("data-pointed");
  await page.getByRole("heading", { level: 1 }).hover();
  await expect(said).toHaveCount(0);

  // the keyboard: the bars, then the tiles; Enter goes in
  await page.getByTestId("share-month").focus();
  await page.keyboard.press("Tab");
  await expect(bar(page, "2026-11-07")).toBeFocused();
  await expect(said).toContainText("7 November");
  await page.keyboard.press("ArrowRight");
  await expect(said).toContainText("16 November");
  await page.keyboard.press("Tab");
  await expect(tile(page, "Winter window")).toHaveAttribute("data-pointed", "ring");
  await page.keyboard.press("Escape");
  await expect(graph).not.toHaveAttribute("data-on");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/window$/);
});

test("a month of the year leads to that month, a day to the project stitched most", async ({ page, context }) => {
  await open(page, context, "2026");
  await bar(page, "2026-11").click();
  await expect(page).toHaveURL(/\/projects\/stats\/2026-11$/);
  await bar(page, "2026-11-07").click();
  await expect(page).toHaveURL(/\/projects\/window$/);
});

for (const width of [1440, 1080, 920, 760, 640])
  test(`another period moves nothing at ${width}: the title, the numbers and the graph stay in their places`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 1000 });
    await open(page, context, "2026-11");
    // read at once, in the page: between two reads a part may be drawn anew
    const at = () => page.evaluate(() => {
      const places = (q: string) => [...document.querySelectorAll(q)].map((el) => { const r = el.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y)]; });
      return { title: places('[data-testid="stats-page"] h1'), numbers: places('[data-testid="stats-panel"] li'), graph: places('[data-testid="stats-graph"]'), projects: places('[data-testid="stats-projects"]') };
    });
    const month = await at();
    expect([month.title.length, month.numbers.length, month.graph.length, month.projects.length]).toEqual([1, 7, 1, 1]);
    for (const view of ["year", "all"]) {
      await page.getByTestId(`stats-view-${view}`).click();
      await expect(page.getByTestId("stats-finished").getByRole("heading")).toHaveText(`Finished ${view === "all" ? 2 : 1}`);
      await expect(page).toHaveURL(view === "all" ? /stats\/all$/ : /stats\/2026$/);
      await expect.poll(at, view).toEqual(month);
    }
    // a month with nothing logged has fewer numbers, in the same places
    await page.goto("/en/projects/stats/2026-03");
    await expect(page.getByTestId("stats-none")).toBeVisible();
    const none = await at();
    expect(none.title).toEqual(month.title);
    expect(none.numbers).toEqual(month.numbers.slice(0, none.numbers.length));
  });

test("nothing at all in the period: the numbers, and the large stork with its words", async ({ page, context }) => {
  await open(page, context, "2026-03");
  await expect(page.getByTestId("stats-none")).toContainText("No crosses logged this month");
  await expect(page.locator("[data-bird=empty][data-size=md]")).toBeVisible();
  await expect(page.getByTestId("stats-graph")).toHaveCount(0);
  expect(await labels(page)).toHaveLength(4);
  await expect(page.getByTestId("stats-projects")).toHaveCount(0);
  await expect(page.getByTestId("stats-finished")).toHaveCount(0);
});

test("one being stitched without a cross stands last, in this month, this year and all time; in a past month it isn't there", async ({ page, context }) => {
  await open(page, context, "2026-12");
  await expect(tiles(page).getByRole("link")).toHaveText(["Robin", "Castle"]);
  await expect(tile(page, "Castle")).toContainText("0 crosses");
  await expect(tile(page, "Castle")).toContainText("0 %");
  await expect(tile(page, "Robin")).toContainText("300 crosses, 1 day");
  await expect(tile(page, "Robin")).toContainText("23 %");
  // it isn't in the graph: pointing at it changes nothing there
  await tile(page, "Castle").hover();
  await expect(page.getByTestId("stats-graph")).not.toHaveAttribute("data-on");
  for (const [view, last] of [["year", "Castle"], ["all", "Castle"]] as const) {
    await page.getByTestId(`stats-view-${view}`).click();
    await expect(tiles(page).getByRole("link").last()).toHaveText(last);
  }
  await page.goto("/en/projects/stats/2026-11");
  await expect(tiles(page).getByRole("link")).toHaveText(["Winter window", "Robin", "Fox"]);
  await expect(page.getByTestId("tile-stitched")).toHaveCount(0);
});

test("a project keeps its colour in a month, its year and all time; one of another year may have the same", async ({ page, context }) => {
  await open(page, context, "2026-11");
  const colours = () => page.getByTestId("stats-projects").getByTestId("stats-project").evaluateAll((l) => Object.fromEntries(l.map((el) => [el.querySelector("a")!.textContent, (el as HTMLElement).style.getPropertyValue("--mark")])));
  const month = await colours();
  expect(new Set(Object.values(month)).size).toBe(3);
  expect(await bar(page, "2026-11-17").locator("[data-series]").evaluate((el) => (el as HTMLElement).style.background)).toBe(month.Robin);
  await page.getByTestId("stats-view-year").click();
  await expect(tiles(page)).toHaveCount(4);
  expect(await colours()).toMatchObject(month);
  await page.getByTestId("stats-view-all").click();
  await expect(tiles(page)).toHaveCount(5);
  const all = await colours();
  expect(all).toMatchObject(month);
  expect(all.Tulips).toBe(all["Winter window"]);
});

test("projects that can't be read are said, without the panel, and Try again reads them", async ({ page, context }) => {
  const server = new SyncServer();
  await account(context, server);
  let reachable = false;
  await context.route("**/api/sync/pull*", (r) => (reachable ? r.fallback() : r.abort()));
  await page.goto("/en/projects/stats");
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.getByTestId("stats-panel")).toHaveCount(0);
  reachable = true;
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("stats-panel")).toBeVisible();
  await expect(page.getByTestId("stats-none")).toBeVisible();
});
