import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { INBOX_DB, INBOX_MAX_AGE, INBOX_STORE, type ShareEntry } from "@/core/inbox/inbox";
import { take } from "@/platform/inbox";
import { appShells, CACHE_PREFIX, HELP_CACHE_PREFIX, helpPagesIn, OFFLINE_PAGES, offlinePages, POOL, serviceWorkerScript, tinyServiceWorkerScript, OFFLINE_LOOKS, TRIES, type HelpCopy, type OfflineConfig } from "./serviceWorker";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/*
 * The service worker as shipped (SPEC §15.53): its script runs here in a pretend worker — the browser's caches and
 * the network replaced — and is asked what a browser would ask it.
 */

const ORIGIN = "https://www.x-stitch-bird.app";
const pathOf = (r: string | { url: string }) => new URL(typeof r === "string" ? r : r.url, ORIGIN).pathname;

/** Cache Storage, kept by path (queries are never part of what is saved). */
class Cache {
  files = new Map<string, Response>();
  async put(r: string, res: Response) {
    this.files.set(pathOf(r), res);
  }
  async match(r: string) {
    return this.files.get(pathOf(r))?.clone();
  }
}
class Caches {
  all = new Map<string, Cache>();
  async open(name: string) {
    if (!this.all.has(name)) this.all.set(name, new Cache());
    return this.all.get(name)!;
  }
  async keys() {
    return [...this.all.keys()];
  }
  async delete(name: string) {
    return this.all.delete(name);
  }
  // oldest first, as the browser looks
  async match(r: string) {
    for (const c of this.all.values()) {
      const hit = await c.match(r);
      if (hit) return hit;
    }
  }
}

type Req = { url: string; method?: string; mode?: string };

function worker(config: OfflineConfig | null, caches: Caches, net: { offline: boolean; body?: (path: string) => string; fail?: string; flaky?: Map<string, number> }, tiny?: { help?: HelpCopy; windows?: string[] }) {
  let inFlight = 0;
  const seen = { most: 0 };
  const fetch = vi.fn(async (r: string | Req) => {
    const path = pathOf(r);
    if (net.offline) throw new TypeError("Failed to fetch");
    inFlight++;
    seen.most = Math.max(seen.most, inFlight);
    await Promise.resolve();
    inFlight--;
    // fails this many times more, then answers
    const left = net.flaky?.get(path) ?? 0;
    if (left > 0) {
      net.flaky!.set(path, left - 1);
      throw new TypeError("Failed to fetch");
    }
    return new Response(net.body?.(path) ?? `network ${path}`, { status: path === net.fail ? 500 : 200 });
  });
  const on: Record<string, (e: object) => void> = {};
  /** What the windows were told. */
  const told: { type: string; done: number; total: number; update: boolean; version: string }[] = [];
  const window = { url: `${ORIGIN}/en`, postMessage: (m: (typeof told)[number]) => told.push(m) };
  const windows = tiny?.windows ? tiny.windows.map((p) => ({ ...window, url: ORIGIN + p })) : [window];
  const self = { location: new URL(ORIGIN), addEventListener: (type: string, f: (e: object) => void) => (on[type] = f), skipWaiting: vi.fn(), clients: { claim: vi.fn(async () => {}), matchAll: vi.fn(async () => windows) } };
  new Function("self", "caches", "fetch", config ? serviceWorkerScript(config) : tinyServiceWorkerScript(tiny?.help))(self, caches, fetch);
  const lifecycle = async (type: string) => {
    const waits: Promise<unknown>[] = [];
    on[type]!({ waitUntil: (p: Promise<unknown>) => waits.push(p) });
    await Promise.all(waits);
  };
  return {
    self,
    fetch,
    told,
    seen,
    install: () => lifecycle("install"),
    activate: () => lifecycle("activate"),
    message: (data: unknown, ports: { postMessage: (m: unknown) => void }[] = []) => on.message!({ data, ports }),
    /** A share from Android's share sheet: the worker's answer, a redirect's address (null: let go to the network). */
    async share(files: File[], url = "/share?l=en"): Promise<string | null> {
      const form = new FormData();
      for (const f of files) form.append("files", f);
      let answer: Promise<Response> | null = null;
      on.fetch!({ request: { url: new URL(url, ORIGIN).href, method: "POST", mode: "navigate", formData: async () => form }, respondWith: (p: Promise<Response>) => (answer = p) });
      if (!answer) return null;
      const res: Response = await answer;
      return `${res.status} → ${res.headers.get("location")}`;
    },
    /** What the page gets: the worker's answer as text (a redirect's address), or null when it lets the request go. */
    async get(url: string, o: Omit<Req, "url"> = {}): Promise<string | null> {
      let answer: Promise<Response> | null = null;
      on.fetch!({ request: { url: new URL(url, ORIGIN).href, method: "GET", mode: "cors", ...o }, respondWith: (p: Promise<Response>) => (answer = p) });
      if (!answer) return null;
      const res: Response = await answer;
      return res.status === 302 ? `→ ${res.headers.get("location")}` : res.text();
    },
  };
}

