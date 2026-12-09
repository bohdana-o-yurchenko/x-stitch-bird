import type { ItemKindId } from "@/core/items/items";
import { MemoryStore, type LocalStore } from "@/core/sync/store";
import { deviceLabel, openOwnerDb, syncApi } from "@/persistence";
import type { SyncEngine, Transport } from "./engine";

/*
 * The signed-in person's records engine in this tab (B68 §7, §13, §14): opened on their own database
 * (`xbird-u-<id>`), or — where IndexedDB can't be had — in memory, online only (§13.1 E3). Every tab writes into the
 * same outbox; the one holding the lock runs the sync, and the others hear what changed. Another person, or none:
 * the engine closes; nothing is mixed.
 */

/** The kinds kept by the records engine so far (they move over one at a time, §8 step B). */
export const ENGINE_KINDS: readonly ItemKindId[] = ["stash", "want", "project", "progress", "price", "floss", "bead", "fabric"];
/** Worked out on each device, never synced (§7.4). */
const LOCAL_FIELDS: Partial<Record<ItemKindId, readonly string[]>> = { project: ["needs", "needsAt"] };

export interface AccountSync {
  user: string | null;
  engine: SyncEngine | null;
  /** IndexedDB couldn't be opened: changes go straight up, nothing kept here on reload (said once). */
  onlineOnly: boolean;
  /** Opened in the installed app (offline allowed) or a browser tab (read-only while offline, §14). */
  installed: boolean;
}

type Factory = (user: string) => Promise<{ store: LocalStore; transport: Transport; lock?: (lead: () => void) => void; channel?: ConstructorParameters<typeof SyncEngine>[0]["channel"] }>;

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
  // keep this device's copy from being cleared under storage pressure (§20.4); a refusal is not an error
  void navigator.storage?.persist?.().catch(() => false);
  return { store, transport: syncApi(device), lock, channel };
};

let factory: Factory = browserFactory;
let opening = 0;

export const accountSync = {
  get: (): AccountSync => state,
  subscribe(l: () => void): () => void {
    listeners.add(l);
    return () => listeners.delete(l);
  },
  /** The person signed in now (null: none): their engine opened, another's closed. */
  async use(user: string | null) {
    if (user === state.user) return;
    const mine = ++opening;
    state.engine?.close();
    releaseLock?.();
    closeChannel?.();
    releaseLock = closeChannel = null;
    set({ user, engine: null, onlineOnly: false, installed: isInstalled() });
    if (!user) return;
    // the engine's code (the change functions, the merge) comes with the first account opened, not with every page
    const [parts, { SyncEngine }] = await Promise.all([factory(user), import("./engine")]);
    if (mine !== opening) return parts.store.close();
    const engine = new SyncEngine({ ...parts, kinds: ENGINE_KINDS, localFields: LOCAL_FIELDS, online: () => (typeof navigator === "undefined" ? true : navigator.onLine) });
    set({ engine });
  },
  /** Tests: the parts an engine is made of. */
  useFactory(f: Factory | null) {
    factory = f ?? browserFactory;
  },
};

/** The installed app's own window (or iOS's home-screen app): offline allowed there (§14). */
export function isInstalled(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

if (typeof window !== "undefined") {
  window.addEventListener("online", () => state.engine?.wake());
  window.addEventListener("offline", () => state.engine?.poke());
  document.addEventListener("visibilitychange", () => document.visibilityState === "visible" && state.engine?.wake());
}
