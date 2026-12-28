// Pictures of My stats beside its boards (redesign F1): S4-stats-web, -web-month, -web-parts.
// REDESIGN_PICTURES=1 E2E_PORT=… pnpm exec playwright test tests/e2e/pictures-f1.spec.ts --project=desktop --workers=2
import { mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { account, project, th } from "./demoAccount";
import { seed } from "./account";

// the main folder's, also from a worktree under it
const OUT = join(resolve(process.cwd().split("/.claude/worktrees/")[0]!), "docs/redesign-pictures/phase4/F1");
const at = (day: string) => Date.parse(`${day}T12:00:00`);
const needs = (l: [string, string, string, number][]) => ({ threads: l.map((x) => th(...x)), beads: [], fabric: { base: "fabric", count: 14, w: 60, h: 60 }, manual: true });
const done = (id: string, name: string, from: string, to: string, stitches: number, fabric: string) => project(id, { name, status: "done", created: at(from), started: at(from), finished: at(to), stitches,
  fabric: { from: "stash", ref: fabric }, needs: needs([["310", "Black", "#000000", 40], ["321", "Red", "#C72B3B", 30], ["742", "Tangerine", "#FFBF57", 20], ["319", "Green", "#205F2E", 16]]) });
const PROJECTS = [
  done("kalyna01", "Гілка калини", "2026-01-03", "2026-04-18", 4300, "fabric:zweigart-aida-14/White"),
  done("sonia001", "Соняшник", "2026-03-20", "2026-07-09", 4800, "fabric:zweigart-aida-14/White"),
  done("khatynk1", "Зимова хатинка", "2026-09-05", "2026-11-28", 2600, "fabric:dmc-aida-14/White"),
  project("lelek001", { name: "Лелеки над озером", patternId: "bird", stitches: 4100, created: at("2026-11-20") }),
  project("ochko001", { name: "Волове очко", stitches: 5000, created: at("2026-07-10") }),
  project("sova0001", { name: "Зимова сова", stitches: 5000, created: at("2026-12-01") }),
];
const DAYS: [string, string, number][] = [
  ["kalyna01", "2026-01-20", 900], ["kalyna01", "2026-02-20", 1400], ["kalyna01", "2026-03-10", 1300], ["kalyna01", "2026-04-18", 700],
  ["sonia001", "2026-03-25", 300], ["sonia001", "2026-04-22", 800], ["sonia001", "2026-05-12", 1600], ["sonia001", "2026-06-12", 1500], ["sonia001", "2026-07-09", 600],
  ["ochko001", "2026-07-20", 400], ["ochko001", "2026-08-20", 900], ["ochko001", "2026-09-20", 700], ["ochko001", "2026-11-07", 300], ["ochko001", "2026-11-14", 40],
  ["khatynk1", "2026-09-06", 500], ["khatynk1", "2026-10-06", 1300], ["khatynk1", "2026-11-07", 260], ["khatynk1", "2026-11-14", 100], ["khatynk1", "2026-11-28", 440],
  ["lelek001", "2026-11-14", 160], ["sova0001", "2026-11-22", 20], ["lelek001", "2026-11-22", 90], ["khatynk1", "2026-11-22", 40], ["ochko001", "2026-11-22", 30], ["lelek001", "2026-11-21", 700],
];

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures only when asked for"));
test.beforeAll(() => void mkdirSync(OUT, { recursive: true }));

for (const [name, path, width] of [["year", "2026", 1440], ["month", "2026-11", 1440], ["all", "all", 720]] as const)
  test(`My stats: ${name}`, async ({ page, context }) => {
    await page.setViewportSize({ width, height: 1560 });
    const { server } = await account(context, { projects: PROJECTS });
    seed(server, "progress", DAYS.map(([p, day, stitches]) => ({ id: `progress:${p}:${day}`, project: `project:${p}`, day, stitches })));
    await context.addInitScript(() => localStorage.setItem("xbird.look", "937-light"));
    await page.goto(`/uk/projects/stats/${path}`);
    await expect(page.getByTestId("stats-panel")).toBeVisible();
    await expect(page.getByTestId("stats-panel").getByRole("listitem").first()).not.toContainText(/^0/);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(2500);
    await page.screenshot({ path: join(OUT, `${name}-${width}.png`), fullPage: true });
  });
