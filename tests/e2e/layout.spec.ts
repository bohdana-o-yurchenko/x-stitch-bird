// B65: the layout never shifts — every page while it loads (signed out, and signed in with the account's answers
// slowed down so the loading state shows), and the things that open over a page. Cumulative layout shift must be 0
// (≤ 0.01 is allowed only for a font swap).
import { expect, test, type Page } from "@playwright/test";
import { openEditor } from "./helpers";
import { pullPage } from "./account";

const MAX = 0.01;
// a laptop's window as the layout was measured; the phone and tablet projects bring their own screens (mobile plan 2.9)
test.beforeEach(async ({ page }, info) => {
  if (info.project.name === "desktop") await page.setViewportSize({ width: 1360, height: 860 });
});

async function watchShifts(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { __cls: number; __shifts: string[]; __head: string[] };
    w.__cls = 0;
    w.__shifts = [];
    w.__head = [];
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as (PerformanceEntry & { value: number; hadRecentInput: boolean; sources: { node?: Node }[] })[]) {
        if (e.hadRecentInput) continue;
        w.__cls += e.value;
        for (const s of e.sources) {
          const line = `${e.value.toFixed(3)} ${(s.node as HTMLElement | undefined)?.className ?? "?"} «${(s.node?.textContent ?? "").slice(0, 40)}»`;
          w.__shifts.push(line);
          // a list's head: nothing in it may move at all, however small
          const el = s.node instanceof Element ? s.node : s.node?.parentElement;
          if (el?.closest("[data-list-head]")) w.__head.push(line);
        }
      }
    }).observe({ type: "layout-shift", buffered: true });
  });
}
const shifts = (page: Page) => page.evaluate(() => {
  const w = window as unknown as { __cls: number; __shifts: string[]; __head: string[] };
  return { cls: w.__cls, list: w.__shifts, head: w.__head };
});

/** Signed in, as the server would say — every answer of the account a little late. */
async function signedIn(page: Page) {
  const later = <T,>(body: T) => new Promise<{ json: T }>((r) => setTimeout(() => r({ json: body }), 600));
  await page.route("**/api/**", async (r) => r.fulfill(await later([])));
  await page.route("**/api/auth/get-session*", (r) => r.fulfill({ json: { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "e2e@example.com", name: "", emailVerified: true } } }));
  await page.route("**/api/account/access", async (r) => r.fulfill(await later({ plan: "pro", admin: true, roles: { design: "use", stitch: "use" } })));
  await page.route("**/api/usage", async (r) => r.fulfill(await later({ patterns: 3, maxPatterns: 500, photos: 1048576, maxPhotos: 2147483648, plan: "pro" })));
  await page.route("**/api/stats*", async (r) => r.fulfill(await later([])));
  // the records engine's pull (B68), as late as the rest
  await page.route("**/api/sync/pull*", async (r) => r.fulfill(await later({ records: [], patterns: [], next: 0, more: false })));
}

async function settle(page: Page) {
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(800);
}

