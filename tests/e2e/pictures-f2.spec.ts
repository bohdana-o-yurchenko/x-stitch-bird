// Redesign F2: the pictures of the dialog with a year's, all time's and a month's picture to share, to lay beside the canvas's
// boards S4-share-web-parts and ShareCard-states. Not a test — only with REDESIGN_PICTURES=1. They go to the main folder:
// REDESIGN_PICTURES=1 E2E_PORT=3215 pnpm exec playwright test tests/e2e/pictures-f2.spec.ts --project=desktop --workers=5
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/F2");
const NOW = "2026-12-24T10:00:00Z";
const at = (day: string) => Date.parse(`${day}T10:00:00Z`);

const PHOTO = readFileSync(fixture("underlay.png"));
const COLOURS = [["310", "#000000"], ["321", "#C72B3B"], ["3855", "#FFBF57"], ["3823", "#FFFBEF"], ["3799", "#565656"], ["3846", "#06E3E6"], ["986", "#1F602D"], ["304", "#B71F33"], ["798", "#466A8E"]];
const base = {
  image: `img:${createHash("sha256").update(PHOTO).digest("hex").slice(0, 32)}`, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "kit" }, maker: "VDV",
  needs: { threads: COLOURS.map(([code, hex], i) => ({ ref: `dmc:${code}`, brand: "DMC", code, name: code, hex, metres: 40 - i })), beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true },
  stitches: 4100, started: at("2026-01-10"), created: at("2026-01-01"),
};
const PROJECTS = [
  { ...base, id: "project:f2now", name: "Лелеки над озером", status: "active" },
  { ...base, id: "project:f2two", name: "Синичка", status: "active" },
  ...["Калина", "Соняшник", "Хата"].map((name, i) => ({ ...base, id: `project:f2done${i}`, name, status: "done", finished: at(["2026-04-20", "2026-08-15", "2026-12-20"][i]!) })),
];
const day = (id: string, d: string, stitches: number) => ({ id: `progress:${id}:${d}`, project: `project:${id}`, day: d, stitches });
const MONTHS = [900, 1400, 1600, 1500, 1600, 1500, 1000, 900, 1200, 1800, 1100];
const FULL = [
  ...MONTHS.map((n, i) => day("f2now", `2026-${String(i + 1).padStart(2, "0")}-15`, n)), ...MONTHS.map((n, i) => day("f2two", `2025-${String(i + 1).padStart(2, "0")}-11`, n + 300)),
  ...([["02", 150], ["05", 100], ["12", 50], ["21", 500]] as const).map(([d, n]) => day("f2two", `2026-12-${d}`, n)),
  ...([["19", 900], ["20", 600], ["21", 800], ["22", 400], ["23", 800]] as const).map(([d, n]) => day("f2now", `2026-12-${d}`, n)),
  ...["f2done0", "f2done1", "f2done2"].map((id) => day(id, "2026-12-21", 100)),
];
const FIRST = [day("f2bare", "2026-12-22", 100), day("f2bare", "2026-12-23", 140)];

const SHOWN = [["year", "2026", "share-year"], ["all", "all", "share-year"], ["month", "2026-12", "share-month"], ["first", "2026", "share-year"]] as const;

for (const [name, period, button] of SHOWN)
  test(`${name}`, async ({ page }) => {
    await page.clock.setFixedTime(NOW);
    await page.context().addInitScript(() => localStorage.setItem("xbird.look", "937-light"));
    const server = new SyncServer(), first = name === "first";
    seed(server, "project", first ? [{ ...base, id: "project:f2bare", name: "Маки", status: "active", image: undefined }] : PROJECTS);
    seed(server, "progress", first ? FIRST : FULL);
    await signedInAccount(page.context(), { server });
    await page.context().route(/\/api\/pictures\/[^/?]+$/, (r) => r.fulfill({ json: { url: "/e2e-photo.png" } }));
    await page.context().route("**/e2e-photo.png", (r) => r.fulfill({ contentType: "image/png", body: PHOTO }));
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/uk/projects/stats/${period}`);
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
    if (!first) await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
    await page.evaluate(() => document.fonts.ready);
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.getByTestId(button).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator("canvas")).toBeVisible();
    for (const size of ["story", "square"] as const) {
      await page.getByTestId(`share-size-${size}`).click();
      await expect(dialog.locator("canvas")).toHaveJSProperty("height", size === "story" ? 1920 : 1080);
      await page.mouse.move(0, 0);
      await page.waitForTimeout(400); // the dialog and the tabs' tint have come
      await dialog.screenshot({ path: `${OUT}/${name}-${size}.png` });
    }
  });
