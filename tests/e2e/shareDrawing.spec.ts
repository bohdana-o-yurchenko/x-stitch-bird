// The pictures to share (SPEC §15.76), as drawn: the canvas's own pixels, by hash — a project's progress, a finished
// one, a month, a year and all time, in both sizes, light (the page's colours) and dark (the default paper ones). The projects
// have photos of their own: a design's preview comes by the list of designs, whose timing varies. As looks.spec's
// pictures, the hashes are this computer's and are not in git:
// `pnpm exec playwright test shareDrawing --update-snapshots`, then `pnpm exec playwright test shareDrawing`.
// A picture fills once as its dialog opens (redesign-style.md, "A picture to share fills"): the hashes are taken with less
// motion, when it is whole at once; how it fills, its ticks and what doesn't fit are tested below.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));
// a canvas drawn by the graphics card comes out a shade off from run to run: drawn by the processor here
test.use({ launchOptions: { args: ["--disable-accelerated-2d-canvas", "--disable-gpu"] } });

const NOW = "2026-12-01T10:00:00Z";
const AT = Date.parse(NOW);
const DAY = 864e5;
const day = (n: number) => new Date(AT - n * DAY).toISOString().slice(0, 10);

const need = (code: string, name: string, hex: string) => ({ ref: `dmc:${code}`, brand: "DMC", code, name, hex, metres: 10 });
const PHOTO = readFileSync(fixture("underlay.png"));
/** As the app names a picture: by its bytes. */
const PHOTO_ID = `img:${createHash("sha256").update(PHOTO).digest("hex").slice(0, 32)}`;
const base = {
  image: PHOTO_ID, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "kit" }, maker: "VDV",
  needs: { threads: [need("310", "Black", "#000000"), need("321", "Red", "#C72B3B"), need("3846", "Light Bright Turquoise", "#06E3E6")], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true },
};
const stitching = { ...base, id: "project:share001", name: "Storks over the lake", status: "active", stitches: 4100, starred: true, started: AT - 40 * DAY, created: AT - 60 * DAY };
const finished = { ...base, id: "project:share002", name: "A wren on the old garden fence, finished at last", status: "done", stitches: 2400, started: AT - 70 * DAY, created: AT - 80 * DAY, finished: AT - 2 * DAY };
const days = (project: string, list: [ago: number, stitches: number][]) => list.map(([ago, stitches]) => ({ id: `progress:${project.slice(8)}:${day(ago)}`, project, day: day(ago), stitches }));

/** No photo and no design: nothing to draw as its picture. */
const bare = { ...stitching, id: "project:share003", name: "A sampler without a picture", image: undefined, starred: false };

async function account(context: BrowserContext, more: (typeof bare)[] = [], earlier: ReturnType<typeof days> = []) {
  const server = new SyncServer();
  seed(server, "project", [stitching, finished, ...more]);
  seed(server, "progress", [...days(stitching.id, [[5, 900], [4, 600], [3, 1200], [2, 400], [1, 800]]), ...days(finished.id, [[70, 700], [69, 300], [68, 900], [2, 500]]), ...more.flatMap((p) => days(p.id, [[5, 100]])), ...earlier]);
  await signedInAccount(context, { server });
  await context.route(/\/api\/pictures\/[^/?]+$/, (r) => r.fulfill({ json: { url: "/e2e-photo.png" } }));
  await context.route("**/e2e-photo.png", (r) => r.fulfill({ contentType: "image/png", body: PHOTO }));
}

const SHARED: Record<string, { open: string; button: string }> = {
  project: { open: "/projects/share001", button: "share-project" },
  finished: { open: "/projects/share002", button: "share-project" },
  month: { open: "/projects/stats/2026-11", button: "share-month" },
  year: { open: "/projects/stats/2026", button: "share-year" },
  all: { open: "/projects/stats/all", button: "share-year" },
};