for (const path of ["/en", "/en/start", "/en/editor", "/en/stitches", "/en/help", "/en/check", "/en/nothing-here"])
  test(`signed out, ${path} doesn't shift while it loads`, async ({ page }) => {
    await watchShifts(page);
    await page.goto(path);
    await settle(page);
    const r = await shifts(page);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

// the landing's first screen has its size before the first paint, however wide the window
for (const [width, height] of [[1920, 1080], [1280, 590], [720, 900], [390, 844]] as const)
  test(`the landing at ${width} × ${height} doesn't shift while it loads`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "sizes of its own");
    await page.setViewportSize({ width, height });
    await watchShifts(page);
    await page.goto("/uk");
    await settle(page);
    const r = await shifts(page);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

for (const path of ["/en/patterns", "/en/threads", "/en/beads", "/en/fabrics", "/en/projects", "/en/projects/stats", "/en/projects/stats/2026-01", "/en/account", "/en/receive", "/en/stats", "/en/access", "/en/editor"])
  test(`signed in, ${path} doesn't shift while it loads`, async ({ page }) => {
    await watchShifts(page);
    await signedIn(page);
    await page.goto(path);
    await settle(page);
    // really the page, not the sign-in notice
    await expect(page.getByTestId("sign-in-required")).toHaveCount(0);
    await expect(page.getByText("Sign in to see this page")).toHaveCount(0);
    const r = await shifts(page);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

test("signed in, /en/account in a narrow window (the panel on top) doesn't shift while it loads", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "phones and tablets have screens of their own");
  await page.setViewportSize({ width: 720, height: 900 });
  await watchShifts(page);
  await signedIn(page);
  await page.goto("/en/account");
  await settle(page);
  await expect(page.getByTestId("account-panel")).toBeVisible();
  await expect(page.getByTestId("account-space")).toBeVisible();
  const r = await shifts(page);
  expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
});

// with something in the lists, so their heads show: nothing in a head moves while the list, the storage and the
// account come in (search and the order are there from the first paint; the storage comes in beside them)
const day = Date.parse("2026-11-01");
const designs = [1, 2, 3].map((i) => ({ id: `p${i}`, name: `Design ${i}`, w: 40, h: 40, updatedAt: day + i, designer: "Studio" }));
const projects = [1, 2, 3].map((i) => ({ id: `project:x${i}`, name: `Project ${i}`, status: i === 1 ? "active" : "wish", fabric: { from: "kit" }, sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, needs: null, created: day + i }));
// (three panels; the right one in a row over the list; the left one a strip over it all)
for (const path of ["/en/patterns", "/en/projects"]) for (const width of [1440, 1100, 800])
  test(`signed in, ${path} at ${width}: nothing in the list's head moves`, async ({ page }, info) => {
    test.skip(width !== 1440 && info.project.name !== "desktop", "a touch screen has its own size");
    if (info.project.name === "desktop") await page.setViewportSize({ width, height: 860 });
    // Patterns is only on a laptop: a phone or tablet says so instead (mobile plan 2.2)
    test.skip(path === "/en/patterns" && info.project.name !== "desktop", "laptop only");
    await watchShifts(page);
    await signedIn(page);
    const later = <T,>(body: T) => new Promise<{ json: T }>((r) => setTimeout(() => r({ json: body }), 900));
    await page.route("**/api/patterns", async (r) => r.fulfill(await later(designs)));
    // nearly full (over 75 %): only then the storage is in the bar, and it comes in without moving anything
    await page.route("**/api/usage", async (r) => r.fulfill(await later({ patterns: 3, maxPatterns: 500, photos: 1717986918, maxPhotos: 2147483648, plan: "pro" })));
    const pull = pullPage({ project: projects });
    await page.route("**/api/sync/pull*", async (r) => r.fulfill(await later(pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)))));
    await page.goto(path);
    await settle(page);
    // a phone or tablet has no list head: its Projects screen starts with the search (mobile plan 3.2)
    if (info.project.name === "desktop") {
      await expect(page.locator("[data-list-head]")).toBeVisible();
      // in a narrow bar there is no room for it
      if (width > 919) await expect(page.getByTestId("home-usage")).toHaveAccessibleName(/80%/);
    } else await expect(page.getByTestId("projects-search")).toBeVisible();
    const r = await shifts(page);
    expect(r.head, r.head.join("\n")).toEqual([]);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

// My stats with days logged: the panel and the title are there at once; a month, a year and all time (step 4b.6)
for (const period of ["2026-11", "2026", "all"]) for (const width of [1440, 800])
  test(`signed in, My stats ${period} at ${width} with crosses doesn't shift while it loads`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "phones and tablets have screens of their own");
    await page.setViewportSize({ width, height: 900 });
    await watchShifts(page);
    await signedIn(page);
    const later = <T,>(body: T) => new Promise<{ json: T }>((r) => setTimeout(() => r({ json: body }), 900));
    const pull = pullPage({ project: [...projects, { ...projects[1]!, id: "project:x9", status: "done", stitches: 900, started: day, finished: Date.parse("2026-11-20") }],
      progress: ["2026-11-07", "2026-11-08", "2026-11-19"].map((d, i) => ({ id: `progress:x1:${d}`, project: "project:x1", day: d, stitches: 100 + i * 40 })) });
    await page.route("**/api/sync/pull*", async (r) => r.fulfill(await later(pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)))));
    await page.goto(`/en/projects/stats/${period}`);
    await expect(page.getByTestId("stats-panel")).toBeVisible();
    await expect(page.getByTestId("stats-graph")).toBeVisible();
    await settle(page);
    const r = await shifts(page);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

// premobile P3: a project's page with a base for it alone and a checklist — the "To get" rows have their places from the first paint
test("signed in, a project with a base of its own and a checklist doesn't shift while it loads", async ({ page }) => {
  await watchShifts(page);
  await signedIn(page);
  const later = <T,>(body: T) => new Promise<{ json: T }>((r) => setTimeout(() => r({ json: body }), 900));
  const project = {
    id: "project:lay00001", name: "Wooden heart", status: "planned", sources: { floss: "kit", beads: "kit" }, overrides: {}, extra: {}, created: day,
    fabric: { from: "own", base: "wood", count: 16, label: "heart blank 15 × 15 cm", state: "ordered" },
    checklist: [{ id: "chk:aaaaaaaa", text: "frame 20 × 25" }, { id: "chk:bbbbbbbb", text: "charm ×2", ordered: true }, { id: "chk:cccccccc", text: "ribbon", done: true }],
    needs: { threads: [{ ref: "dmc:310", brand: "DMC", code: "310", name: "Black", hex: "#000000", metres: 20 }], beads: [], fabric: { base: "wood", count: 16, w: 15, h: 15 }, manual: true },
  };
  const pull = pullPage({ project: [project] });
  await page.route("**/api/sync/pull*", async (r) => r.fulfill(await later(pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)))));
  await page.goto("/en/projects/lay00001");
  await settle(page);
  await expect(page.getByTestId("project-extras")).toContainText("frame 20 × 25");
  await expect(page.getByTestId("fabric-state")).toHaveText("Ordered");
  const r = await shifts(page);
  expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
});

