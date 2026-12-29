// The pictures of task A1 of the redesign (Projects), to lay beside the boards S1-projects-web, -web-parts and -web-drag.
// Skipped without REDESIGN_PICTURES=1. They go to docs/redesign-pictures/phase4/A1/ of the main folder; the board's own
// pictures of embroidery are taken from docs/redesign-canvas/_blob there (not in git).
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { account, project, th, type Rec } from "./demoAccount";
import { seed } from "./account";
import { seen } from "./sample";
import { choose } from "./helpers";

test.skip(!process.env.REDESIGN_PICTURES, "pictures are taken by hand");
test.beforeEach(({}, info) => test.skip(info.project.name !== "desktop", "laptop pictures"));

// run from a worktree (.claude/worktrees/<name>) or from the main folder
const MAIN = [resolve(process.cwd(), "../../.."), process.cwd()].find((d) => existsSync(resolve(d, "docs/redesign-canvas"))) ?? process.cwd();
const OUT = resolve(MAIN, "docs/redesign-pictures/phase4/A1");
const BLOBS = resolve(MAIN, "docs/redesign-canvas/_blob");

const BLOB = { storks: "e4f08153d018c93c8e03666c6b579f66", boat: "85e7f8c782fc3997be4c75c7e96af61b", owl: "a036a2c7803ac1e3b5cadcda9f24d0a7", wreath: "8f440c511aa41807b5046bdff4df6574", poppy: "04bba64b427c03cdf1d4832db1d9a31e", fox: "f72d6bfa0e0d2df2406b718b051d6a13", tit: "5d78ce6a781505ed86952b9ba1e5f453" };
const bytes = (k: keyof typeof BLOB) => readFileSync(resolve(BLOBS, BLOB[k]));
const picture = (k: keyof typeof BLOB) => `img:${createHash("sha256").update(bytes(k)).digest("hex").slice(0, 32)}`;

const AT = Date.parse("2026-12-20T10:00:00Z");
const DAY = 864e5;
const day = (n: number) => new Date(AT - n * DAY).toISOString().slice(0, 10);

const LONG = "Дуже довга назва вишивки — лелеки над весняним озером";

let next = 300;
/** `n` colours of its own, so no two projects share the stash. */
const colours = (n: number) => Array.from({ length: n }, () => th(String(next++), "Колір", "#777777", 10));

function data() {
  next = 300;
  const stash: Rec[] = [];
  const have = (refs: { ref: string }[]) => refs.forEach((c) => stash.push({ id: `stash:${c.ref}`, what: "thread", ref: c.ref, skeins: 5, metres: 0 }));
  const make = (id: string, name: string, status: string, o: { maker?: string; pic?: keyof typeof BLOB; stitches?: number; lack?: number; all?: number; coming?: number; starred?: boolean; finished?: number; created?: number }) => {
    const short = colours(o.lack ?? 0), there = colours(o.all ?? 0), way = colours(o.coming ?? 0);
    have(there);
    way.forEach((c) => stash.push({ id: `stash:${c.ref}`, what: "thread", ref: c.ref, skeins: 0, metres: 0, ordered: { skeins: 5 } }));
    const threads = [...short, ...there, ...way];
    return project(id, {
      name, status, created: o.created ?? 1, ...(o.maker ? { maker: o.maker } : {}), ...(o.pic ? { image: picture(o.pic) } : {}), ...(o.stitches ? { stitches: o.stitches } : {}),
      ...(o.starred ? { starred: true } : {}), ...(o.finished ? { finished: o.finished, started: o.finished - 30 * DAY } : {}), fabric: { from: "kit" },
      needs: threads.length ? { threads, beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true } : null,
    });
  };
  const projects = [
    make("proj0001", "Лелеки над озером", "active", { maker: "VDV", pic: "storks", stitches: 4100, lack: 5, all: 3, starred: true, created: 1 }),
    make("proj0002", LONG, "active", { maker: "Dimensions", pic: "boat", stitches: 4100, lack: 5, all: 2, starred: true, created: 2 }),
    make("proj0003", "Волове очко", "active", { maker: "Чарівна Мить", pic: "tit", stitches: 5184, all: 4, starred: true, created: 3 }),
    make("proj0004", "Зимова сова", "active", { maker: "VDV", pic: "owl", stitches: 5000, lack: 2, all: 3, created: 4 }),
    make("proj0005", "Різдвяний вінок", "paused", { maker: "Dimensions", pic: "wreath", stitches: 3000, all: 3 }),
    make("proj0006", "Човен і лелека", "planned", { maker: "VDV", pic: "boat", stitches: 4000, lack: 2, all: 1, coming: 1 }),
    make("proj0007", "Маки", "gathered", { maker: "Чарівна Мить", pic: "poppy", stitches: 2000, all: 3 }),
    make("proj0008", "Осінній ліс", "kitting", { maker: "Dimensions", stitches: 6000, lack: 11 }),
    make("proj0009", "Лисиця", "wish", { maker: "VDV", pic: "fox", lack: 7 }),
    make("proj0010", "Синички", "wish", { all: 3 }),
    make("proj0011", "Соняхи", "done", { maker: "Dimensions", stitches: 3000, finished: Date.UTC(2026, 10, 2, 12) }),
    make("proj0012", "Тюльпани", "done", { maker: "VDV", stitches: 2000, finished: Date.UTC(2026, 6, 14, 12) }),
  ];
  const progress = ([["proj0001", 3900], ["proj0003", 3214], ["proj0004", 400], ["proj0005", 1200]] as const).flatMap(([id, total]) =>
    [3, 2, 1].map((n, i) => ({ id: `progress:${id}:${day(n)}`, project: `project:${id}`, day: day(n), stitches: Math.floor(total / 3) + (i ? 0 : total % 3) })));
  return { projects, stash, progress };
}

