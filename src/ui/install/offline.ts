/*
 * Opening without the internet (B68 step C, §14; ported from archive/offline-app), the page's side. Any visit gets the
 * tiny service worker (/sw.js: offline, one page saying to install the app); the installed app's window — or the app
 * being installed from a tab — the full one (/sw-app.js: the whole app saved), which then serves every window of the
 * site on this device. A new version, once saved, is offered in the sync status (Reload). (No React here.)
 */

const IN_APP = "(display-mode: standalone)";
/** The installed app stays open for days: it looks for a new version this often, and on coming back to the front. */
const CHECK_EVERY = 60 * 60 * 1000;

let started = false;
let registration: ServiceWorkerRegistration | null = null;
let ready = false;
/** Reload was chosen here: the new version, once it takes over, reloads this window. */
let reloading = false;
const listeners = new Set<() => void>();

function setReady() {
  if (ready) return;
  ready = true;
  listeners.forEach((l) => l());
}

function watch(reg: ServiceWorkerRegistration) {
  if (registration) return;
  registration = reg;
  // the saved app and the patterns in this browser aren't cleared when the disk runs low (granted quietly to an
  // installed app)
  void navigator.storage?.persist?.().catch(() => {});
  const sw = navigator.serviceWorker;
  // saved and waiting while an older version runs here
  const check = () => reg.waiting && sw.controller && setReady();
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
  // a version already runs here: another taking over is an update (the first one isn't)
  const updating = !!sw.controller;
  sw.addEventListener("controllerchange", () => {
    if (reloading) window.location.reload();
    else if (updating) setReady();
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