for (const scheme of ["light", "dark"] as const)
  for (const [name, { open, button }] of Object.entries(SHARED))
    test(`share drawing: ${name}, ${scheme}`, async ({ page }) => {
      await page.clock.setFixedTime(NOW);
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
      await page.context().addInitScript((dark) => {
        if (dark) localStorage.setItem("xbird.theme", "dark");
        localStorage.setItem("xbird.mode", "stitch");
      }, scheme === "dark");
      await account(page.context());
      await page.goto(`/en${open}`);
      await page.waitForLoadState("networkidle");
      await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
      // the dialog reads the pictures once, as it opens: the page shows the photo first
      await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
      await page.evaluate(() => document.fonts.ready);
      await page.getByTestId(button).click();
      const canvas = page.getByTestId("share-dialog").locator("canvas");
      await expect(canvas).toBeVisible();
      for (const size of ["story", "square"] as const) {
        await page.getByTestId(`share-size-${size}`).click();
        await expect(canvas).toHaveJSProperty("height", size === "story" ? 1920 : 1080);
        const drawn = await canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL("image/png"));
        // SHARE_PNG=<folder> keeps the pictures, to see what a hash that changed stands for
        if (process.env.SHARE_PNG) writeFileSync(`${process.env.SHARE_PNG}/${name}-${size}-${scheme}.png`, Buffer.from(drawn.split(",")[1]!, "base64"));
        expect(createHash("sha256").update(drawn).digest("hex")).toMatchSnapshot(`${name}-${size}-${scheme}.txt`);
      }
    });

/** A project's share dialog, its page's photo already there. `clock`: stopped just before it opens. */
async function openProject(page: Page, id: string, { clock = false, photo = true, more = [] as (typeof bare)[], earlier = [] as ReturnType<typeof days> } = {}) {
  if (clock) await page.clock.install({ time: NOW });
  else await page.clock.setFixedTime(NOW);
  await page.context().addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await account(page.context(), more, earlier);
  await page.goto(`/en/projects/${id}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  if (photo) await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  if (clock) await page.clock.pauseAt(AT + 60_000);
  await page.getByTestId("share-project").click();
  const canvas = page.getByTestId("share-dialog").locator("canvas");
  await expect(canvas).toHaveJSProperty("height", 1920);
  return canvas;
}

const pixels = (canvas: ReturnType<Page["locator"]>) => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL("image/png"));

/** What "Save image" gives. */
async function saved(page: Page) {
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Save image" }).click()]);
  return `data:image/png;base64,${readFileSync(await download.path()).toString("base64")}`;
}

test("a project's picture fills once, and what is saved is whole at any moment", async ({ page }) => {
  const canvas = await openProject(page, "share001", { clock: true });
  const early = await pixels(canvas);
  const whole = await saved(page);
  expect(early, "the line is not there yet as the dialog opens").not.toBe(whole);
  await page.clock.runFor(500); // 260 ms, then the line is on its way
  const half = await pixels(canvas);
  expect(half).not.toBe(early);
  expect(half).not.toBe(whole);
  expect(await saved(page), "saved while it fills").toBe(whole);
  await page.clock.runFor(1500);
  await expect.poll(() => pixels(canvas)).toBe(whole);
  // another size or tick doesn't play it again: whole with the clock standing
  await page.getByTestId("share-size-square").click();
  await expect(canvas).toHaveJSProperty("height", 1080);
  expect(await pixels(canvas)).toBe(await saved(page));
  await page.getByTestId("share-part-date").click();
  expect(await pixels(canvas)).toBe(await saved(page));
});

/** The dialog of a month's or a year's picture, the clock stopped just before it opens. `little`: two days and nothing finished. */
async function openStats(page: Page, of: "month" | "year" | "all", { little = false } = {}) {
  await page.clock.install({ time: NOW });
  await page.context().addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  if (little) {
    const server = new SyncServer();
    seed(server, "project", [bare]);
    seed(server, "progress", days(bare.id, [[5, 100], [4, 140]]));
    await signedInAccount(page.context(), { server });
  } else await account(page.context());
  await page.goto(`/en${SHARED[of]!.open}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  if (!little) await expect.poll(() => page.locator('img[src^="blob:"]').first().evaluate((i: HTMLImageElement) => i.complete && i.naturalWidth > 0)).toBe(true);
  await page.evaluate(() => document.fonts.ready);
  await page.clock.pauseAt(AT + 60_000);
  await page.getByTestId(SHARED[of]!.button).click();
  const canvas = page.getByTestId("share-dialog").locator("canvas");
  await expect(canvas).toHaveJSProperty("height", 1920);
  return canvas;
}

for (const of of ["month", "year", "all"] as const)
  test(`the picture of a ${of === "all" ? "whole time" : of} fills once, and what is saved is whole at any moment`, async ({ page }) => {
    const canvas = await openStats(page, of);
    const early = await pixels(canvas);
    const whole = await saved(page);
    expect(early, "nothing has come yet as the dialog opens").not.toBe(whole);
    await page.clock.runFor(420); // 260 ms, then the first ones are on their way
    const half = await pixels(canvas);
    expect(half).not.toBe(early);
    expect(half).not.toBe(whole);
    expect(await saved(page), "saved while it fills").toBe(whole);
    await page.clock.runFor(2500);
    await expect.poll(() => pixels(canvas)).toBe(whole);
    // another size doesn't play it again
    await page.getByTestId("share-size-square").click();
    await expect(canvas).toHaveJSProperty("height", 1080);
    expect(await pixels(canvas)).toBe(await saved(page));
  });

test("a year in a square: what doesn't fit is off and says so, and comes when there is room", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openStats(page, "year");
  const line = (part: string) => page.getByTestId("share-dialog").locator("label", { has: page.getByTestId(`share-part-${part}`) });
  const pictures = page.getByTestId("share-part-pictures");
  await expect(pictures).toBeChecked();
  await page.getByTestId("share-size-square").click();
  // three numbers in a row, the months, and no room for the pictures
  await expect(line("pictures")).toContainText("no room");
  await expect(pictures).not.toBeChecked();
  await expect(line("pace")).toContainText("no room");
  await expect(page.getByTestId("share-part-months")).toBeChecked();
  await page.getByTestId("share-part-months").click();
  await expect(pictures).toBeChecked();
  await page.getByTestId("share-part-days").click();
  await expect(page.getByTestId("share-part-pace")).toBeChecked();
});

