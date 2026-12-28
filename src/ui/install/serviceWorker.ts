import { PAGES, SERVER_PAGES } from "@/core/nav/pages";
import { HELP_PAGES } from "@/ui/help/help";
import { CACHE_PREFIX, THUMBS_CACHE } from "@/core/storageKey";
import { INBOX_DB, INBOX_MAX_AGE, INBOX_STORE } from "@/core/inbox/inbox";
import { routing } from "@/i18n/routing";
import type { Look } from "@/core/looks";
import { BIRDS } from "@/ui/kit/birds";
import { LOOK_BOOT_SCRIPT } from "@/ui/theme/appTheme";

/*
 * The service workers (B68 step C, §14; ported from archive/offline-app, SPEC §15.53), made once while the app is built.
 *
 * What is saved follows the device (§14.1) — a service worker can't tell a tab from the installed app:
 * - tiny (`/sw.js`), for any visit: saves nothing; a page asked for with no internet gets one page of its own —
 *   "You're offline — install the app to use it without the internet";
 * - full (`/sw-app.js`), once the app is installed here: every page in every language and every file of the build,
 *   served at once with the internet or without; anything else (the account, sign-in, page data) to the network.
 *   A new build waits, saved, until the page asks (Reload) or every window has closed; the version before stays
 *   saved for windows still running it.
 * What may be done is the same in a tab and the app: changes are kept on the device and synced when back (B69 D1).
 */

export interface OfflineConfig {
  /** The build's id: names the saved copy. */
  version: string;
  /** The pages, each in every language (`/uk`, `/en/patterns`, …). */
  pages: string[];
  /** Where `/` leads: the default language's. */
  home: string;
  /** Everything else saved ahead, from the site's root. */
  assets: string[];
  /** The app's one document, in every language (`/uk/start`): saved once, it opens every page of the app. */
  apps?: string[];
}

/**
 * The pages the server draws (the landing, help, support, privacy), each a document of its own — saved one by one.
 * Every other page is the app's: one document for all of them (ui/app/AppRoot), saved once (APP_SHELL).
 */
export const OFFLINE_PAGES = [
  ...SERVER_PAGES.map((id) => PAGES[id].path).filter((p) => !p.includes("[")),
  ...HELP_PAGES.map((p) => `${PAGES.help.path}/${p}`),
].map((p) => (p === "/" ? "" : p));

/** Every page in every language. */
export const offlinePages = (locales: readonly string[]) => locales.flatMap((l) => OFFLINE_PAGES.map((p) => `/${l}${p}`));

/** The address the app's document is saved from (any page of the app would do: only the title differs). */
const APP_SHELL = PAGES.start.path;
export const appShells = (locales: readonly string[]) => locales.map((l) => `/${l}${APP_SHELL}`);

/** Saved copies' names start with this; the version follows. */
export { CACHE_PREFIX };

/** The one page a tab gets offline when the app isn't installed (its texts in each language: no app files needed). */
const OFFLINE_TEXT: Record<string, { title: string; body: string }> = {
  uk: { title: "Ви офлайн", body: "Встановіть застосунок, щоб працювати без інтернету." },
  en: { title: "You're offline", body: "Install the app to use it without the internet." },
};

/** The ground, the words and the quiet words of the ten looks (globals.css; the unit test holds them to it): that page has no app files. */
export const OFFLINE_LOOKS: Record<Look, readonly [bg: string, ink: string, muted: string]> = {
  "937-light": ["#f6f9ec", "#1f2616", "#535c42"],
  "797-light": ["#f2f6fe", "#171f30", "#46526c"],
  "550-light": ["#f7f5fd", "#221b2d", "#585069"],
  "3350-light": ["#fcf4f7", "#2d2228", "#69565f"],
  "900-light": ["#fdf6ef", "#2a1f18", "#67503e"],
  "937-dark": ["#15190c", "#eef1e9", "#bac1ae"],
  "797-dark": ["#0e1727", "#ebf0f7", "#b1bed7"],
  "550-dark": ["#171425", "#efeef7", "#bdbad5"],
  "3350-dark": ["#211218", "#f6edf0", "#cfb6bf"],
  "900-dark": ["#1f140e", "#f6ede9", "#cbbab0"],
};