async function photos(context: BrowserContext) {
  const byId = new Map(Object.keys(BLOB).map((k) => [picture(k as keyof typeof BLOB), bytes(k as keyof typeof BLOB)]));
  await context.route("**/api/pictures/*", (r) => {
    const got = byId.get(decodeURIComponent(new URL(r.request().url()).pathname.split("/").pop()!));
    return got ? r.fulfill({ json: { url: `data:image/png;base64,${got.toString("base64")}` } }) : r.fulfill({ status: 404 });
  });
}

type Look = { look: "937-light" | "550-dark"; shade: "light" | "dark" };
const LOOKS: Look[] = [{ look: "937-light", shade: "light" }, { look: "550-dark", shade: "dark" }];
const WIDTHS = [1440, 1240, 920, 720];

async function open(page: Page, context: BrowserContext, look: Look, o: { projects?: Rec[]; access?: "read"; pull?: "never" | "fail" } = {}) {
  const d = data();
  await page.clock.setFixedTime(AT);
  await seen(context);
  await context.addInitScript((l) => localStorage.setItem("xbird.look", l), look.look);
  const a = await account(context, { projects: o.projects ?? d.projects, stash: d.stash });
  seed(a.server, "progress", d.progress);
  await photos(context);
  // the account's records never come (waiting), or are refused (the error)
  if (o.pull) await context.route("**/api/sync/pull*", (r) => (o.pull === "fail" ? r.fulfill({ status: 500, json: {} }) : new Promise(() => {})));
  if (o.access) await context.route("**/api/account/access", (r) => r.fulfill({ json: { plan: "free", admin: false, roles: { design: "none", stitch: o.access } } }));
  await page.goto("/uk/projects");
  if (o.pull) return void (await expect(page.getByTestId(o.pull === "never" ? "projects-loading" : "projects-page")).toBeVisible());
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "synced");
  await expect(page.getByTestId(o.projects && !o.projects.length ? "projects-empty" : "queue")).toBeVisible();
}

const settle = async (page: Page) => {
  await page.waitForLoadState("networkidle");
  await expect(page.locator("img[src^='data:'], img[src^='blob:']").first()).toBeVisible().catch(() => {});
  // the content's fade in
  await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running"));
  await page.mouse.move(0, 0);
};

const shot = async (page: Page, board: string, look: Look, width: number) => {
  mkdirSync(OUT, { recursive: true });
  await page.screenshot({ path: resolve(OUT, `${board}-${look.shade}-${width}.png`) });
};

