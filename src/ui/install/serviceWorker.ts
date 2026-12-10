import { PAGES } from "@/core/nav/pages";
import { THUMBS_CACHE } from "@/core/storageKey";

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
 * What may be done follows the window: the page checks `display-mode: standalone` (read-only offline in a tab).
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
  /** Pages with an id, in every language, without it (`/uk/projects`): saved once at the stand-in id. */
  shells?: string[];
}

/** The app's pages that need no id (after the language), from the pages' list — each opens without the internet. */
export const OFFLINE_PAGES = Object.values(PAGES).map((p) => p.path.replace(/\/\[\[\.\.\.[^\]]+\]\]$/, "")).filter((p) => !p.includes("[")).map((p) => (p === "/" ? "" : p));

/** Every page in every language. */
export const offlinePages = (locales: readonly string[]) => locales.flatMap((l) => OFFLINE_PAGES.map((p) => `/${l}${p}`));

/**
 * Pages with an id whose content is drawn in the browser from this device's data (a project's): one copy, saved at
 * the stand-in id, opens any of them without the internet; the page reads the real id from the address.
 */
export const OFFLINE_SHELLS = [PAGES.project.path].map((p) => p.replace(/\/\[[^\]]+\]$/, ""));
/** The id the shells are saved at (no project has it: ids are random letters and digits). */
export const STAND_IN_ID = "_";
export const offlineShells = (locales: readonly string[]) => locales.flatMap((l) => OFFLINE_SHELLS.map((p) => `/${l}${p}`));

/** Saved copies' names start with this; the version follows. */
export const CACHE_PREFIX = "xbird-";
/** The patterns' thumbnails, kept across versions (each address names its picture's version: it never changes). */
export { THUMBS_CACHE };

/** The one page a tab gets offline when the app isn't installed (its texts in each language: no app files needed). */
const OFFLINE_TEXT: Record<string, { title: string; body: string }> = {
  uk: { title: "Ви офлайн", body: "Встановіть застосунок, щоб користуватися ним без інтернету." },
  en: { title: "You're offline", body: "Install the app to use it without the internet." },
};

const offlinePageScript = () => `
const TEXT = ${JSON.stringify(OFFLINE_TEXT)};
function offlinePage(path) {
  const lang = path.split("/")[1] === "en" ? "en" : "uk", t = TEXT[lang];
  const html = '<!doctype html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + t.title + '</title>'
    + '<style>body{font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f7f1e8;color:#2a241d}main{max-width:28em;padding:2em;text-align:center}h1{font-size:1.4em}</style></head>'
    + '<body><main data-testid="offline-page"><h1>' + t.title + '</h1><p>' + t.body + '</p></main></body></html>';
  return new Response(html, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
}`;

/** For any visit: nothing saved; offline, one page saying so and to install the app. */
export function tinyServiceWorkerScript(): string {
  return `// пташечка — offline in a browser tab (B68 §14).
${offlinePageScript()}
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET" || request.mode !== "navigate") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  event.respondWith(fetch(request).catch(() => offlinePage(url.pathname)));
});
`;
}

export function serviceWorkerScript(c: OfflineConfig): string {
  return `// пташечка — the installed app, opening without the internet (B68 §14). Made while building; version ${c.version}.
const PREFIX = ${JSON.stringify(CACHE_PREFIX)};
const CACHE = PREFIX + ${JSON.stringify(c.version)};
const HOME = ${JSON.stringify(c.home)};
const PAGES = new Set(${JSON.stringify(c.pages)});
const ASSETS = ${JSON.stringify(c.assets)};
const SHELLS = ${JSON.stringify(c.shells ?? [])};
const STAND_IN = ${JSON.stringify(STAND_IN_ID)};
const SAVED = new Set(ASSETS);
const BUILD = "/_next/static/";
const THUMBS = ${JSON.stringify(THUMBS_CACHE)};
// a pattern's thumbnail at its version (B68 §15): kept for good once seen
const THUMB = (p) => p.startsWith("/api/patterns/") && p.endsWith("/preview") && p.split("/").length === 5;
${offlinePageScript()}

// a page reached through a redirect can't answer a navigation as it is
async function download(url) {
  const res = await fetch(url, { cache: "no-cache" });
  if (!res.ok) throw new Error(url + ": " + res.status);
  return res.redirected ? new Response(await res.blob(), { status: res.status, statusText: res.statusText, headers: res.headers }) : res;
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await Promise.all([
      ...ASSETS.map(async (url) => cache.put(url, (url.startsWith(BUILD) && (await caches.match(url))) || (await download(url)))),
      ...[...PAGES].map(async (url) => cache.put(url, await download(url))),
      ...SHELLS.map(async (shell) => cache.put(shell + "/" + STAND_IN, await download(shell + "/" + STAND_IN))),
    ]);
    // taking over from the tiny worker (just installed here) isn't an update: at once; a new version waits for Reload
    const active = self.registration && self.registration.active;
    if (!active || active.scriptURL.endsWith("/sw.js")) self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const older = (await caches.keys()).filter((k) => k.startsWith(PREFIX) && k !== CACHE);
    await Promise.all(older.slice(0, -1).map((k) => caches.delete(k)));
    await self.clients.claim();
  })());
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "skip-waiting") self.skipWaiting();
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

// a page with an id (a project's): the shell it's drawn in, or null
const shellOf = (path) => SHELLS.find((s) => path.startsWith(s + "/") && !path.slice(s.length + 1).includes("/")) || null;

async function file(path, request) {
  const hit = await saved(path);
  if (hit) return hit;
  const res = await fetch(request);
  if (res.ok && path.startsWith(BUILD)) {
    const copy = res.clone();
    caches.open(CACHE).then((cache) => cache.put(path, copy)).catch(() => {});
  }
  return res;
}

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = url.pathname.length > 1 ? url.pathname.replace(/\\/+$/, "") : url.pathname;
  if (request.mode === "navigate") {
    if (path === "/") event.respondWith(fetch(request).catch(() => Response.redirect(new URL(HOME, url).href, 302)));
    else if (PAGES.has(path)) event.respondWith(page(path, request));
    // a page with an id (a project's): the network; without it, the saved shell (it reads the id from the address)
    else if (shellOf(path)) event.respondWith(fetch(request).catch(async () => (await saved(shellOf(path) + "/" + STAND_IN)) || offlinePage(path)));
    // any other page: the network, else the offline page
    else event.respondWith(fetch(request).catch(() => offlinePage(path)));
    return;
  }
  if (path.startsWith(BUILD) || SAVED.has(path)) event.respondWith(file(path, request));
  else if (THUMB(path) && url.searchParams.get("v")) event.respondWith(thumb(request));
});
`;
}
