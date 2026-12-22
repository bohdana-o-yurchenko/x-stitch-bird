import type { ItemKindId } from "@/core/items/items";
import { MemoryStore, type LocalStore } from "@/core/sync/store";
import { account, deviceLabel, openOwnerDb, patternOwnerNow, patternsReady, syncApi } from "@/persistence";

/** What this browser calls itself ("Mac · Chrome"): the sync panel names this device with it. */
export { deviceLabel };
import { bringIn, GUEST_KINDS, legacyItems } from "./adopt";
import { retiredStorage } from "@/core/storageKey";
import type { SyncEngine, Transport } from "./engine";
import { unsent } from "./unsent";
import { storageKept } from "@/platform/storageKept";

/*
 * The signed-in person's records engine in this tab (B68 §7, §13, §14): opened on their own database
 * (`xbird-u-<id>`), or — where IndexedDB can't be had — in memory, online only (§13.1 E3). Every tab writes into the
 * same outbox; the one holding the lock runs the sync, and the others hear what changed. Another person, or none:
 * the engine closes; nothing is mixed.
 */

/** The kinds kept by the records engine so far (they move over one at a time, §8 step B). */
export const ENGINE_KINDS: readonly ItemKindId[] = ["stash", "want", "note", "project", "progress", "price", "floss", "bead", "fabric", "special", "preset", "check", "tips"];

export interface AccountSync {
  user: string | null;
  engine: SyncEngine | null;
  /** IndexedDB couldn't be opened: changes go straight up, nothing kept here on reload (said once). */
  onlineOnly: boolean;
  /** Opened in the installed app or a browser tab (offline, a tab is told to install the app; both keep changes — B69 D1). */
  installed: boolean;
}

type Factory = (user: string | null) => Promise<{ store: LocalStore; transport: Transport; lock?: (lead: () => void) => void; channel?: ConstructorParameters<typeof SyncEngine>[0]["channel"] }>;

let state: AccountSync = { user: null, engine: null, onlineOnly: false, installed: false };
const listeners = new Set<() => void>();
const set = (next: Partial<AccountSync>) => {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
};
let releaseLock: (() => void) | null = null;
let closeChannel: (() => void) | null = null;

/** The browser's own parts: the owner's database, the account's routes, the lock and the channel between tabs. */
const browserFactory: Factory = async (user) => {
  let store: LocalStore, onlineOnly = false;
  try {
    store = await openOwnerDb(user);
  } catch {
    store = new MemoryStore();
    onlineOnly = true;
  }
  set({ onlineOnly });
  // a guest's database is this browser's only: no account to sync with
  if (!user) return { store, transport: { pull: async () => ({ thrown: "offline" as const }), put: async () => ({ thrown: "offline" as const }), del: async () => ({ thrown: "offline" as const }) } };
  const device = { clientId: () => state.engine?.clientId ?? "", label: deviceLabel() };
  const waiting = new AbortController();
  const lock = typeof navigator !== "undefined" && navigator.locks
    ? (lead: () => void) => void navigator.locks.request(`xbird-sync-${user}`, { signal: waiting.signal }, () => new Promise<void>((release) => {
        releaseLock = release;
        lead();
      })).catch(() => {})
    : undefined;
  // closed before this tab got the lock: it stops waiting for it
  releaseLock = () => waiting.abort();
  let channel: ConstructorParameters<typeof SyncEngine>[0]["channel"];
  if (typeof BroadcastChannel !== "undefined") {
    const bc = new BroadcastChannel(`xbird-sync-${user}`);
    closeChannel = () => bc.close();
    channel = { post: (m) => bc.postMessage(m), listen: (f) => ((bc.onmessage = (e) => f(e.data)), () => (bc.onmessage = null)) };
  }
  // keep this device's copy from being cleared under storage pressure (§20.4); a refusal is not an error. Asked again
  // on the first change made in a tab and when the app is installed; the answer shows in This device (mobile 1.11)
  void storageKept.ask();
  return { store, transport: syncApi(device), lock, channel };
};

