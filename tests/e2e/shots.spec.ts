// The install sheet's screenshots (public/screenshots, listed in the manifest): the real mobile screens with sample data.
// Skipped unless asked: `SHOTS=1 pnpm exec playwright test shots --project=desktop`.
import { test } from "@playwright/test";
import { SyncServer } from "../support/syncServer";
import { patternRoutes, seed, signedInAccount } from "./account";

test.skip(!process.env.SHOTS, "only when the screenshots are remade");

const day = (n: number) => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const project = (id: string, name: string, status: string, stitches: number, extra: Record<string, unknown> = {}) => ({ id: `project:${id}`, name, status, fabric: { from: "kit" }, sources: { floss: "stash", beads: "kit" }, overrides: {}, extra: {}, created: 1, stitches, started: Date.now() - 20 * 864e5, ...extra });
const days = (id: string, per: number[]) => per.map((n, i) => ({ id: `progress:${id}:${day(per.length - i)}`, project: `project:${id}`, day: day(per.length - i), stitches: n }));
const needs = { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 20 }, { ref: "dmc:321", brand: "DMC", code: "321", name: "Red", hex: "#C72B3B", metres: 12 }, { ref: "dmc:3846", brand: "DMC", code: "3846", name: "Light Bright Turquoise", hex: "#06E3E6", metres: 8 }], beads: [], fabric: { base: "fabric", count: 14, w: 40, h: 30 } };

async function account(context: import("@playwright/test").BrowserContext) {
  const server = new SyncServer();
  seed(server, "project", [project("storks01", "Storks over the lake", "active", 24000), project("owls0001", "Winter owls", "active", 12600), project("wreath01", "Christmas wreath", "planned", 8100, { needs }), project("sampler1", "Alphabet sampler", "wish", 15400), project("fox00001", "Fox in the snow", "done", 9800, { finished: Date.now() - 5 * 864e5 })]);
  seed(server, "progress", [...days("storks01", [900, 600, 1200, 400, 800, 1100, 700]), ...days("owls0001", [300, 500, 450, 600])]);
  seed(server, "stash", [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 3, metres: 0 }, { id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 1, metres: 0 }]);
  await context.addInitScript(() => localStorage.setItem("xbird.mode", "stitch"));
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
}

const OUT = "public/screenshots";
for (const [name, viewport, path, wait, shot] of [
  ["phone-projects", { width: 412, height: 915 }, "/en/projects", "project-row", "projects"],
  ["phone-stash", { width: 412, height: 915 }, "/en/threads", "thread-list", "stash"],
  ["tablet-projects", { width: 1280, height: 800 }, "/en/projects/storks01", "project-view", "tablet"],
] as const)
  test(`screenshot ${name}`, async ({ browser }) => {
    const context = await browser.newContext({ viewport, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
    await account(context);
    const page = await context.newPage();
    await page.goto(path);
    await page.getByTestId(wait).first().waitFor();
    if (shot === "stash") {
      await page.getByTestId("thread-search").fill("31");
      await page.getByTestId("stash-view").getByRole("radio", { name: "Stash" }).click();
      await page.waitForTimeout(500);
    }
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/${name}.png` });
    await context.close();
  });