const config = (version: string): OfflineConfig => ({
  version,
  pages: offlinePages(["en", "uk"]),
  home: "/uk",
  assets: ["/_next/static/chunks/app.js", "/_next/static/media/pdf.worker.min.mjs", "/fonts/symbols.ttf", "/en/manifest.webmanifest", "/icon.svg"],
  apps: appShells(["en", "uk"]),
});

let caches: Caches;
beforeEach(() => {
  caches = new Caches();
});

describe("the installed app's service worker (SPEC §15.53)", () => {
  it("saves every page in both languages and every file ahead", async () => {
    const w = worker(config("b1"), caches, { offline: false });
    await w.install();
    const saved = [...caches.all.get(`${CACHE_PREFIX}b1`)!.files.keys()];
    expect(saved).toEqual(expect.arrayContaining(["/en", "/uk", "/en/help/draw", "/uk/support", "/_next/static/chunks/app.js", "/fonts/symbols.ttf", "/en/manifest.webmanifest", "/en/start", "/uk/start"]));
    expect(saved).toHaveLength(OFFLINE_PAGES.length * 2 + 5 + 2);
  });

  it("saves a few files at a time, and a file that fails once or twice is tried again (QW7, QW8)", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const w = worker(config("b1"), caches, { offline: false, flaky: new Map([["/fonts/symbols.ttf", 2], ["/en/start", 1]]) });
      const done = w.install();
      await vi.runAllTimersAsync();
      await done;
      expect(w.seen.most).toBeLessThanOrEqual(POOL);
      expect(await caches.all.get(`${CACHE_PREFIX}b1`)!.match("/fonts/symbols.ttf")).toBeDefined();
      expect(TRIES).toHaveLength(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it("tells every window how saving goes: n of all, then saved — or failed (QW7)", async () => {
    const w = worker(config("b1"), caches, { offline: false });
    await w.install();
    const total = OFFLINE_PAGES.length * 2 + 5 + 2;
    expect(w.told[0]).toMatchObject({ type: "sw-progress", done: 0, total, update: false, version: "b1" });
    expect(w.told.at(-2)).toMatchObject({ type: "sw-progress", done: total, total });
    expect(w.told.at(-1)).toMatchObject({ type: "sw-saved", done: total, total });
    vi.useFakeTimers({ toFake: ["setTimeout"] });
    try {
      const bad = worker(config("b2"), new Caches(), { offline: false, fail: "/fonts/symbols.ttf" });
      const going = bad.install().catch(() => "failed");
      await vi.runAllTimersAsync();
      expect(await going).toBe("failed");
      expect(bad.told.at(-1)).toMatchObject({ type: "sw-failed", version: "b2" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("doesn't take a version it couldn't save whole (the browser tries again later)", async () => {
    const w = worker(config("b1"), caches, { offline: false, fail: "/fonts/symbols.ttf" });
    await expect(w.install()).rejects.toThrow("/fonts/symbols.ttf");
  });

  it("opens every page without the internet, whatever the address asks for", async () => {
    await worker(config("b1"), caches, { offline: false }).install();
    const w = worker(config("b1"), caches, { offline: true });
    expect(await w.get("/en", { mode: "navigate" })).toBe("network /en");
    // every page of the app is its language's one document: the page is chosen in it from the address
    expect(await w.get("/uk/patterns?open=p1", { mode: "navigate" })).toBe("network /uk/start");
    expect(await w.get("/en/threads/", { mode: "navigate" })).toBe("network /en/start");
    expect(await w.get("/en/help/draw", { mode: "navigate" })).toBe("network /en/help/draw");
    expect(await w.get("/_next/static/chunks/app.js?dpl=x")).toBe("network /_next/static/chunks/app.js");
    expect(await w.get("/_next/static/media/pdf.worker.min.mjs")).toBe("network /_next/static/media/pdf.worker.min.mjs");
    // the root leads to the default language's editor
    expect(await w.get("/", { mode: "navigate" })).toBe(`→ ${ORIGIN}/uk`);
  });

  it("gives saved pages at once with the internet too — no waiting for the network", async () => {
    await worker(config("b1"), caches, { offline: false, body: () => "saved" }).install();
    const w = worker(config("b1"), caches, { offline: false, body: () => "newer on the server" });
    expect(await w.get("/en/account", { mode: "navigate" })).toBe("saved");
    expect(w.fetch).not.toHaveBeenCalled();
  });

  it("leaves the account, sign-in, in-app navigation data, analytics and other sites to the network", async () => {
    const w = worker(config("b1"), caches, { offline: false });
    await w.install();
    expect(await w.get("/api/patterns")).toBeNull();
    expect(await w.get("/api/auth/get-session")).toBeNull();
    expect(await w.get("/en/patterns?_rsc=abc")).toBeNull();
    expect(await w.get("/_vercel/insights/script.js")).toBeNull();
    expect(await w.get("https://example.com/en", { mode: "navigate" })).toBeNull();
    expect(await w.get("/api/patterns/p1", { method: "PUT" })).toBeNull();
    // the sign-in's return from Google: the network
    expect(await w.get("/api/auth/callback/google?code=x", { mode: "navigate" })).toBe("network /api/auth/callback/google");
  });

  it("keeps a pattern's thumbnail at its version for good — offline too; without a version, the network's", async () => {
    const w = worker(config("b1"), caches, { offline: false, body: () => "thumb" });
    expect(await w.get("/api/patterns/p1/preview?v=3")).toBe("thumb");
    await vi.waitFor(() => expect(caches.all.get("thumbs-xbird")?.files.has("/api/patterns/p1/preview")).toBe(true));
    const off = worker(config("b1"), caches, { offline: true });
    expect(await off.get("/api/patterns/p1/preview?v=3")).toBe("thumb");
    expect(await off.get("/api/patterns/p1/preview")).toBeNull();
  });

  it("saves a build file it hadn't, as it goes by", async () => {
    const w = worker(config("b1"), caches, { offline: false });
    await w.install();
    expect(await w.get("/_next/static/chunks/later.js")).toBe("network /_next/static/chunks/later.js");
    await vi.waitFor(() => expect(caches.all.get(`${CACHE_PREFIX}b1`)!.files.has("/_next/static/chunks/later.js")).toBe(true));
  });

  describe("a new version", () => {
    it("takes the build files it has already from the version before; pages and public files come new", async () => {
      await worker(config("b1"), caches, { offline: false }).install();
      const next = { ...config("b2"), assets: [...config("b2").assets, "/_next/static/chunks/new.js"] };
      const w = worker(next, caches, { offline: false });
      await w.install();
      const got = w.fetch.mock.calls.map(([r]) => pathOf(r as string));
      expect(got).toContain("/_next/static/chunks/new.js");
      expect(got).not.toContain("/_next/static/chunks/app.js");
      expect(got).toEqual(expect.arrayContaining(["/fonts/symbols.ttf", "/icon.svg", "/en", "/uk/start"]));
    });

    it("waits for the page to ask (Reload) before taking over", async () => {
      const w = worker(config("b2"), caches, { offline: false });
      w.message({ type: "something else" });
      expect(w.self.skipWaiting).not.toHaveBeenCalled();
      w.message({ type: "skip-waiting" });
      expect(w.self.skipWaiting).toHaveBeenCalled();
    });

    it("says which build it is when a page asks (C6)", () => {
      const w = worker(config("b2"), caches, { offline: false }), port = { postMessage: vi.fn() };
      w.message({ type: "which-version" }, [port]);
      expect(port.postMessage).toHaveBeenCalledWith({ version: "b2" });
      expect(w.self.skipWaiting).not.toHaveBeenCalled();
    });

    it("serves its own pages, not the version before's", async () => {
      await worker(config("b1"), caches, { offline: false, body: () => "old" }).install();
      const w = worker(config("b2"), caches, { offline: false, body: () => "new" });
      await w.install();
      await w.activate();
      expect(await w.get("/en", { mode: "navigate" })).toBe("new");
    });

    it("keeps the version before (windows still running it load from it) and lets older ones go", async () => {
      for (const v of ["b1", "b2", "b3"]) await worker(config(v), caches, { offline: false }).install();
      await caches.open("someone-else");
      const w = worker(config("b3"), caches, { offline: false });
      await w.activate();
      expect(await caches.keys()).toEqual([`${CACHE_PREFIX}b2`, `${CACHE_PREFIX}b3`, "someone-else"]);
      expect(w.self.clients.claim).toHaveBeenCalled();
    });
  });

  it("offline, any page of the app opens in its language's one saved document (it reads the page from the address)", async () => {
    await worker(config("b1"), caches, { offline: false, body: (p) => `saved ${p}` }).install();
    const w = worker(config("b1"), caches, { offline: true });
    expect(await w.get("/en/projects/abc", { mode: "navigate" })).toBe("saved /en/start");
    expect(await w.get("/uk/projects/x7k2/", { mode: "navigate" })).toBe("saved /uk/start");
    expect(await w.get("/en/projects/stats/2025", { mode: "navigate" })).toBe("saved /en/start");
    expect(await w.get("/uk/editor?open=p1", { mode: "navigate" })).toBe("saved /uk/start");
    // the server's own pages are each their own
    expect(await w.get("/uk/privacy", { mode: "navigate" })).toBe("saved /uk/privacy");
  });

  it("offline, without the app's document saved, a page of it gets the offline page, not the browser's error", async () => {
    await worker({ ...config("b1"), apps: [] }, caches, { offline: false }).install();
    const w = worker({ ...config("b1"), apps: [] }, caches, { offline: true });
    expect(await w.get("/en/projects/abc", { mode: "navigate" })).toContain("You're offline");
  });

  it("saves every page the server draws (the app's are one document)", () => {
    const pages = fileURLToPath(new URL("../../app/[locale]/(pages)/", import.meta.url));
    const found = ["", ...readdirSync(pages).map((d) => `/${d}`).filter((p) => !p.includes("[") && existsSync(join(pages, p, "page.tsx")))];
    for (const p of found) expect(OFFLINE_PAGES, p).toContain(p);
  });
});

const help: HelpCopy = {
  version: "b1",
  pages: { en: helpPagesIn("en"), uk: helpPagesIn("uk") },
  pictures: { en: ["/help/en/draw.png"], uk: ["/help/uk/draw.png"] },
};
/** A help page names its build's files (as the real one, also escaped in its data); a style names its fonts. */
const helpBody = (p: string) =>
  p.endsWith(".css") ? "@font-face{src:url(/_next/static/media/font.woff2)}" : /^\/[a-z]{2}\/help/.test(p) ? `<link href="/_next/static/chunks/help.css"><script src="/_next/static/chunks/help.js?dpl=1"></script>{\\"/_next/static/chunks/data.js\\"} ${p}` : `network ${p}`;

describe("the tiny service worker, for any visit (§14)", () => {
  it("with the internet, pages and files from the network", async () => {
    const w = worker(null, caches, { offline: false });
    await w.install();
    expect([...caches.all.keys()]).toEqual([]);
    expect(await w.get("/uk/patterns", { mode: "navigate" })).toBe("network /uk/patterns");
    expect(await w.get("/_next/static/chunks/app.js")).toBeNull();
    const h = worker(null, caches, { offline: false, body: helpBody }, { help });
    await h.install();
    expect(await h.get("/en/help/draw", { mode: "navigate" })).toContain("</script>");
    expect(await h.get("/_next/static/chunks/app.js")).toBe("network /_next/static/chunks/app.js");
  });

  it("offline: one page, in the address's language, saying to install the app", async () => {
    const w = worker(null, caches, { offline: true });
    expect(await w.get("/en/patterns", { mode: "navigate" })).toContain("Install the app to use it without the internet");
    expect(await w.get("/uk", { mode: "navigate" })).toContain("Встановіть застосунок");
  });

  it("saves the help in the open windows' language — its pages, the files they name, the fonts their styles name, the pictures", async () => {
    const w = worker(null, caches, { offline: false, body: helpBody }, { help, windows: ["/en/editor"] });
    await w.install();
    expect([...caches.all.keys()]).toEqual([`${HELP_CACHE_PREFIX}b1`]);
    const saved = [...caches.all.get(`${HELP_CACHE_PREFIX}b1`)!.files.keys()].sort();
    expect(saved).toEqual([...helpPagesIn("en"), "/_next/static/chunks/data.js", "/_next/static/chunks/help.css", "/_next/static/chunks/help.js", "/_next/static/media/font.woff2", "/help/en/draw.png"].sort());
  });

  it("no window in a language it knows: every language's help", async () => {
    await worker(null, caches, { offline: false, body: helpBody }, { help, windows: [] }).install();
    const saved = [...caches.all.get(`${HELP_CACHE_PREFIX}b1`)!.files.keys()];
    expect(saved).toEqual(expect.arrayContaining(["/en/help", "/uk/help/draw", "/help/uk/draw.png"]));
  });

  it("offline: the saved help opens with its files; the help not saved, and other pages, get the offline page", async () => {
    await worker(null, caches, { offline: false, body: helpBody }, { help, windows: ["/en"] }).install();
    const w = worker(null, caches, { offline: true }, { help });
    expect(await w.get("/en/help/draw/", { mode: "navigate" })).toContain("/en/help/draw");
    expect(await w.get("/en/help", { mode: "navigate" })).toContain("/en/help");
    expect(await w.get("/_next/static/chunks/help.js?dpl=1")).toContain("network /_next/static/chunks/help.js");
    expect(await w.get("/help/en/draw.png")).toBe("network /help/en/draw.png");
    expect(await w.get("/uk/help/draw", { mode: "navigate" })).toContain("Встановіть застосунок");
    expect(await w.get("/en/patterns", { mode: "navigate" })).toContain("Install the app");
  });

  it("a new version drops the help saved by the one before; a file that won't download is left out, not the worker", async () => {
    await worker(null, caches, { offline: false, body: helpBody }, { help, windows: ["/en"] }).install();
    const w = worker(null, caches, { offline: false, body: helpBody, fail: "/help/en/draw.png" }, { help: { ...help, version: "b2" }, windows: ["/en"] });
    await w.install();
    await w.activate();
    expect(await caches.keys()).toEqual([`${HELP_CACHE_PREFIX}b2`]);
    expect(await caches.all.get(`${HELP_CACHE_PREFIX}b2`)!.match("/help/en/draw.png")).toBeUndefined();
    expect(await caches.all.get(`${HELP_CACHE_PREFIX}b2`)!.match("/en/help/draw")).toBeDefined();
  });

  it("the installed app's worker, once it serves, sweeps a tab's saved help (it has it all)", async () => {
    await worker(null, caches, { offline: false, body: helpBody }, { help, windows: ["/en"] }).install();
    await worker(config("b1"), caches, { offline: false }).activate();
    expect(await caches.keys()).toEqual([]);
  });
});

describe("the scripts as shipped", () => {
  it("parse (a slip in an escape breaks the whole worker)", () => {
    expect(() => new Function(serviceWorkerScript(config("b1")))).not.toThrow();
    expect(() => new Function(tinyServiceWorkerScript())).not.toThrow();
    expect(() => new Function(tinyServiceWorkerScript(help))).not.toThrow();
  });
});

describe("files shared to the installed app (mobile 2.8)", () => {
  const wipe = () => new Promise<void>((r) => { const q = indexedDB.deleteDatabase(INBOX_DB); q.onsuccess = q.onerror = () => r(); });
  beforeEach(wipe);

  it("a share is kept on the device, offline too, and the window goes on to the Received screen with its id", async () => {
    for (const w of [worker(config("b1"), caches, { offline: true }), worker(null, caches, { offline: true })]) {
      const answer = (await w.share([new File(["<chart/>"], "storks.oxs", { type: "application/octet-stream" }), new File(["x"], "photo.jpg", { type: "image/jpeg" })]))!;
      const id = /\/en\/receive\?id=([^&]+)$/.exec(answer)?.[1];
      expect(answer).toMatch(/^303 → https:\/\/www\.x-stitch-bird\.app\/en\/receive\?id=/);
      const files = await take(decodeURIComponent(id!));
      expect(files.map((f) => [f.name, f.type])).toEqual([["storks.oxs", "application/octet-stream"], ["photo.jpg", "image/jpeg"]]);
    }
    // nothing went to the network
  });

  it("nothing readable, or no files: the Received screen with no id; an unknown language: the default one", async () => {
    const w = worker(config("b1"), caches, { offline: true });
    expect(await w.share([])).toBe("303 → https://www.x-stitch-bird.app/en/receive");
    expect(await w.share([], "/share?l=xx")).toMatch(/^303 → https:\/\/www\.x-stitch-bird\.app\/uk\/receive$/);
  });

  it("an entry over a day old is swept when another arrives; other posts and other addresses are let go", async () => {
    const w = worker(config("b1"), caches, { offline: false });
    // an old entry, as an earlier share left it
    await new Promise<void>((resolve) => {
      const r = indexedDB.open(INBOX_DB, 1);
      r.onupgradeneeded = () => r.result.createObjectStore(INBOX_STORE, { keyPath: "id" });
      r.onsuccess = () => {
        const tx = r.result.transaction(INBOX_STORE, "readwrite");
        tx.objectStore(INBOX_STORE).put({ id: "old", at: Date.now() - INBOX_MAX_AGE - 1000, files: [] } satisfies ShareEntry);
        tx.oncomplete = () => (r.result.close(), resolve());
      };
    });
    await w.share([new File(["x"], "a.oxs")]);
    const db = await new Promise<IDBDatabase>((resolve) => { const r = indexedDB.open(INBOX_DB, 1); r.onsuccess = () => resolve(r.result); });
    const keys = await new Promise<IDBValidKey[]>((resolve) => { const q = db.transaction(INBOX_STORE).objectStore(INBOX_STORE).getAllKeys(); q.onsuccess = () => resolve(q.result); });
    db.close();
    expect(keys).toHaveLength(1);
    expect(keys).not.toContain("old");
    expect(await w.share([], "/api/other")).toBeNull();
  });
});

describe("the offline page's colours", () => {
  it("are the ten looks' own, as globals.css has them", () => {
    const css = readFileSync(join(__dirname, "../../app/globals.css"), "utf8");
    for (const [look, colours] of Object.entries(OFFLINE_LOOKS)) {
      const block = css.slice(css.indexOf(`[data-theme="${look}"] {`)).split("}")[0]!;
      expect(["bg", "ink", "muted"].map((n) => new RegExp(`--${n}: (#[0-9a-f]{6});`).exec(block)?.[1]), look).toEqual([...colours]);
    }
  });
});
