// The pictures to share (SPEC §15.76), as drawn: the canvas's own pixels, by hash — a project's progress, a finished
// one, a month, a year and all time, in both sizes, light (the page's colours) and dark (the default paper ones). The projects
// have photos of their own: a design's preview comes by the list of designs, whose timing varies. As looks.spec's
// pictures, the hashes are this computer's and are not in git:
// `pnpm exec playwright test shareDrawing --update-snapshots`, then `pnpm exec playwright test shareDrawing`.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { expect, test, type BrowserContext } from "@playwright/test";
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
  image: PHOTO_ID, sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, fabric: { from: "kit" }, maker: "Panna",
  needs: { threads: [need("310", "Black", "#000000"), need("321", "Red", "#C72B3B"), need("3846", "Light Bright Turquoise", "#06E3E6")], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 40 }, manual: true },
};
const stitching = { ...base, id: "project:share001", name: "Storks over the lake", status: "active", stitches: 4100, starred: true, started: AT - 40 * DAY, created: AT - 60 * DAY };
const finished = { ...base, id: "project:share002", name: "A wren on the old garden fence, finished at last", status: "done", stitches: 2400, started: AT - 70 * DAY, created: AT - 80 * DAY, finished: AT - 2 * DAY };
const days = (project: string, list: [ago: number, stitches: number][]) => list.map(([ago, stitches]) => ({ id: `progress:${project.slice(8)}:${day(ago)}`, project, day: day(ago), stitches }));

async function account(context: BrowserContext) {
  const server = new SyncServer();
  seed(server, "project", [stitching, finished]);
  seed(server, "progress", [...days(stitching.id, [[5, 900], [4, 600], [3, 1200], [2, 400], [1, 800]]), ...days(finished.id, [[70, 700], [69, 300], [68, 900], [2, 500]])]);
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
      await page.emulateMedia({ colorScheme: scheme });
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