let factory: Factory = browserFactory;
let openedFor: string | null | undefined = undefined;
let opening = 0;

export const accountSync = {
  get: (): AccountSync => state,
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** The person signed in now (null: none): their engine opened, another's closed. */
  async use(user: string | null) {
    // (undefined: nothing opened yet — a guest's database opens for null too)
    if (user === openedFor) {
      // signed in again after the session ended: what waited goes up (mobile 1.10)
      if (user && state.engine?.status().stopped === "session") state.engine.resume();
      return;
    }
    openedFor = user;
    const mine = ++opening;
    state.engine?.close();
    releaseLock?.();
    closeChannel?.();
    releaseLock = closeChannel = null;
    set({ user, engine: null, onlineOnly: false, installed: isInstalled() });
    // another person (or none): the last one's download stops
    void import("./backfill").then((m) => m.backfill.start(null, null));
    // the engine's code (the change functions, the merge) comes with the first database opened, not with every page
    const [parts, { SyncEngine }] = await Promise.all([factory(user), import("./engine")]);
    if (mine !== opening) return parts.store.close();
    const sendsPatterns = !state.onlineOnly && factory === browserFactory;
    // only the tab that syncs sends the designs that wait (without a lock, every tab is one)
    let leads = !parts.lock;
    const lock = parts.lock && ((lead: () => void) => parts.lock!(() => {
      leads = true;
      lead();
    }));
    const engine = user
      ? new SyncEngine({ ...parts, lock, onPatterns: state.onlineOnly ? undefined : (rows) => patterns(user, rows), onPatternsFull: state.onlineOnly || factory !== browserFactory ? undefined : (live) => patternsFull(user, live), kinds: ENGINE_KINDS, online: () => (typeof navigator === "undefined" ? true : navigator.onLine !== false) })
      : new SyncEngine({ ...parts, kinds: GUEST_KINDS, localOnly: true });
    set({ engine });
    await engine.ready;
    if (mine !== opening) return;
    // whether changes wait here for the account (a session that ends meanwhile asks to sign in again — mobile 1.10)
    if (user) {
      let asked = false, synced = engine.status().lastSynced;
      const track = () => {
        if (mine !== opening) return;
        // a cycle finished: the account answers, so the designs changed here go up too
        const at = engine.status().lastSynced;
        if (at && at !== synced && leads && sendsPatterns) void patternsUp(user, () => mine === opening).catch(() => {
          // they stay marked: sent after the next cycle
        });
        synced = at;
        const waiting = engine.status().pending > 0;
        unsent.set(user, waiting);
        // the first change made in this tab: a good moment to ask the browser to keep the copy
        if (waiting && !asked) {
          asked = true;
          void storageKept.ask();
        }
      };
      engine.onStatus(track);
      track();
    }
    await importLegacy(engine, !!user);
    if (user && mine === opening) void adoptGuest(engine, () => mine === opening);
    // the installed app keeps everything of the account on this device (B68 §15): its full download
    if (user && mine === opening && isInstalled()) void import("./backfill").then((m) => mine === opening && m.backfill.start(user, engine));
  },
  /** Tests: the parts an engine is made of. */
  useFactory(f: Factory | null) {
    factory = f ?? browserFactory;
  },
};

/** The pull's pattern rows applied here; the installed app then fetches what's newer (B68 §15.10). */
async function patterns(user: string, rows: Parameters<NonNullable<ConstructorParameters<typeof SyncEngine>[0]["onPatterns"]>>[0]) {
  const { applyPatternRows } = await import("./patternRows");
  if (!(await applyPatternRows(user, rows)) || !isInstalled()) return;
  const { backfill } = await import("./backfill");
  if (backfill.get().phase !== "running") backfill.resume();
}