// tables redesign: the strip's All / To buy and the folded ready colours move nothing around them
test("signed in, a project's materials: All / To buy and the ready colours don't shift the page", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "phones and tablets have screens of their own");
  await watchShifts(page);
  await signedIn(page);
  const th = (code: string, metres: number) => ({ ref: `dmc:${code}`, brand: "DMC", code, name: code, hex: "#000000", metres });
  const project = {
    id: "project:lay00002", name: "Owl", status: "planned", sources: { floss: "stash", beads: "stash" }, overrides: {}, extra: {}, created: day, fabric: { from: "kit" },
    needs: { threads: [th("310", 20), th("321", 8)], beads: [], fabric: { base: "fabric", count: 14, w: 30, h: 30 }, manual: true },
  };
  const pull = pullPage({ project: [project], stash: [{ id: "stash:dmc:321", what: "thread", ref: "dmc:321", skeins: 2, metres: 0 }] });
  await page.route("**/api/sync/pull*", (r) => r.fulfill({ json: pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)) }));
  await page.goto("/en/projects/lay00002");
  await settle(page);
  const strip = page.getByTestId("readiness");
  const at = await strip.boundingBox();
  await page.getByTestId("project-floss").getByRole("button", { name: /ready colour/ }).click();
  await expect(page.getByTestId("project-floss").locator("li[data-row]")).toHaveCount(2);
  await page.getByTestId("filter-buy").click();
  await expect(page.getByTestId("together")).toBeVisible();
  await page.getByTestId("filter-all").click();
  await expect(page.getByTestId("project-floss").getByRole("button", { name: /ready colour/ })).toBeVisible();
  expect(await strip.boundingBox()).toEqual(at);
  const r = await shifts(page);
  expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
});

test("a menu and a dialog open and close over the page without moving it", async ({ page }, info) => {
  test.skip(info.project.name !== "desktop", "the editor is laptop only");
  await watchShifts(page);
  await openEditor(page);
  await settle(page);
  const before = (await shifts(page)).cls;
  await page.getByRole("button", { name: "Design" }).first().click();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "+ Add", exact: true }).first().click();
  await page.waitForTimeout(400);
  await page.keyboard.press("Escape");
  await page.waitForTimeout(400);
  const r = await shifts(page);
  expect(r.cls - before, r.list.join("\n")).toBeLessThanOrEqual(MAX);
});

// I10 (B68 §13.2): the sync status keeps its slot in the bar — from the first paint, through every state
test("the sync status's slot doesn't move: guest, loading, synced, offline", async ({ page, context }) => {
  await watchShifts(page);
  await signedIn(page);
  // signed in here last time: the boot mark the bar is drawn from before the session answers
  await page.addInitScript(() => {
    localStorage.setItem("xbird.mode", "stitch");
    localStorage.setItem("xbird.signedIn", "1");
  });
  // where it is in every frame from the first paint on — the server's shell (B69 M5) and the app that takes its place
  await page.addInitScript(() => {
    const seen = ((window as unknown as { slots: Set<string> }).slots = new Set<string>());
    const look = () => {
      const r = document.querySelector("[data-testid=sync-status]")?.getBoundingClientRect();
      // the right edge is where it sits (a word may grow it leftwards, into the bar's spacer)
      if (r?.height) seen.add(`${Math.round(r.right)} ${Math.round(r.top)} ${Math.round(r.height)}`);
      requestAnimationFrame(look);
    };
    look();
  });
  await page.goto("/en/threads");
  await settle(page);
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", /synced|syncing/);
  await context.setOffline(true);
  await expect(page.getByTestId("sync-status")).toHaveAttribute("data-state", "offline");
  await context.setOffline(false);
  const slots = await page.evaluate(() => [...(window as unknown as { slots: Set<string> }).slots]);
  expect(slots, slots.join(" | ")).toHaveLength(1);
  // nothing in the bar moved for it
  const moved = (await shifts(page)).list.filter((l) => /_slot|barStorage|sections/.test(l) && !l.startsWith("0.000"));
  expect(moved).toEqual([]);
});