/** The stork with the torn thread, sewn (kit Bird): white, its edge, black, red — a cross of each colour as one path. */
function offlineStork(): string {
  const rows = BIRDS.torn, n = rows.length;
  const crosses = (of: string) => rows.flatMap((row, y) => [...row].map((c, x) => (c === of ? `M${x}.19 ${y}.19l.62 .62m0 -.62l-.62 .62` : ""))).join("");
  const paths = (["w", "e", "k", "r"] as const).map((c) => `<path class="${c}" d="${crosses(c)}"/>`).join("");
  return `<svg viewBox="0 0 ${n * 1.2} ${n}" width="168" height="${Math.round((168 * n) / 36)}" aria-hidden="true" data-bird="torn">${paths}</svg>`;
}

/** What is in that page's head: the looks' grounds, and the chosen one set before it's painted (as the app does). */
function offlineHead(): string {
  const vars = ([bg, ink, muted]: readonly [string, string, string]) => `--bg:${bg};--ink:${ink};--muted:${muted}`;
  const css = `:root{${vars(OFFLINE_LOOKS["937-light"])};--w:#fffdf6;--e:#1a1a18;--k:#1a1a18;--r:#d02a3b}`
    + Object.entries(OFFLINE_LOOKS).map(([look, colours]) => `[data-theme="${look}"]{${vars(colours)}}`).join("")
    + `[data-theme$="-dark"]{--e:#fffdf6;--k:#0f0c18;--r:#f0525f}`
    + "body{font:15px/1.36 system-ui,sans-serif;display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:100vh;margin:0;background:var(--bg);color:var(--ink);text-align:center}"
    + "main{display:flex;flex-direction:column;align-items:center;gap:8px;padding:24px}h1{margin:4px 0 0;font-size:19px}p{max-width:47ch;margin:0;color:var(--muted)}"
    + "svg{fill:none;stroke-width:.34;stroke-linecap:round}.w{stroke:var(--w)}.e{stroke:var(--e)}.k{stroke:var(--k)}.r{stroke:var(--r)}";
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${css}</style><script>${LOOK_BOOT_SCRIPT}</script>`;
}

const offlinePageScript = () => `
const TEXT = ${JSON.stringify(OFFLINE_TEXT)};
const HEAD = ${JSON.stringify(offlineHead())};
const STORK = ${JSON.stringify(offlineStork())};
function offlinePage(path) {
  const lang = path.split("/")[1] === "en" ? "en" : "uk", t = TEXT[lang];
  const html = '<!doctype html><html lang="' + lang + '"><head>' + HEAD + '<title>' + t.title + '</title></head>'
    + '<body><main data-testid="offline-page">' + STORK + '<h1>' + t.title + '</h1><p>' + t.body + '</p></main></body></html>';
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}`;

/**
 * Files shared to the installed app (mobile plan 2.8): the worker answers `POST /share` — offline too — by keeping the
 * files in a small database of its own (`xbird-inbox`, one entry per share, never sent anywhere) and sending the window
 * on to the Received screen with the entry's id. Entries over a day old are swept as a new one comes.
 */
const inboxScript = () => `
const INBOX_DB = ${JSON.stringify(INBOX_DB)}, INBOX_STORE = ${JSON.stringify(INBOX_STORE)}, INBOX_AGE = ${INBOX_MAX_AGE};
const LOCALES = ${JSON.stringify(routing.locales)}, DEFAULT_LOCALE = ${JSON.stringify(routing.defaultLocale)};
function inboxOpen() {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open(INBOX_DB, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains(INBOX_STORE)) r.result.createObjectStore(INBOX_STORE, { keyPath: "id" });
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
async function inboxKeep(files) {
  const db = await inboxOpen();
  const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 10), now = Date.now();
  try {
    await new Promise((resolve, reject) => {
      const tx = db.transaction(INBOX_STORE, "readwrite"), store = tx.objectStore(INBOX_STORE), all = store.getAll();
      all.onsuccess = () => {
        for (const e of all.result) if (now - e.at > INBOX_AGE) store.delete(e.id);
        store.put({ id, at: now, files: files.map((f) => ({ name: f.name, type: f.type, blob: f })) });
      };
      tx.oncomplete = resolve;
      tx.onerror = tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
  return id;
}
async function receive(request, url) {
  const asked = url.searchParams.get("l"), lang = LOCALES.includes(asked) ? asked : DEFAULT_LOCALE;
  let id = "";
  try {
    const files = (await request.formData()).getAll("files").filter((f) => typeof f !== "string");
    if (files.length) id = await inboxKeep(files);
  } catch (e) {
    // nothing readable: the screen says so
  }
  return Response.redirect(url.origin + "/" + lang + "/receive" + (id ? "?id=" + encodeURIComponent(id) : ""), 303);
}
// a share, from Android's share sheet: answered here, before anything else
function share(event) {
  const request = event.request;
  if (request.method !== "POST") return false;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin || url.pathname !== "/share") return false;
  event.respondWith(receive(request, url));
  return true;
}`;

/** Downloading ahead, the same in both workers. */
const downloadScript = () => `
// a page reached through a redirect can't answer a navigation as it is; a file that fails is tried again twice (a
// blip on a phone's network, a busy server) before the whole save gives up (quick wins QW7, QW8)
const TRIES = ${JSON.stringify(TRIES)};
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
async function download(url) {
  for (let i = 0; ; i++) {
    try {
      const res = await fetch(url, { cache: "no-cache" });
      if (!res.ok) throw new Error(url + ": " + res.status);
      return res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
    } catch (e) {
      if (i + 1 >= TRIES.length + 1) throw e;
      await pause(TRIES[i]);
    }
  }
}

// a few at a time: hundreds of requests at once can fail on their own (a browser's limit, a server's)
async function inPool(jobs, size) {
  let next = 0;
  const run = async () => {
    while (next < jobs.length) await jobs[next++]();
  };
  await Promise.all(Array.from({ length: Math.min(size, jobs.length) }, run));
}
`;

/** What a browser tab keeps of the help to read it offline (its pages, the files they use, their pictures). */
export interface HelpCopy {
  /** The build's id: names the saved copy. */
  version: string;
  /** Each language's help pages (`/en/help`, `/en/help/draw`, …). */
  pages: Record<string, string[]>;
  /** Each language's screenshots (`/help/en/draw.png`, …). */
  pictures: Record<string, string[]>;
}

/** The help pages in a language: the contents, then every page. */
export const helpPagesIn = (locale: string) => [`/${locale}${PAGES.help.path}`, ...HELP_PAGES.map((p) => `/${locale}${PAGES.help.path}/${p}`)];

/** A tab's saved help is named this, then the version (not CACHE_PREFIX: that's the installed app's, swept with it). */
export const HELP_CACHE_PREFIX = "help-xbird-";

/**
 * For any visit: the help, saved for offline in the languages of the windows open as the worker installs (any other
 * offline: the network); any other page offline: one page saying so and to install the app.
 */
export function tinyServiceWorkerScript(help?: HelpCopy): string {
  return `// пташечка — offline in a browser tab (B68 §14)${help ? `; version ${help.version}` : ""}.
${offlinePageScript()}
${downloadScript()}
const HELP = ${JSON.stringify(help ?? { version: "", pages: {}, pictures: {} })};
const HELP_PREFIX = ${JSON.stringify(HELP_CACHE_PREFIX)};
const HELP_CACHE = HELP_PREFIX + HELP.version;
const HELP_PAGES = new Set(Object.values(HELP.pages).flat());
const BUILD = "/_next/static/";
// the build's files a page or a style names (in a page's data too, where quotes come escaped)
const named = (text) => text.match(/\\/_next\\/static\\/[^"'\\\\\\s)?#]+/g) || [];

// the languages to save: those of the windows open now (the one that brought the worker), else every one
async function helpLanguages() {
  const all = self.clients && self.clients.matchAll ? await self.clients.matchAll({ includeUncontrolled: true, type: "window" }).catch(() => []) : [];
  const open = Object.keys(HELP.pages).filter((l) => all.some((c) => c.url && new URL(c.url).pathname.split("/")[1] === l));
  return open.length ? open : Object.keys(HELP.pages);
}

// whatever can be saved is: a file that fails is left out (the help reads without it), never the worker
async function saveHelp() {
  const languages = await helpLanguages();
  if (!languages.length) return;
  const cache = await caches.open(HELP_CACHE);
  const files = new Set(languages.flatMap((l) => HELP.pictures[l] || []));
  await inPool(languages.flatMap((l) => HELP.pages[l]).map((url) => async () => {
    try {
      const res = await download(url);
      for (const f of named(await res.clone().text())) files.add(f);
      await cache.put(url, res);
    } catch (e) {
      // left out
    }
  }), ${POOL});
  const styles = new Set();
  const save = (list) => inPool(list.map((url) => async () => {
    try {
      const res = await download(url);
      if (url.endsWith(".css")) for (const f of named(await res.clone().text())) if (!files.has(f)) styles.add(f);
      await cache.put(url, res);
    } catch (e) {
      // left out
    }
  }), ${POOL});
  await save([...files]);
  // the fonts the styles name
  await save([...styles]);
}

async function helpSaved(path) {
  return (await (await caches.open(HELP_CACHE)).match(path, { ignoreVary: true })) || null;
}

self.addEventListener("install", (event) => {
  self.skipWaiting();
  event.waitUntil(saveHelp().catch(() => {}));
});
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const older = (await caches.keys()).filter((k) => k.startsWith(HELP_PREFIX) && k !== HELP_CACHE);
    await Promise.all(older.map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});
// taking over from the full one when the app was uninstalled: the page asks, in case it's left waiting
self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
});
${inboxScript()}
self.addEventListener("fetch", (event) => {
  if (share(event)) return;
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\\/+$/, "") : url.pathname;
  if (request.mode === "navigate") {
    // the help: the network's (the newest), else the saved one
    if (HELP_PAGES.has(path)) event.respondWith(fetch(request).catch(async () => (await helpSaved(path)) || offlinePage(path)));
    else event.respondWith(fetch(request).catch(() => offlinePage(path)));
    return;
  }
  // the files a saved help page uses, offline
  if (HELP.version && (path.startsWith(BUILD) || path.startsWith("/help/"))) event.respondWith(fetch(request).catch(async () => (await helpSaved(path)) || Response.error()));
});
`;
}

/** How long to wait before each try again of a file that failed (ms): two tries more. */
export const TRIES = [500, 1500];
/** Files downloaded at the same time. */
export const POOL = 6;
/** Progress told at most this often (ms). */
const TELL_EVERY = 250;

export function serviceWorkerScript(c: OfflineConfig): string {
  return `// пташечка — the installed app, opening without the internet (B68 §14). Made while building; version ${c.version}.
const PREFIX = ${JSON.stringify(CACHE_PREFIX)};
const CACHE = PREFIX + ${JSON.stringify(c.version)};
const HOME = ${JSON.stringify(c.home)};
const PAGES = new Set(${JSON.stringify(c.pages)});
const ASSETS = ${JSON.stringify(c.assets)};
const APPS = ${JSON.stringify(c.apps ?? [])};
const SAVED = new Set(ASSETS);
const BUILD = "/_next/static/";
const THUMBS = ${JSON.stringify(THUMBS_CACHE)};
// a pattern's thumbnail at its version (B68 §15): kept for good once seen
const THUMB = (p) => p.startsWith("/api/patterns/") && p.endsWith("/preview") && p.split("/").length === 5;
${offlinePageScript()}
${inboxScript()}

${downloadScript()}

// how saving goes, told to every window of the site (installing from a tab, or the app's own): n of all, then saved
// or failed — the page shows it (quick wins QW7)
let told = 0;
async function tell(message, now) {
  if (!now && Date.now() - told < ${TELL_EVERY}) return;
  told = Date.now();
  const all = self.clients && self.clients.matchAll ? await self.clients.matchAll({ includeUncontrolled: true, type: "window" }).catch(() => []) : [];
  for (const c of all) c.postMessage({ ...message, version: ${JSON.stringify(c.version)} });
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const update = !!(self.registration && self.registration.active && self.registration.active.scriptURL.endsWith("/sw-app.js"));
    const jobs = [
      ...ASSETS.map((url) => async () => cache.put(url, (url.startsWith(BUILD) && (await caches.match(url))) || (await download(url)))),
      ...[...PAGES].map((url) => async () => cache.put(url, await download(url))),
      ...APPS.map((url) => async () => cache.put(url, await download(url))),
    ];
    const total = jobs.length;
    let done = 0;
    await tell({ type: "sw-progress", update, done, total }, true);
    try {
      await inPool(jobs.map((job) => async () => {
        await job();
        done++;
        await tell({ type: "sw-progress", update, done, total }, done === total);
      }), ${POOL});
    } catch (e) {
      await tell({ type: "sw-failed", update, done, total, error: String(e && e.message || e) }, true);
      throw e;
    }
    await tell({ type: "sw-saved", update, done, total }, true);
    // taking over from the tiny worker (just installed here) isn't an update: at once; a new version waits for Reload
    const active = self.registration && self.registration.active;
    if (!active || active.scriptURL.endsWith("/sw.js")) self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const all = await caches.keys();
    const older = all.filter((k) => k.startsWith(PREFIX) && k !== CACHE);
    await Promise.all(older.slice(0, -1).map((k) => caches.delete(k)));
    // the help a tab saved: this copy has it all
    await Promise.all(all.filter((k) => k.startsWith(${JSON.stringify(HELP_CACHE_PREFIX)})).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
  // a page asks which build this is: an update only if it's another than its own
  if (event.data && event.data.type === "which-version") event.ports[0].postMessage({ version: ${JSON.stringify(c.version)} });
});

// this version's copy first (pages and public files keep their names between versions), then any saved one
async function saved(path) {
  return (await (await caches.open(CACHE)).match(path, { ignoreVary: true })) || (await caches.match(path, { ignoreVary: true }));
}

async function page(path, request) {
  return (await saved(path)) || fetch(request);
}

async function thumb(request) {
  const cache = await caches.open(THUMBS);
  const hit = await cache.match(request.url);
  if (hit) return hit;
  const res = await fetch(request);
  // only the picture itself (not a redirect to another one, not an error)
  if (res.ok && !res.redirected) cache.put(request.url, res.clone()).catch(() => {});
  return res;
}

// a page of the app (any address in a language but the server's own pages): its language's one document, or null
const appOf = (path) => APPS.find((a) => path.startsWith(a.slice(0, a.indexOf("/", 1) + 1))) || null;

async function file(path, request) {
  const hit = await saved(path);
  // a worker takes its address from the answer's, and a saved one has lost the settings after "?": without it, the
  // address asked for stays
  if (hit) return request.destination === "worker" ? new Response(hit.body, { status: hit.status, headers: hit.headers }) : hit;
  const res = await fetch(request);
  if (res.ok && path.startsWith(BUILD)) {
    const copy = res.clone();
    caches.open(CACHE).then((cache) => cache.put(path, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  if (share(event)) return;
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\\/+$/, "") : url.pathname;
  if (request.mode === "navigate") {
    if (path === "/") event.respondWith(fetch(request).catch(() => Response.redirect(new URL(HOME, url).href, 302)));
    else if (PAGES.has(path)) event.respondWith(page(path, request));
    // a page of the app: its one saved document (the page is chosen in it from the address); not saved, the network
    else if (appOf(path)) event.respondWith(page(appOf(path), request).catch(() => offlinePage(path)));
    // any other page: the network, else the offline page
    else event.respondWith(fetch(request).catch(() => offlinePage(path)));
    return;
  }
  if (path.startsWith(BUILD) || SAVED.has(path)) event.respondWith(file(path, request));
  else if (THUMB(path) && url.searchParams.get("v")) event.respondWith(thumb(request));
});
`;
}
