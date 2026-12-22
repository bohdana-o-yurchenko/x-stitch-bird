/*
 * Opening without the internet (B68 step C, §14; ported from archive/offline-app), the page's side. Any visit gets the
 * tiny service worker (/sw.js: offline, one page saying to install the app); the installed app's window — or the app
 * being installed from a tab — the full one (/sw-app.js: the whole app saved), which then serves every window of the
 * site on this device. A new version, once saved, is offered in the sync status (Reload). (No React here.)
 */

import { CACHE_PREFIX } from "@/core/storageKey";
import type { BackfillState } from "@/editor/sync/backfill";

const IN_APP = "(display-mode: standalone)";
/** The installed app stays open for days: it looks for a new version this often, and on coming back to the front. */
const CHECK_EVERY = 60 * 60 * 1000;
/** A worker asked which build it is is waited for this long: one made before it could answer never does. */
const ASK_WAIT = 3000;

let started = false;
let registration: ServiceWorkerRegistration | null = null;
let ready = false;
/** Reload was chosen here: the new version, once it takes over, reloads this window. */
let reloading = false;
const listeners = new Set<() => void>();

/**
 * The app being saved on this device for offline use (quick wins QW7), as the full worker tells it: saving n of all,
 * saved, or failed — the first time, or a new version (`update`). `none`: nothing saved here (a browser tab).
 */
export interface OfflineCopy {
  phase: "none" | "saving" | "saved" | "failed";
  update: boolean;
  done: number;
  total: number;
  /** The build being saved, as the worker says it (none: found saved already). */
  version?: string;
}
/** Nothing saved: also what the server draws with (the page's first paint must match it — hydration). */
export const NO_COPY: OfflineCopy = { phase: "none", update: false, done: 0, total: 0 };
let copy: OfflineCopy = NO_COPY;
const copyListeners = new Set<() => void>();
function setCopy(next: OfflineCopy) {
  if (JSON.stringify(next) === JSON.stringify(copy)) return;
  copy = next;
  copyListeners.forEach((l) => l());
}

/** What the worker said, as the page keeps it (exported for tests). */
export function heard(now: OfflineCopy, m: { type?: string; update?: boolean; done?: number; total?: number; version?: string }): OfflineCopy {
  const counts = { update: !!m.update, done: m.done ?? 0, total: m.total ?? 0, version: m.version };
  if (m.type === "sw-progress") return { phase: "saving", ...counts };
  if (m.type === "sw-saved") return { phase: "saved", ...counts };
  if (m.type === "sw-failed") return { phase: "failed", ...counts };
  return now;
}

/** A build known, and not the one this page runs (next.config.ts gives both the same id). */
export const otherBuild = (version?: string) => !!version && version !== process.env.NEXT_PUBLIC_BUILD_ID;

/**
 * "It works offline now", worth saying: the app is saved and the account's first download (`down`; null: none here —
 * a tab, signed out) is done, and one of the two has just ended in this page.
 */
export function worksOffline(c: OfflineCopy, down: Pick<BackfillState, "phase" | "first"> | null): boolean {
  // (a new version being saved: the app was here before it)
  if ((c.phase !== "saved" && !c.update) || (down && down.phase !== "done")) return false;
  return !!down?.first || (!c.update && c.total > 0);
}

export const offlineCopy = {
  get: () => copy,
  subscribe(l: () => void) {
    copyListeners.add(l);
    return () => void copyListeners.delete(l);
  },
};

/** Saving failed: try again (the browser looks for the worker anew and saves it). */
export async function retrySave() {
  const reg = registration ?? (await navigator.serviceWorker?.getRegistration("/").catch(() => undefined)) ?? null;
  setCopy({ ...copy, phase: "saving", done: 0 });
  if (reg?.active?.scriptURL.endsWith("/sw-app.js") || reg?.installing || reg?.waiting) await reg.update().catch(() => setCopy({ ...copy, phase: "failed" }));
  else await navigator.serviceWorker.register("/sw-app.js", { scope: "/", updateViaCache: "none" }).then(watch, () => setCopy({ ...copy, phase: "failed" }));
}

function setReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

const isFull = (w: ServiceWorker | null) => !!w?.scriptURL.endsWith("/sw-app.js");

/** A full worker waits, or took over: an update if it's another build than this page's — it's asked. */
function offer(w: ServiceWorker) {
  const say = (version?: string) => otherBuild(version) && setReady();
  const { port1, port2 } = new MessageChannel();
  // no answer: what was heard as it was saved
  const timer = setTimeout(() => say(copy.version), ASK_WAIT);
  port1.onmessage = (e: MessageEvent<{ version: string }>) => {
    clearTimeout(timer);
    port1.close();
    say(e.data.version);
  };
  w.postMessage({ type: "which-version" }, [port2]);
}