// B69 M5: the server draws the bar and a page's shape — seen before any script runs, the same for every address
test("an app page paints before its scripts run: the bar and a skeleton, one document for every address", async ({ browser, request }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  for (const path of ["/en/projects", "/en/threads", "/uk/patterns"]) {
    await page.goto(path);
    await expect(page.getByTestId("pages-bar")).toBeVisible();
    await expect(page.getByTestId("app-shell").locator("main")).toBeVisible();
  }
  await context.close();
  // nothing of the address in it: only the title differs (the installed app saves one for all)
  const body = async (path: string) => {
    const html = await (await request.get(path)).text();
    return /<body[^>]*>([\s\S]*?)<script/.exec(html)![1]!.replace(/_[A-Za-z]+_[0-9A-Za-z_]+_/g, "");
  };
  expect(await body("/en/threads")).toBe(await body("/en/projects"));
});

// tables redesign: the Stash and Ordering views wait in their places while the stash, projects and list come
for (const view of ["compact", "shopping"])
  test(`signed in, stitching, Floss in the ${view} view doesn't shift while it loads`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "laptop only");
    await watchShifts(page);
    await page.addInitScript((v) => {
      localStorage.setItem("xbird.mode", "stitch");
      localStorage.setItem("xbird.threadsView", v);
    }, view);
    await signedIn(page);
    const later = <T,>(body: T) => new Promise<{ json: T }>((r) => setTimeout(() => r({ json: body }), 900));
    const stash = [{ id: "stash:dmc:310", what: "thread", ref: "dmc:310", skeins: 1, metres: 2, ordered: { skeins: 2 } }];
    const want = [{ id: "want:dmc:321", what: "thread", ref: "dmc:321", unit: "skeins", n: 1, at: day }];
    const pull = pullPage({ stash, want });
    await page.route("**/api/sync/pull*", async (r) => r.fulfill(await later(pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)))));
    await page.goto("/en/threads");
    await settle(page);
    await expect(page.getByTestId(view === "compact" ? "manager-row" : "order-row").first()).toBeVisible();
    const r = await shifts(page);
    expect(r.head, r.head.join("\n")).toEqual([]);
    expect(r.cls, r.list.join("\n")).toBeLessThanOrEqual(MAX);
  });

// one frame for the bar and every page (redesign 4b, G1): to the window's edges with its margins, at most 2560 wide, then all of it in the middle
for (const width of [1920, 3000])
  test(`at ${width}: the bar and every page stand on the same lines`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop", "a laptop's pages");
    test.slow(); // ten pages
    await page.setViewportSize({ width, height: 1000 });
    await signedIn(page);
    const pull = pullPage({ project: projects });
    await page.route("**/api/sync/pull*", async (r) => r.fulfill({ json: pull(Number(new URL(r.request().url()).searchParams.get("since") ?? 0)) }));
    await page.route("**/api/patterns", (r) => r.fulfill({ json: designs }));
    const left = Math.max(0, (width - 2560) / 2), right = width - left;
    for (const path of ["/en/projects", "/en/patterns", "/en/stats", "/en/access", "/en/threads", "/en/projects/x1", "/en/projects/stats", "/en/check", "/en/account", "/en/help"]) {
      await page.goto(path);
      await settle(page);
      const at = await page.evaluate(() => {
        const box = (el: Element | null | undefined) => el?.getBoundingClientRect();
        const bar = document.querySelector("header")!, main = document.querySelector("main")!, frame = document.querySelector("[data-page-scroller] > *")!;
        const words = [...bar.querySelectorAll("a, button")].map((el) => box(el)!).filter((b) => b.width);
        const css = getComputedStyle(main);
        const panels = [...document.querySelectorAll("[data-page-scroller] aside")].map((el) => box(el)!).filter((b) => b.width);
        return {
          logo: Math.min(...words.map((b) => b.left)), last: Math.max(...words.map((b) => b.right)), frame: [box(frame)!.left, box(frame)!.right],
          // where nothing stands at the side, the page's own margins (what only says something stands in the middle)
          own: panels.length || main.querySelector("section[data-kind]") ? null : [box(main)!.left + parseFloat(css.paddingLeft), box(main)!.right - parseFloat(css.paddingRight)],
          panel: panels.length ? Math.min(...panels.map((b) => b.left)) : null,
        };
      });
      const say = `${path} ${JSON.stringify(at)}`;
      expect(at.frame, say).toEqual([left, right]);
      expect(Math.abs(at.logo - (left + 48)), say).toBeLessThanOrEqual(8);
      expect(Math.abs(at.last - (right - 48)), say).toBeLessThanOrEqual(8);
      if (at.own) expect(at.own, say).toEqual([left + 48, right - 48]);
      if (at.panel !== null) expect(at.panel, say).toBe(left);
    }
  });