for (const look of LOOKS) {
  for (const width of WIDTHS)
    test(`the page, ${look.look}, ${width}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 1455 });
      await open(page, context, look);
      await settle(page);
      await shot(page, "S1-projects-web", look, width);
    });

  test(`the list another way, ${look.look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 1455 });
    await open(page, context, look);
    await choose(page.getByTestId("projects-group-by"), "readiness");
    await settle(page);
    await shot(page, "S1-projects-web-parts-readiness", look, 1440);
    await choose(page.getByTestId("projects-group-by"), "maker");
    await settle(page);
    await shot(page, "S1-projects-web-parts-maker", look, 1440);
    await choose(page.getByTestId("projects-group-by"), "status");
    await page.getByTestId("projects-view-gallery").click();
    await settle(page);
    await shot(page, "S1-projects-web-parts-gallery", look, 1440);
    await page.getByTestId("projects-search").fill("сніг");
    await settle(page);
    await shot(page, "S1-projects-web-parts-none", look, 1440);
  });

  test(`menus and dialogs, ${look.look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, context, look);
    await settle(page);
    const list = page.getByTestId("queue");
    const more = (name: string) => list.getByRole("button", { name: `Ще для «${name}»` });
    await more("Зимова сова").click();
    await settle(page);
    await shot(page, "S1-projects-web-parts-menu", look, 1440);
    await page.getByRole("menuitem", { name: "У фокус" }).click();
    await settle(page);
    await shot(page, "S1-projects-web-parts-focus-full", look, 1440);
    await page.keyboard.press("Escape");
    await more("Зимова сова").click();
    await page.getByRole("menuitem", { name: /^Видалити/ }).click();
    await settle(page);
    await shot(page, "S1-projects-web-parts-delete", look, 1440);
    await page.keyboard.press("Escape");
    await page.getByTestId("log-open").first().click();
    await settle(page);
    await shot(page, "S1-projects-web-parts-log", look, 1440);
  });

  test(`empty, read-only, ${look.look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await open(page, context, look, { projects: [] });
    await settle(page);
    await shot(page, "S1-projects-web-parts-empty", look, 1440);
  });

  test(`read only, ${look.look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await open(page, context, look, { access: "read" });
    await settle(page);
    await shot(page, "S1-projects-web-parts-read-only", look, 1440);
  });

  test(`waiting and the error, ${look.look}`, async ({ page, context }) => {
    await page.setViewportSize({ width: 1440, height: 700 });
    await open(page, context, look, { pull: "never" });
    // the spinner comes a second late
    await expect(page.getByTestId("projects-loading").locator("span").first()).toHaveCSS("opacity", "1");
    await shot(page, "S1-projects-web-parts-waiting", look, 1440);
    await context.unroute("**/api/sync/pull*");
    await context.route("**/api/sync/pull*", (r) => r.fulfill({ status: 500, json: {} }));
    await page.reload();
    await expect(page.getByRole("button", { name: "Спробувати ще раз" })).toBeVisible();
    await settle(page);
    await shot(page, "S1-projects-web-parts-error", look, 1440);
  });

  for (const width of [1440, 920])
    test(`a project dragged, ${look.look}, ${width}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 760 });
      await open(page, context, look);
      await settle(page);
      const row = page.getByTestId("queue").getByRole("link", { name: "Відкрити «Човен і лелека»" });
      await row.scrollIntoViewIfNeeded();
      const from = (await row.boundingBox())!;
      await page.mouse.move(from.x + 20, from.y + 8);
      await page.mouse.down();
      await page.mouse.move(from.x + 30, from.y + 30, { steps: 4 });
      await expect(page.getByTestId("queue")).toHaveAttribute("data-names", "hold");
      const to = (await page.getByTestId("queue").getByRole("heading", { name: /^Хочу вишити/ }).boundingBox())!;
      await page.mouse.move(to.x + 30, to.y + to.height / 2, { steps: 10 });
      await page.mouse.move(to.x + 34, to.y + to.height / 2, { steps: 2 });
      await page.waitForTimeout(250); // the tint's fade: nothing to wait on while the button is down
      await shot(page, "S1-projects-web-drag", look, width);
      await page.mouse.up();
    });
}
