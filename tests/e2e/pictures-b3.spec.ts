// Redesign B3a: the pictures of the dialog with a project's picture to share, to lay beside the canvas's boards
// S2-project-web-dialogs (PJ17) and S2-finish-web-parts (a finished one). Not a test — only with REDESIGN_PICTURES=1.
// They go to the main folder:  REDESIGN_PICTURES=1 E2E_PORT=3211 pnpm exec playwright test pictures-b3 --project=desktop --workers=2
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/B3");
const WIDTHS = [1440, 1240, 920, 720];
const LOOKS = [["light", "937-light"], ["dark", "550-dark"]] as const;
const NOW = "2026-12-23T10:00:00Z";

const PHOTO = readFileSync(fixture("underlay.png"));
const base = {
  image: `img:${createHash("sha256").update(PHOTO).digest("hex").slice(0, 32)}`, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "kit" }, maker: "VDV",
  needs: { threads: [], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true },
  stitches: 4100, started: Date.parse("2026-10-22T10:00:00Z"), created: Date.parse("2026-10-01T10:00:00Z"),
};
const PROJECTS = [
  { ...base, id: "project:share001", name: "Лелеки над озером", status: "active" },
  { ...base, id: "project:share002", name: "Дуже довга назва вишивки — лелеки над весняним озером", status: "done", finished: Date.parse("2026-12-24T10:00:00Z") },
  { ...base, id: "project:share003", name: "Маки без картинки", status: "active", image: undefined },
];
const days = (id: string, list: [day: number, stitches: number][]) => list.map(([day, stitches]) => ({ id: `progress:${id}:2026-12-${day}`, project: `project:${id}`, day: `2026-12-${day}`, stitches }));

async function open(page: Page, id: string, look: string) {
  await page.clock.setFixedTime(NOW);
  await page.context().addInitScript((l) => {
    localStorage.setItem("xbird.look", l);
    localStorage.setItem("xbird.mode", "stitch");
  }, look);
  const server = new SyncServer();
  seed(server, "project", PROJECTS);
  seed(server, "progress", [...days("share001", [[15, 500], [19, 400], [20, 600], [21, 1200], [22, 400], [23, 800]]), ...days("share002", [[19, 900], [20, 600], [21, 1200], [22, 400], [23, 800], [24, 200]]), ...days("share003", [[22, 100]])]);
  await signedInAccount(page.context(), { server });
  await page.context().route(/\/api\/pictures\/[^/?]+$/, (r) => r.fulfill({ json: { url: "/e2e-photo.png" } }));
  await page.context().route("**/e2e-photo.png", (r) => r.fulfill({ contentType: "image/png", body: PHOTO }));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/uk/projects/${id}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  if (id !== "share003") await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.getByTestId("share-project").click();
  await expect(page.getByTestId("share-dialog").locator("canvas")).toBeVisible();
}

async function shoot(page: Page, state: string, shade: string) {
  for (const width of WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    await page.mouse.move(0, 0);
    // the dialog has come
    await page.evaluate(() => Promise.race([
      Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
      new Promise((r) => setTimeout(r, 1500)),
    ]));
    await page.screenshot({ path: `${OUT}/PJ17-${state}-${shade}-${width}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 900 });
}

for (const [shade, look] of LOOKS) {
  test(`in work, ${shade}`, async ({ page }) => {
    await open(page, "share001", look);
    await shoot(page, "story", shade);
    await page.getByTestId("share-size-square").click();
    await shoot(page, "square", shade);
    await page.getByTestId("share-part-picture").click();
    await shoot(page, "square-no-picture", shade);
  });
  test(`finished, ${shade}`, async ({ page }) => {
    await open(page, "share002", look);
    await shoot(page, "finished", shade);
    await page.getByTestId("share-size-square").click();
    await shoot(page, "finished-square", shade);
  });
  test(`little to show, ${shade}`, async ({ page }) => {
    await open(page, "share003", look);
    await shoot(page, "few-days", shade);
  });
}
