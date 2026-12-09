import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { test, type Browser, type BrowserContext, type Page, type Route } from "@playwright/test";
import { ACCOUNT, EDITOR_PATTERN, summary, answer, patternDoc, patternHeaderOf, patternName, preview } from "./account";

/*
 * How fast pages open (audit b68 §19.1): a production build, Chrome, CPU 4× slower, network "slow 4G". The account's
 * answers come from a large fixture account (`account.ts`) through `page.route`, each held as long as the network
 * would take plus a set server delay — no database, the same every run. Run like `drawing.perf.ts`:
 * `pnpm build && pnpm start --port 3200`, then `pnpm test:perf load`.
 *
 * Each page is opened cold (a new browser profile: nothing cached) and warm (the same profile, opened again), with the
 * server answering at once and 1.5 s late. Printed: the table of §19.3. Nothing fails yet — this records the baseline;
 * from B68 step B, I12 (a warm open doesn't wait for the server) becomes an assertion here.
 */

const THROTTLE = Number(process.env.PERF_THROTTLE ?? 4);
const RUNS = Number(process.env.PERF_RUNS ?? 5);
/** "Slow 4G", as Lighthouse: 150 ms round trip, 1.6 Mbit/s down, 750 kbit/s up. */
const NET = { latency: 150, down: (1.6e6 / 8), up: (750e3 / 8) };
const SLOW_SERVER = 1500;
const APP_VERSION = (JSON.parse(readFileSync(resolve(process.cwd(), "package.json"), "utf8")) as { version: string }).version;

interface Target {
  name: string;
  path: string;
  /** The page's real content is shown (evaluated in the page each frame). */
  ready: string;
  /** localStorage set before the first load (a view the person picked). */
  prefs?: Record<string, string>;
}

const noBusy = `!document.querySelector("main [aria-busy=true]")`;
const hasText = (t: string) => `document.body.innerText.includes(${JSON.stringify(t)})`;
// the list, not the colour panel beside it (its "in my patterns" waits for the background read below)
const flossReady = `!!document.querySelector("[data-testid=thread-scroll]") && !document.querySelector("[data-testid=thread-scroll] [aria-busy=true]") && /In my stash\\s+[1-9]/.test(document.body.innerText)`;
const TARGETS: Target[] = [
  { name: "Projects", path: "/en/projects", ready: `${noBusy} && ${hasText(patternName(0))}` },
  { name: "A project's page", path: `/en/projects/${ACCOUNT.project[0]!.id.slice("project:".length)}`, ready: `${noBusy} && ${hasText(patternName(0))} && [...document.querySelectorAll("main img[src*='/api/patterns/']")].some((i) => i.complete)` },
  // the stash's own count in the side list: there only once the stash came
  { name: "Floss (stash)", path: "/en/threads", ready: flossReady, prefs: { "xbird.threadsView": "compact" } },
  { name: "Patterns", path: "/en/patterns", ready: `${noBusy} && ${hasText(patternName(0))}` },
  { name: "Ordering", path: "/en/shopping", ready: `${noBusy} && ${hasText(patternName(0))}` },
  { name: "Editor 500×650", path: `/en/editor?open=${EDITOR_PATTERN}`, ready: `(window.__xbird?.doc?.id === ${JSON.stringify(EDITOR_PATTERN)}) && !!document.querySelector("[data-entry]")` },
];

/** Holds an answer as long as the network would take for its size, plus the server's own time. */
const hold = (wire: number, server: number) => new Promise((r) => setTimeout(r, NET.latency + server + (wire / NET.down) * 1000));

/** Pattern documents asked for since the last reset, and their bytes on the wire. */
const docsServed = { n: 0, wire: 0, last: 0 };

