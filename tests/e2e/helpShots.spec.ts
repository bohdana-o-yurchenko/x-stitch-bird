// The help’s screenshots of the stitching and sync pages (public/help/<locale>/<id>.png; the editor's are scripts/help-shots.mjs):
// the real pages over a sample account answered in the test (no database), each cropped to the place it shows.
// Skipped unless asked: `HELP_SHOTS=1 pnpm exec playwright test helpShots --project=desktop`
// (against a running dev server: `PW_BASE=http://localhost:3000`). `HELP_SHOTS=explore` saves whole pages instead.
import { mkdirSync, readFileSync } from "node:fs";
import { expect, test, type BrowserContext, type Locator, type Page } from "@playwright/test";
import { serializePattern } from "../../src/core/formats/json/serialize";
import { parsePattern } from "../../src/core/formats/json/parse";
import { ALL_SYMBOLS } from "../../src/core/symbols/symbols";
import { SyncServer } from "../support/syncServer";
import { asInstalled, patternRoutes, seed, signedInAccount } from "./account";
import { fixture } from "./helpers";

test.skip(!process.env.HELP_SHOTS, "only when the help's screenshots are remade");
test.use({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, ...(process.env.PW_BASE ? { baseURL: process.env.PW_BASE } : {}) });

const EXPLORE = process.env.HELP_SHOTS === "explore";
const DAY = 864e5;
const day = (n: number) => new Date(Date.now() - n * DAY).toISOString().slice(0, 10);

const { pattern } = parsePattern(JSON.parse(readFileSync(fixture("1.json"), "utf8")), ALL_SYMBOLS);

type Rec = { id: string } & Record<string, unknown>;
const project = (id: string, name: string, status: string, o: Record<string, unknown> = {}): Rec => ({
  id: `project:${id}`, name, status, fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: Date.now() - 60 * DAY, ...o,
});
const days = (id: string, per: number[]) =>
  per.map((n, i) => ({ id: `progress:${id}:${day(per.length - i)}`, project: `project:${id}`, day: day(per.length - i), stitches: n }));
const thread = (code: string, skeins: number, metres = 0, o: Record<string, unknown> = {}): Rec => ({ id: `stash:dmc:${code}`, what: "thread", ref: `dmc:${code}`, skeins, metres, ...o });

async function account(context: BrowserContext, lang: string, mode = "stitch", server = new SyncServer()) {
  const name = lang === "uk" ? "Лелека" : "Stork";
  server.savePattern({ ...serializePattern(pattern), id: "bird", name });
  const n = (en: string, uk: string) => (lang === "uk" ? uk : en);
  seed(server, "project", [
    project("bird0001", name, "planned", { patternId: "bird", sources: { floss: "stash", beads: "stash" }, fabric: { from: "stash" }, maker: n("Bohdana", "Богдана"), rank: 1 }),
    project("storks01", n("Storks over the lake", "Лелеки над озером"), "active", { stitches: 41000, maker: "VDV", starred: true, started: Date.now() - 40 * DAY,
      checklist: [{ id: "chk:frame001", text: n("Frame 30 × 40", "Рамка 30 × 40"), got: false }] }),
    project("owls0001", n("Winter owls", "Зимові сови"), "active", { stitches: 18600, maker: "Dimensions", started: Date.now() - 20 * DAY }),
    project("wreath01", n("Christmas wreath", "Різдвяний вінок"), "kitting", { stitches: 8100, maker: n("Bohdana", "Богдана"), rank: 2 }),
    project("sampler1", n("Alphabet sampler", "Абетка-семплер"), "wish", { stitches: 15400, maker: "Lanarte" }),
    project("fox00001", n("Fox in the snow", "Лис у снігу"), "done", { stitches: 9800, maker: "VDV", started: Date.now() - 120 * DAY, finished: Date.now() - 5 * DAY }),
  ]);
  const per = [900, 600, 1200, 0, 400, 800, 1100, 700, 950, 300, 1250, 640, 0, 880, 760, 1020, 500, 930, 610, 1150];
  seed(server, "progress", [...days("storks01", per.filter(Boolean)), ...days("owls0001", [300, 500, 450, 600, 380, 520]),
    // finished over the months before, so My stats has more than one bar
    ...[118, 104, 90, 76, 62, 48, 34, 20].map((n) => ({ id: `progress:fox00001:${day(n)}`, project: "project:fox00001", day: day(n), stitches: 1225 }))]);
  seed(server, "stash", [
    thread("310", 3), thread("333", 1), thread("340", 0, 4), thread("718", 2), thread("721", 1, 2.5), thread("725", 0, 0, { ordered: { skeins: 2 } }),
    thread("726", 1), thread("783", 2), thread("321", 4), thread("3865", 1, 3),
    { id: "stash:fabric1", what: "fabric", ref: "fabric:zweigart-3706/101", w: 50, h: 70 },
    { id: "stash:fabric2", what: "fabric", ref: "fabric:zweigart-3835/101", w: 35, h: 50 },
    { id: "stash:bead1", what: "bead", ref: "millhill:00123", packs: 2, loose: 0, scraps: 0 },
  ]);
  seed(server, "want", [{ id: "want:dmc:3846", what: "thread", ref: "dmc:3846", unit: "skeins", n: 1, at: Date.now() - DAY }]);
  seed(server, "note", [{ id: "note:dmc:310", ref: "dmc:310", text: n("In the blue box", "У синій коробці") }]);
  await context.addInitScript(([l, m]) => {
    localStorage.setItem("xbird.mode", m!);
    localStorage.setItem("NEXT_LOCALE", l!);
  }, [lang, mode]);
  await signedInAccount(context, { server });
  await patternRoutes(context, server);
  return server;
}

