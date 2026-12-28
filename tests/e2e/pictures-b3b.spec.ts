// Redesign B3b: the pictures of the congratulations and the kit's leftovers, to lay beside S4-celebrate-web and
// S2-finish-web-parts (PL13, PL14). Not a test — only with REDESIGN_PICTURES=1. They go to the main folder:
//   REDESIGN_PICTURES=1 E2E_PORT=3211 pnpm exec playwright test pictures-b3b --project=desktop --workers=2
import { createHash } from "node:crypto";
import { deflateSync, crc32 } from "node:zlib";
import { resolve } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";

test.beforeEach(({}, info) => test.skip(!process.env.REDESIGN_PICTURES || info.project.name !== "desktop", "pictures on request"));

const OUT = resolve(process.cwd().replace(/\/\.claude\/worktrees\/[^/]+$/, ""), "docs/redesign-pictures/phase4/B3");
const WIDTHS = [1440, 1240, 920, 720];
const LOOKS = [["light", "937-light"], ["dark", "550-dark"]] as const;

/** A kit's photo drawn here, 280 × 350: cherries, their stems and leaves, a sun, on cloth. */
const PHOTO = (() => {
  const w = 280, h = 350, raw = Buffer.alloc((w * 3 + 1) * h);
  const circle = (x: number, y: number, cx: number, cy: number, r: number) => (x - cx) ** 2 + (y - cy) ** 2 < r * r;
  const oval = (x: number, y: number, cx: number, cy: number) => ((x - cx) / 62) ** 2 + ((y - cy) / 28) ** 2 < 1;
  const colour = (x: number, y: number): [number, number, number] => {
    if ([[100, 230], [165, 250], [130, 285]].some(([a, b]) => circle(x, y, a!, b!, 34))) return [198, 36, 56];
    if (Math.abs(x - 140) < 6 && y > 60 && y < 230) return [110, 74, 40];
    if (oval(x, y, 82, 88) || oval(x, y, 198, 88)) return [72, 122, 52];
    if (circle(x, y, 225, 180, 22)) return [240, 190, 40];
    return [244, 240, 230];
  };
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) raw.set(colour(x, y), y * (w * 3 + 1) + 1 + x * 3);
  const chunk = (name: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(name), data]), out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), out.length - 4);
    return out;
  };
  const head = Buffer.from([0, 0, 1, 24, 0, 0, 1, 94, 8, 2, 0, 0, 0]);
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
})();
const th = (code: string, name: string, hex: string) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres: 6 });
const base = {
  image: `img:${createHash("sha256").update(PHOTO).digest("hex").slice(0, 32)}`, status: "active", sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, fabric: { from: "kit" }, maker: "VDV",
  needs: {
    threads: [th("321", "Red", "#c72b3b"), th("310", "Black", "#000000"), th("742", "Tangerine Light", "#ffbf57")],
    beads: [{ ref: "millhill:00123", brand: "Mill Hill", code: "00123", name: "Cream", hex: "#e9dcc0", count: 200 }],
    fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true,
  },
  stitches: 4100, started: Date.parse("2026-10-22T10:00:00Z"), created: Date.parse("2026-10-01T10:00:00Z"),
};
const PROJECTS = [
  { ...base, id: "project:cele0001", name: "Лелеки над озером" },
  { ...base, id: "project:cele0002", name: "Дуже довга назва вишивки — лелеки над весняним озером" },
  { ...base, id: "project:cele0003", name: "Маки", image: undefined, sources: { floss: "stash", beads: "stash" }, started: undefined },
];
const days = (id: string, list: [day: number, stitches: number][]) => list.map(([day, stitches]) => ({ id: `progress:${id}:2026-12-${day}`, project: `project:${id}`, day: `2026-12-${day}`, stitches, minutes: 140 }));
const DAYS: [number, number][] = [[19, 900], [20, 600], [21, 1200], [22, 400], [23, 800], [24, 200]];

async function finish(page: Page, id: string, look: string, calm = true) {
  await page.context().addInitScript((l) => {
    localStorage.setItem("xbird.look", l);
    localStorage.setItem("xbird.mode", "stitch");
  }, look);
  const server = new SyncServer();
  seed(server, "project", PROJECTS);
  seed(server, "progress", [...days("cele0001", DAYS), ...days("cele0002", DAYS)]);
  await signedInAccount(page.context(), { server });
  await page.context().route(/\/api\/pictures\/[^/?]+$/, (r) => r.fulfill({ json: { url: "/e2e-photo.png" } }));
  await page.context().route("**/e2e-photo.png", (r) => r.fulfill({ contentType: "image/png", body: PHOTO }));
  if (calm) await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto(`/uk/projects/${id}`);
  await page.waitForLoadState("networkidle");
  if (id !== "cele0003") await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.getByTestId("project-status").click();
  await page.getByTestId("status-done").click();
  await expect(page.getByTestId("celebration")).toBeVisible();
}

async function settle(page: Page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => Promise.race([
    Promise.all(document.getAnimations().filter((a) => a.effect?.getComputedTiming().iterations !== Infinity).map((a) => a.finished.catch(() => {}))),
    new Promise((r) => setTimeout(r, 1500)),
  ]));
}

async function shoot(page: Page, name: string, shade: string, widths = WIDTHS) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: width === 1440 ? 1042 : 900 });
    await settle(page);
    await page.screenshot({ path: `${OUT}/${name}-${shade}-${width}.png` });
  }
  await page.setViewportSize({ width: 1440, height: 1042 });
}

for (const [shade, look] of LOOKS) {
  test(`congratulations, ${shade}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1042 });
    await finish(page, "cele0001", look);
    await shoot(page, "PL13-done", shade);
    await page.getByTestId("celebrate-leftovers").click();
    await expect(page.getByTestId("leftovers-dialog")).toBeVisible();
    await shoot(page, "PL14-nothing", shade);
    const inc = page.getByTestId("leftovers-left-inc");
    for (const i of [0, 0, 0, 1, 1]) await inc.nth(i).click();
    await shoot(page, "PL14-leftovers", shade);
  });
  test(`no picture and a long name, ${shade}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 1042 });
    await finish(page, "cele0003", look);
    await shoot(page, "PL13-no-picture", shade, [1440]);
    await finish(page, "cele0002", look);
    await shoot(page, "PL13-long-name", shade, [1440, 720]);
  });
}

test("in motion: being sewn, then the rain", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1042 });
  await finish(page, "cele0001", "937-light", false);
  await page.waitForTimeout(1500);
  await page.screenshot({ path: `${OUT}/PL13-sewing-light-1440.png` });
  await expect(page.getByTestId("celebrate-rain")).toBeVisible();
  await page.waitForTimeout(900);
  await page.screenshot({ path: `${OUT}/PL13-rain-light-1440.png` });
});

test.describe("touch", () => {
  test.use({ viewport: { width: 920, height: 1180 }, hasTouch: true, isMobile: true });
  test("congratulations as a sheet", async ({ page }) => {
    await finish(page, "cele0001", "937-light");
    // the page's form as a tablet has it: the dialog is a sheet
    await page.evaluate(() => (document.documentElement.dataset.form = "tablet"));
    await settle(page);
    await page.screenshot({ path: `${OUT}/PL13-touch-light-920.png` });
  });
});