async function serveAccount(context: BrowserContext, server: () => number) {
  const json = async (route: Route, v: unknown, headers: Record<string, string> = {}) => {
    const a = answer(v);
    await hold(a.wire, server());
    await route.fulfill({ contentType: "application/json", body: a.body, headers }).catch(() => {});
  };
  await context.route("**/api/**", async (route) => {
    const url = new URL(route.request().url()), path = url.pathname, method = route.request().method();
    if (method !== "GET") return json(route, { ok: true });
    if (path.startsWith("/api/auth/get-session"))
      return json(route, { session: { id: "s", userId: "u", expiresAt: new Date(Date.now() + 864e5).toISOString() }, user: { id: "u", email: "perf@example.com", name: "", emailVerified: true } });
    if (path === "/api/account/access") return json(route, { plan: "pro", admin: false, roles: { design: "use", stitch: "use" } });
    if (path === "/api/usage") return json(route, { patterns: ACCOUNT.patterns.length, maxPatterns: 500, photos: 0, maxPhotos: 2147483648, plan: "pro" });
    if (path === "/api/threads") return json(route, ACCOUNT.threads);
    if (path === "/api/patterns") return json(route, ACCOUNT.patterns);
    // the records engine's pull (B68 step B): the kinds it keeps so far — the stash — as one page from 0, then nothing
    if (path === "/api/sync/pull") {
      const since = Number(url.searchParams.get("since") ?? 0);
      const moved = (["stash", "want", "project", "progress"] as const).flatMap((kind) => (ACCOUNT[kind] as { id: string }[]).map((data) => ({ kind, data })));
      const records = since ? [] : moved.map(({ kind, data }, n) => ({ kind, id: data.id, v: 1, rev: 1, seq: n + 1, data, deleted: false }));
      return json(route, { records, patterns: [], next: since || records.length, more: false });
    }
    const items = path.match(/^\/api\/items\/(\w+)$/);
    if (items) return json(route, (ACCOUNT as Record<string, unknown[]>)[items[1]!] ?? []);
    const pic = path.match(/^\/api\/patterns\/([^/]+)\/preview$/);
    if (pic) {
      const png = preview(decodeURIComponent(pic[1]!));
      await hold(png.length, server());
      return route.fulfill({ contentType: "image/png", body: png }).catch(() => {});
    }
    const header = path.match(/^\/api\/patterns\/([^/]+)\/header$/);
    if (header) {
      const body = patternHeaderOf(decodeURIComponent(header[1]!));
      if (!body) return route.fulfill({ status: 404, body: "" });
      await hold(answer(body).wire, server());
      return route.fulfill({ contentType: "application/json", body }).catch(() => {});
    }
    const doc = path.match(/^\/api\/patterns\/([^/]+)$/);
    if (doc) {
      const body = patternDoc(decodeURIComponent(doc[1]!));
      if (!body) return route.fulfill({ status: 404, body: "" });
      docsServed.n++;
      docsServed.wire += answer(body).wire;
      await hold(answer(body).wire, server());
      docsServed.last = Date.now();
      return route.fulfill({ contentType: "application/json", body, headers: { "x-rev": "3" } }).catch(() => {});
    }
    return json(route, []);
  });
}

/** Past the guide, "What's new" and the tip of the day, as a returning person is; and the page's view. */
async function returning(context: BrowserContext, prefs: Record<string, string> = {}) {
  await context.addInitScript(([version, extra]) => {
    if (localStorage.getItem("perf.set")) return;
    for (const tour of ["guideSeen", "tipSeen.underlay", "tipSeen.reference", "tipSeen.autofill", "tipSeen.autofillReview", "tipSeen.keyEntry", "tipSeen.ownColours", "tipSeen.oxsCheck"]) localStorage.setItem(`xbird.${tour}`, "1");
    localStorage.setItem("xbird.seenVersion", version as string);
    // a stitcher: the stash's pages show the stash
    localStorage.setItem("xbird.mode", "stitch");
    localStorage.setItem("xbird.modes", "both");
    localStorage.setItem("xbird.tips", JSON.stringify({ v: 1, since: "2000-01-01", day: null, off: true, offAt: 0, shown: {}, used: {} }));
    for (const [k, v] of Object.entries(extra as Record<string, string>)) localStorage.setItem(k, v);
    localStorage.setItem("perf.set", "1");
  }, [APP_VERSION, prefs] as const);
}

/** Watches one load: first paint, the moment `ready` holds (after the frame that shows it), long tasks, script bytes. */
async function watch(context: BrowserContext, ready: string) {
  await context.addInitScript((cond) => {
    const w = window as unknown as { __perf: { fcp?: number; content?: number; long: number[]; after: number[] } };
    w.__perf = { long: [], after: [] };
    const check = new Function(`try { return !!(${cond}); } catch { return false; }`) as () => boolean;
    new PerformanceObserver((l) => l.getEntries().forEach((e) => { if (e.name === "first-contentful-paint") w.__perf.fcp = e.startTime; })).observe({ type: "paint", buffered: true });
    new PerformanceObserver((l) => l.getEntries().forEach((e) => (w.__perf.content === undefined ? w.__perf.long : w.__perf.after).push(e.duration))).observe({ type: "longtask", buffered: true });
    const tick = () => {
      if (w.__perf.content !== undefined) return;
      if (document.body && check()) requestAnimationFrame(() => { w.__perf.content ??= performance.now(); });
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }, ready);
}

interface Load { fcp: number; content: number; longTasks: number; longMs: number; jsKb: number }

async function load(page: Page, path: string): Promise<Load> {
  await page.goto(path, { waitUntil: "commit" });
  await page.waitForFunction(() => (window as unknown as { __perf?: { content?: number } }).__perf?.content !== undefined, null, { timeout: 60_000, polling: 100 }).catch(async (e: Error) => {
    // say what the page showed instead, to fix its `ready`
    const seen = await page.evaluate(() => ({ busy: [...document.querySelectorAll("[aria-busy=true]")].map((b) => b.className || b.tagName), text: document.body.innerText.slice(0, 400) })).catch(() => null);
    throw new Error(`${e.message}\n${JSON.stringify(seen)}`);
  });
  return page.evaluate(() => {
    const p = (window as unknown as { __perf: { fcp?: number; content: number; long: number[] } }).__perf;
    const js = performance.getEntriesByType("resource").filter((e) => (e as PerformanceResourceTiming).initiatorType === "script" || e.name.endsWith(".js"))
      .reduce((a, e) => a + (e as PerformanceResourceTiming).encodedBodySize, 0);
    return { fcp: Math.round(p.fcp ?? 0), content: Math.round(p.content), longTasks: p.long.length, longMs: Math.round(p.long.reduce((a, b) => a + b, 0)), jsKb: Math.round(js / 1024) };
  });
}

/** One run: a new profile, opened cold then warm, the server answering `server` ms late. */
async function run(browser: Browser, t: Target, server: number): Promise<{ cold: Load; warm: Load }> {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  try {
    await serveAccount(context, () => server);
    await returning(context, t.prefs);
    await watch(context, t.ready);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: NET.latency, downloadThroughput: NET.down, uploadThroughput: NET.up });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    const cold = await load(page, t.path);
    // PERF_SHOTS=<dir>: what "content" looked like, to check each page's `ready`
    if (process.env.PERF_SHOTS) await page.screenshot({ path: resolve(process.env.PERF_SHOTS, `${t.name.replace(/\W+/g, "-")}-${server}.png`) });
    // what the page does once shown (saving a copy, warming) settles before the second open, as between two visits
    await page.waitForTimeout(1500);
    const warm = await load(page, t.path);
    return { cold, warm };
  } finally {
    await context.close();
  }
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[xs.length >> 1]!;
const med = (ls: Load[]): Load => ({ fcp: median(ls.map((l) => l.fcp)), content: median(ls.map((l) => l.content)), longTasks: median(ls.map((l) => l.longTasks)), longMs: median(ls.map((l) => l.longMs)), jsKb: median(ls.map((l) => l.jsKb)) });