/** The designs changed here go up, whichever page is open (docs/refactor-audit.md C1). */
async function patternsUp(user: string, current: () => boolean) {
  await patternsReady();
  // the pattern stores still on someone else (the session just changed): not theirs into this account
  if (!current() || patternOwnerNow() !== user) return;
  account.signedIn = true;
  const { sendWaitingPatterns } = await import("./patternCatchUp");
  await sendWaitingPatterns();
}

/** All the account's patterns read (first pull, or after its tombstones were purged): what it no longer has goes (1.9). */
async function patternsFull(user: string, live: string[]) {
  const { applyPatternsLive } = await import("./patternRows");
  await applyPatternsLive(user, live);
}

/** The person's things still in localStorage (before B68 B): read into the open database once, the keys then removed. */
async function importLegacy(engine: SyncEngine, signedIn: boolean) {
  const storage = retiredStorage();
  if (!storage) return;
  try {
    const legacy = legacyItems(storage, signedIn);
    if (!legacy.keys.length) return;
    // signed in: the account's first read comes first, so nothing it has is put again
    if (signedIn) await firstRead(engine);
    await bringIn(engine, legacy.items);
    legacy.keys.forEach((k) => storage.removeItem(k));
  } catch {
    // kept where they were: tried again on the next load
  }
}

/** Resolves once the account's records are all here (its first read done). */
export function firstRead(engine: SyncEngine): Promise<void> {
  return new Promise((resolve) => {
    const check = () => {
      if (GUEST_KINDS.every((k) => engine.hasKind(k))) {
        offs.forEach((off) => off());
        resolve();
      }
    };
    // (an empty account's read changes no kind: only the status says it's done)
    const offs = [engine.subscribe(check), engine.onStatus(check)];
    check();
  });
}

/**
 * Signed in with a guest's things on this browser (§15.7): adopted into the account — after its first read, so what
 * it has already isn't put twice — and the guest's database removed once the account has every one. Interrupted, it
 * goes on at the next load (the guest's database is there until then).
 */
async function adoptGuest(engine: SyncEngine, current: () => boolean) {
  let guest: LocalStore;
  try {
    guest = (await factory(null)).store;
  } catch {
    return;
  }
  try {
    const { records } = await guest.load();
    const items = records.flatMap((r) => {
      const item = r.view !== undefined ? r.view : r.server;
      return item ? [{ kind: r.kind, item }] : [];
    });
    if (!items.length) return;
    await firstRead(engine);
    if (!current()) return;
    const keys = await bringIn(engine, items);
    // the guest's copy goes once none of what was adopted waits for the account
    await new Promise<void>((resolve) => {
      const check = () => {
        if (!engine.waiting(keys) || !current()) {
          off();
          resolve();
        }
      };
      const off = engine.onStatus(check);
      check();
    });
    if (!current()) return;
    // (the database itself stays: since step D it also holds the patterns of whoever is signed out here)
    await guest.clear();
  } finally {
    guest.close();
  }
}

/** The installed app's own window (or iOS's home-screen app): offline allowed there (§14). */
export function isInstalled(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

/**
 * While a window is in view it looks for other devices' changes this often (§7.7): two windows side by side (another
 * browser, the app) never come back into view, so they'd only hear of them on their own next change.
 */
export const POLL_EVERY = 60_000;

/** Back online, it looks again after these: a slower device sends what it did offline after this one's cycle. */
const LOOK_AGAIN = [5_000, 20_000];

if (typeof window !== "undefined") {
  let looks: ReturnType<typeof setTimeout>[] = [];
  window.addEventListener("online", () => {
    state.engine?.wake();
    looks.forEach(clearTimeout);
    looks = LOOK_AGAIN.map((ms) => setTimeout(() => state.engine?.poll(), ms));
  });
  window.addEventListener("offline", () => state.engine?.poke());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && state.engine?.wake());
  // a window already in view, clicked into (on a Mac that isn't coming into view): a look at once
  window.addEventListener("focus", () => state.engine?.poll());
  setInterval(() => document.visibilityState === "visible" && state.engine?.poll(), POLL_EVERY);
}