test("a year with little to show: its stork stands in the free place, nothing is said not to fit", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await openStats(page, "year", { little: true });
  /** Pixels of the stork's red: nothing else on the picture is red. */
  const red = () => canvas.evaluate((c: HTMLCanvasElement) => {
    const { data } = c.getContext("2d")!.getImageData(0, 0, c.width, c.height);
    let n = 0;
    for (let i = 0; i < data.length; i += 4) if (data[i]! > 170 && data[i + 1]! < 80 && data[i + 2]! < 90) n++;
    return n;
  });
  expect(await red()).toBeGreaterThan(500);
  await page.getByTestId("share-size-square").click();
  await expect(canvas).toHaveJSProperty("height", 1080);
  expect(await red()).toBeGreaterThan(500);
  await saved(page); // by then the ticks have said what doesn't fit
  await expect(page.getByTestId("share-dialog")).not.toContainText("no room");
});

test("with less motion the picture is whole at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  const canvas = await openProject(page, "share001", { clock: true });
  expect(await pixels(canvas)).toBe(await saved(page));
});

test("the picture of the design has its own tick, first and on; what doesn't fit says so", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  // a week of days: there is a forecast
  const canvas = await openProject(page, "share001", { earlier: days(stitching.id, [[9, 100]]) });
  const dialog = page.getByTestId("share-dialog");
  const picture = page.getByTestId("share-part-picture");
  await expect(picture).toBeChecked();
  await expect(dialog.locator('[data-testid^="share-part-"]').first()).toHaveAttribute("data-testid", "share-part-picture");
  const withIt = await pixels(canvas);
  await picture.click();
  await expect.poll(() => pixels(canvas)).not.toBe(withIt);
  await picture.click();
  await expect.poll(() => pixels(canvas)).toBe(withIt);
  // a square has no room for the forecast beside the picture: off, and said under it
  const forecast = page.getByTestId("share-part-forecast");
  const line = dialog.locator("label", { has: page.getByTestId("share-part-forecast") });
  await expect(forecast).toBeChecked();
  await page.getByTestId("share-size-square").click();
  await expect(line).toContainText("no room");
  await expect(forecast).not.toBeChecked();
  await picture.click();
  await expect(forecast).toBeChecked();
});

test("a project with no picture: its tick is off, with why under it", async ({ page }) => {
  await openProject(page, "share003", { photo: false, more: [bare] });
  const picture = page.getByTestId("share-part-picture");
  await expect(picture).toBeDisabled();
  await expect(picture).not.toBeChecked();
  await expect(page.getByTestId("share-dialog").locator("label", { has: page.getByTestId("share-part-picture") })).toContainText("No picture yet");
});