test.setTimeout(600_000);

const rows: string[] = [];
test.beforeAll(() => console.log(`account: ${JSON.stringify(summary())}\nCPU ${THROTTLE}× slower, ${RUNS} runs, network ${NET.latency} ms / ${(NET.down * 8 / 1e6).toFixed(1)} Mbit/s`));

for (const t of TARGETS)
  test(`${t.name}: how fast it opens`, async ({ browser }) => {
    const fast = { cold: [] as Load[], warm: [] as Load[] }, slow = { cold: [] as Load[], warm: [] as Load[] };
    for (let i = 0; i < RUNS; i++) {
      const a = await run(browser, t, 0), b = await run(browser, t, SLOW_SERVER);
      fast.cold.push(a.cold); fast.warm.push(a.warm); slow.cold.push(b.cold); slow.warm.push(b.warm);
    }
    const r = { cold0: med(fast.cold), cold15: med(slow.cold), warm0: med(fast.warm), warm15: med(slow.warm) };
    const row = `| ${t.name} | ${r.cold0.jsKb} | ${r.cold0.fcp} | ${r.cold0.content} / ${r.cold15.content} | ${r.warm0.content} / ${r.warm15.content} | ${r.cold0.longTasks} · ${r.cold0.longMs} ms |`;
    rows.push(row);
    console.log(JSON.stringify({ page: t.name, ...r }));
    test.info().annotations.push({ type: "perf", description: JSON.stringify(r) });
  });

/*
 * After a page is shown, the frame reads which patterns use each colour (`useWarmAccount` → `colourUses`): every
 * pattern document of the account, downloaded and parsed, once per tab. Measured once: cold, the server answering at
 * once — how many documents, their bytes, how long it goes on, and the main thread's long tasks meanwhile.
 */
test("Background after opening: every pattern read for colour uses", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 1600, height: 900 } });
  try {
    await serveAccount(context, () => 0);
    await returning(context);
    await watch(context, flossReady);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: NET.latency, downloadThroughput: NET.down, uploadThroughput: NET.up });
    await cdp.send("Emulation.setCPUThrottlingRate", { rate: THROTTLE });
    Object.assign(docsServed, { n: 0, wire: 0, last: 0 });
    await load(page, "/en/threads");
    const shown = Date.now();
    // until no document has been asked for in 5 s (or 3 minutes)
    while (Date.now() - shown < 180_000 && (docsServed.last === 0 ? Date.now() - shown < 15_000 : Date.now() - docsServed.last < 5_000)) await page.waitForTimeout(500);
    const after = await page.evaluate(() => (window as unknown as { __perf: { after: number[] } }).__perf.after);
    const r = { docs: docsServed.n, mbGz: Math.round(docsServed.wire / 1e5) / 10, seconds: docsServed.last ? Math.round((docsServed.last - shown) / 100) / 10 : 0, longTasks: after.length, longMs: Math.round(after.reduce((a, b) => a + b, 0)) };
    console.log(JSON.stringify({ background: "colourUses", ...r }));
    rows.push(`| (background) colour uses, after Floss | — | — | ${r.docs} documents · ${r.mbGz} MB gz · ${r.seconds} s | — | ${r.longTasks} · ${r.longMs} ms |`);
    test.info().annotations.push({ type: "perf", description: JSON.stringify(r) });
  } finally {
    await context.close();
  }
});

test.afterAll(() => {
  console.log(["", "| Page | JS (KB gz) | first paint | content cold 0 / 1.5 s | content warm 0 / 1.5 s | long tasks (cold) |", "|---|---|---|---|---|---|", ...rows].join("\n"));
});