/** A second device of the account, as the sync panel lists it. */
function otherDevice(server: SyncServer) {
  const any = server as SyncServer & { devices?: Record<string, string>; seen?: Record<string, { at: number; pending: number }> };
  (any.devices ??= {})["help-phone"] = "iPhone · Safari";
  (any.seen ??= {})["help-phone"] = { at: Date.now() - 3 * 3600e3, pending: 2 };
}

/** DMC 310 opened on the floss page, its stash section showing. */
async function openBlack(page: Page) {
  await page.getByTestId("thread-brands").getByRole("button", { name: /^DMC\b/ }).click();
  await page.getByTestId("thread-search").fill("310");
  await page.getByTestId("thread-list").getByText("310", { exact: true }).first().click();
  await page.getByTestId("stash-section").waitFor();
}

const syncPanel = async (page: Page) => {
  await page.getByTestId("sync-button").click();
  await page.getByTestId("sync-panel").waitFor();
  await page.waitForTimeout(400);
  return page.getByTestId("sync-panel");
};

const settle = (page: Page) => page.waitForTimeout(1200);

/** A shot of the union of `boxes` with a little room around it (as scripts/help-shots.mjs does), the mouse out of the way. */
async function shot(page: Page, lang: string, id: string, boxes: Locator[], o: { pad?: number; maxHeight?: number } = {}) {
  const pad = o.pad ?? 20;
  // the pages' footer sits over the bottom of the window; the dev tools' badge in its corner
  await page.addStyleTag({ content: "footer, [role=contentinfo], nextjs-portal { display: none !important; }" });
  await boxes[0]!.first().scrollIntoViewIfNeeded();
  await page.mouse.move(2, 2);
  await settle(page);
  const bs = await Promise.all(boxes.map(async (b) => (await b.first().boundingBox())!));
  const vp = page.viewportSize()!;
  const x0 = Math.max(0, Math.min(...bs.map((b) => b.x)) - pad), y0 = Math.max(0, Math.min(...bs.map((b) => b.y)) - pad);
  let x1 = Math.min(vp.width, Math.max(...bs.map((b) => b.x + b.width)) + pad), y1 = Math.min(vp.height, Math.max(...bs.map((b) => b.y + b.height)) + pad);
  if (o.maxHeight) y1 = Math.min(y1, y0 + o.maxHeight);
  x1 = Math.max(x1, x0 + 1);
  await page.screenshot({ path: `public/help/${lang}/${id}.png`, clip: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 }, animations: "disabled", caret: "hide" });
}

/** Each shot: where, what to set up, what to crop to. */
const SHOTS: Record<string, { path: string; mode?: string; run: (page: Page) => Promise<[Locator[], { maxHeight?: number; pad?: number }?]> }> = {
  "new-project": { path: "/projects", run: async (page) => {
    await page.getByTestId("project-add").first().click();
    const how = page.getByTestId("new-project-how");
    await how.waitFor();
    return [[page.getByRole("dialog")]];
  } },
  queue: { path: "/projects", run: async (page) => [[page.getByTestId("status-nav"), page.getByTestId("queue")], { maxHeight: 520, pad: 14 }] },
  readiness: { path: "/projects/bird0001", run: async (page) => [[page.getByTestId("readiness"), page.getByTestId("card-floss")], { maxHeight: 620 }] },
  "log-crosses": { path: "/projects/storks01", run: async (page) => [[page.getByTestId("progress-card")]] },
  "stash-where": { path: "/threads", run: async (page) => {
    await page.getByTestId("view-compact").click();
    const mine = page.getByRole("switch", { name: /^(In my stash|У запасах) \d/ });
    await mine.click();
    return [[mine, page.getByTestId("view-compact"), page.getByTestId("thread-scroll")], { maxHeight: 620 }];
  } },
  ordering: { path: "/threads", run: async (page) => {
    await page.getByTestId("view-shopping").click();
    return [[page.getByTestId("ordering")]];
  } },
  "stats-where": { path: "/projects/stats", run: async (page) => {
    const main = page.locator("main").first();
    return [[main], { maxHeight: 465 }];
  } },
  // offline and sync (help page "offline")
  installed: { path: "/threads", run: async (page) => {
    await syncPanel(page);
    return [[page.getByTestId("device-section")]];
  } },
  sync: { path: "/threads", run: async (page) => [[page.getByTestId("sync-button"), await syncPanel(page)]] },
  offline: { path: "/threads", run: async (page) => {
    await openBlack(page);
    await page.context().setOffline(true);
    await page.evaluate(() => window.dispatchEvent(new Event("offline")));
    await page.waitForTimeout(500);
    await page.getByTestId("stash-section").getByTestId("add-skein").click();
    await page.getByTestId("sync-word").waitFor();
    await page.waitForTimeout(800);
    const panel = await syncPanel(page);
    return [[page.getByTestId("sync-button"), panel.getByTestId("sync-waiting")], { pad: 10 }];
  } },
  "fabric-catalogue": { path: "/fabrics", mode: "design", run: async (page) => {
    await page.getByRole("searchbox").first().fill("lugana");
    await page.waitForTimeout(800);
    await page.getByRole("button", { name: /^Zweigart 101$/ }).first().click();
    return [[page.getByTestId("fabric-panel")], { maxHeight: 460 }];
  } },
};