function watch(reg: ServiceWorkerRegistration) {
  if (registration) return;
  registration = reg;
  // the full worker serves here: the app is saved (unless it says it's saving a first copy right now)
  if (reg.active?.scriptURL.endsWith("/sw-app.js") && copy.phase === "none") setCopy({ ...copy, phase: "saved" });
  // the saved app and the patterns in this browser aren't cleared when the disk runs low (granted quietly to an
  // installed app)
  void navigator.storage?.persist?.().catch(() => {});
  const sw = navigator.serviceWorker;
  // saved and waiting while an older version runs here
  const check = () => isFull(reg.waiting) && isFull(sw.controller) && offer(reg.waiting!);
  check();
  reg.addEventListener("updatefound", () => {
    const w = reg.installing;
    w?.addEventListener("statechange", () => w.state === "installed" && check());
  });
  const update = () => void reg.update().catch(() => {});
  setInterval(update, CHECK_EVERY);
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && update());
}

/** Once per page load (the layout calls it). */
export function startOffline() {
  if (started || typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  started = true;
  const sw = navigator.serviceWorker;
  if (process.env.NODE_ENV !== "production") {
    // never while developing (the files change all the time); one left from a build on this address goes
    void sw.getRegistrations().then((all) => all.forEach((r) => void r.unregister()));
    return;
  }
  // what the full worker tells while it saves the app (QW7)
  sw.addEventListener("message", (e: MessageEvent) => {
    const m = e.data as { type?: string } | null;
    if (m && typeof m.type === "string" && m.type.startsWith("sw-")) setCopy(heard(copy, m));
  });
  // the full worker serves here already: another build of it taking over is an update (the first one, after the tiny
  // worker, isn't)
  let before = sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (reloading) return window.location.reload();
    if (isFull(before) && isFull(sw.controller)) offer(sw.controller!);
    before = sw.controller;
  });
  const register = (script: string) => sw.register(script, { scope: "/", updateViaCache: "none" });
  const full = () => void register("/sw-app.js").then(watch, () => {});
  if (matchMedia(IN_APP).matches) full();
  else
    void sw.getRegistration("/").then((r) => {
      // installed here before (the full one serves this tab too): kept; else the tiny one
      if (r?.active?.scriptURL.endsWith("/sw-app.js")) watch(r);
      else void register("/sw.js").catch(() => {});
    }, () => {});
  window.addEventListener("appinstalled", full);
  // the app uninstalled: the browser keeps its worker, but offers to install it again — back to the tiny one
  if (!matchMedia(IN_APP).matches) {
    const check = () => window.__installPrompt && void uninstalled();
    window.addEventListener("installchange", check);
    check();
  }
}

/**
 * The browser offers to install the app (Chrome, Edge: only while it isn't installed), yet the full worker still
 * serves here — left from an app since uninstalled. The tab goes back to the tiny worker, and the saved copy goes:
 * nothing is downloaded for an app that isn't there (the patterns' thumbnails stay).
 */
async function uninstalled() {
  const sw = navigator.serviceWorker;
  const reg = await sw.getRegistration("/").catch(() => undefined);
  if (!reg?.active?.scriptURL.endsWith("/sw-app.js")) return;
  const tiny = await sw.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => null);
  registration = null;
  setCopy(NO_COPY);
  // left waiting behind the full one: told to take over; the copy goes once it has (till then the full one serves
  // here, and saves build files as they go by)
  const w = tiny?.installing ?? tiny?.waiting;
  if (w)
    await new Promise<void>((resolve) => {
      const go = () => {
        if (w.state === "installed") w.postMessage({ type: "skip-waiting" });
        if (w.state === "activated" || w.state === "redundant") resolve();
      };
      w.addEventListener("statechange", go);
      go();
    });
  const names = (await globalThis.caches?.keys().catch(() => [])) ?? [];
  await Promise.all(names.filter((n) => n.startsWith(CACHE_PREFIX)).map((n) => caches.delete(n).catch(() => false)));
}

/** A new version is saved and waiting (or has taken over another window): Reload brings it here. */
export const updateReady = () => ready;

export function watchUpdate(changed: () => void) {
  listeners.add(changed);
  return () => void listeners.delete(changed);
}

/** A worker found is waited for this long to be saved. */
const INSTALL_WAIT = 120_000;

/** Resolves once the new worker being saved is waiting (or there's none, or it failed). */
function saved(reg: ServiceWorkerRegistration): Promise<void> {
  const w = reg.installing;
  if (!w) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(resolve, INSTALL_WAIT);
    w.addEventListener("statechange", () => {
      if (w.state === "installing") return;
      clearTimeout(timer);
      resolve();
    });
  });
}

/**
 * The new version takes over and this window reloads (the editor saves on the way out, as on any reload). With none
 * saved yet, it's looked for and saved first: a bare reload would only get this version from the saved app again
 * (B69 M4).
 */
export async function applyUpdate() {
  reloading = true;
  const reg = registration;
  if (reg && !reg.waiting) {
    // unreachable: the reload below, as before
    await reg.update().catch(() => {});
    await saved(reg);
  }
  const waiting = reg?.waiting;
  if (waiting) waiting.postMessage({ type: "skip-waiting" });
  else window.location.reload();
}