const PAGES: [string, string][] = [
  ["projects", "/projects"],
  ["project-planned", "/projects/bird0001"],
  ["project-active", "/projects/storks01"],
  ["project-kitting", "/projects/wreath01"],
  ["threads", "/threads"],
  ["fabrics", "/fabrics"],
  ["beads", "/beads"],
  ["stats", "/projects/stats"],
];

for (const lang of ["en", "uk"]) {
  if (!EXPLORE)
    for (const [id, { path, mode, run }] of Object.entries(SHOTS))
      test(`help shot ${lang}/${id}`, async ({ browser }) => {
        test.setTimeout(120_000);
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
        const server = new SyncServer();
        if (id === "sync") otherDevice(server);
        await account(context, lang, mode, server);
        const page = await context.newPage();
        await page.goto(`/${lang}${path}`);
        await page.waitForTimeout(3000);
        const [boxes, o] = await run(page);
        await shot(page, lang, id, boxes, o);
        await context.close();
      });
  if (!EXPLORE)
    test(`help shot ${lang}/conflicts`, async ({ browser }) => {
      // two devices change the same skein, the second offline: back online it keeps its own and says so
      test.setTimeout(120_000);
      const server = new SyncServer();
      const devices = await Promise.all([1, 2].map(async () => {
        const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });
        await asInstalled(context);
        await context.addInitScript(() => localStorage.setItem("xbird.threadsView", "compact"));
        await account(context, lang, "stitch", server);
        const page = await context.newPage();
        await page.goto(`/${lang}/threads`);
        await page.getByTestId("thread-search").fill("310");
        await page.locator("[data-colour='dmc:310'] [data-testid=row-amount]").first().waitFor();
        await page.waitForTimeout(2000);
        return { context, page };
      }));
      const [one, two] = devices as [typeof devices[0], typeof devices[0]];
      const type = async (page: Page, v: string) => {
        const field = page.locator("[data-colour='dmc:310'] [data-testid=row-amount]").first();
        await field.focus();
        await page.keyboard.type(v);
        await page.keyboard.press("Enter");
      };
      await two.context.setOffline(true);
      await type(one.page, "4");
      await expect.poll(() => server.items("stash").get("stash:dmc:310")).toMatchObject({ skeins: 4 });
      await type(two.page, "5");
      await two.context.setOffline(false);
      await two.page.evaluate(() => window.dispatchEvent(new Event("online")));
      const toast = two.page.getByTestId("page-toast").filter({ has: two.page.getByRole("button", { name: lang === "uk" ? /^Узяти з / : /^Take the one from / }) });
      await toast.waitFor({ timeout: 15_000 });
      await shot(two.page, lang, "conflicts", [toast]);
      for (const d of devices) await d.context.close();
    });
  if (EXPLORE) {
    test(`explore ${lang}`, async ({ browser }) => {
      test.setTimeout(240_000);
      const dir = process.env.HELP_OUT ?? "/tmp";
      mkdirSync(dir, { recursive: true });
      const context = await browser.newContext({ viewport: { width: 1440, height: 2400 }, deviceScaleFactor: 1 });
      await account(context, lang);
      const page = await context.newPage();
      for (const [name, path] of PAGES) {
        await page.goto(`/${lang}${path}`);
        await page.waitForTimeout(3500);
        await page.screenshot({ path: `${dir}/${lang}-${name}.png`, fullPage: true });
      }
      for (const [what, view] of [["threads", "compact"], ["threads", "shopping"], ["fabrics", "compact"], ["fabrics", "shopping"]]) {
        await page.goto(`/${lang}/${what}`);
        await page.waitForTimeout(2500);
        await page.getByTestId(`view-${view}`).click();
        await page.waitForTimeout(1500);
        await page.screenshot({ path: `${dir}/${lang}-${what}-${view}.png`, fullPage: true });
      }
      await context.close();
    });
  }
}
