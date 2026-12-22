import { TIPS_ID } from "@/core/items/moved";
import { type KeyName, local } from "@/core/storageKey";
import { newTipState, today, type TipState } from "@/core/tips/tips";
import { accountSync, firstRead } from "./sync/account";
import type { SyncEngine } from "./sync/engine";
import { applyWhenOpen, whenOpenFor } from "./sync/open";

/*
 * What was shown once: the guide, the feature tips, how the queue works, What's new. Kept in this browser, and beside
 * the tips in the record `tips` (its `shown`, extra ids `seen-…`), so signed in it doesn't come again on the next
 * device (docs/refactor-audit.md C5). Ask once it's known whether someone is signed in.
 */

/** A thing shown once, by its name in this browser's storage. */
export type SeenKey = Extract<KeyName, "guideSeen" | "queueIntroSeen" | `tipSeen.${string}`>;

/** How long an answer waits for the account's first read; then this browser's own word. */
const WAIT_MS = 4_000;
const VERSION_KEY = "seenVersion", VERSION_ID = "seen-version";

/** Its id in the account: lower case and dashes, as `validTipState` takes them. */
export const markId = (key: SeenKey): string =>
  key === "guideSeen" ? "seen-guide" : key === "queueIntroSeen" ? "seen-queue-intro"
    : `seen-tip-${key.slice("tipSeen.".length).replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`;

/** "3.10.2" as one number that grows with the version (the account keeps the highest). */
const versionNumber = (v: string) => v.split(".").reduce((sum, n, i) => sum + Number(n) * (1_000_000 / 1_000 ** i), 0);
const versionText = (n: number) => [Math.floor(n / 1_000_000), Math.floor(n / 1_000) % 1_000, n % 1_000].join(".");

function read(key: KeyName): string | null {
  try {
    return local.get(key);
  } catch {
    // storage is blocked: nothing known here
    return null;
  }
}

/** Kept in this browser, and in the open database. False when this browser can't keep it (blocked storage, full). */
function keep(key: KeyName, value: string, id: string, n: number): boolean {
  // kept already (the account hears of it from `sendUp`)
  if (read(key) === value) return true;
  try {
    local.set(key, value);
  } catch {
    return false;
  }
  const { engine } = accountSync.get();
  if (!engine?.hasKind("tips") || inAccount(engine, id) < n) void merge(id, n);
  return true;
}

const merge = (id: string, n: number) => applyWhenOpen("tips", TIPS_ID, "tips.merge", [{ ...newTipState(today()), shown: { [id]: n } }]);

const inAccount = (e: SyncEngine, id: string): number => (e.get("tips", TIPS_ID) as unknown as TipState | null)?.shown[id] ?? 0;

/** This person's records, once the account's first read is done. */
async function accountRead(user: string): Promise<SyncEngine> {
  const e = await whenOpenFor(user);
  await firstRead(e);
  return e;
}

/** As `accountRead`, null when it takes too long. */
function accountSoon(user: string): Promise<SyncEngine | null> {
  let timer: ReturnType<typeof setTimeout>;
  const late = new Promise<null>((resolve) => (timer = setTimeout(() => resolve(null), WAIT_MS)));
  return Promise.race([accountRead(user), late]).finally(() => clearTimeout(timer));
}

const sentUp = new Set<string>();
/** A mark found here that the account may not have yet (made before it kept them, or signed out): sent up, once. */
async function sendUp(user: string, id: string, n: number, enough = 1) {
  const key = `${user} ${id}`;
  if (sentUp.has(key)) return;
  sentUp.add(key);
  const e = await accountRead(user);
  // (someone else signed in meanwhile: not into their account)
  if (accountSync.get().engine === e && inAccount(e, id) < enough) await merge(id, n);
}

export const seenMarks = {
  /** Seen, as far as it's known right now; null while the account's first read is awaited. */
  now(key: SeenKey): boolean | null {
    if (read(key)) return true;
    const { user, engine } = accountSync.get();
    if (!user) return false;
    return engine?.hasKind("tips") ? inAccount(engine, markId(key)) > 0 : null;
  },

  /** Whether it was seen, on this device or (signed in) another. */
  async has(key: SeenKey): Promise<boolean> {
    const { user } = accountSync.get();
    if (user && read(key)) void sendUp(user, markId(key), Date.now());
    const known = seenMarks.now(key);
    if (known !== null || !user) return !!known;
    const e = await accountSoon(user);
    return !!read(key) || (!!e && inAccount(e, markId(key)) > 0);
  },

  /** It's being shown: not again. False when this browser can't remember it. */
  mark: (key: SeenKey): boolean => keep(key, "1", markId(key), Date.now()),

  /** The latest version whose notes were seen, here or (signed in) on another device; null: none yet. */
  async version(current: string): Promise<string | null> {
    const { user } = accountSync.get();
    const here = read(VERSION_KEY), n = here ? versionNumber(here) : 0;
    if (!user) return here;
    if (n >= versionNumber(current)) {
      void sendUp(user, VERSION_ID, n, n);
      return here;
    }
    const e = await accountSoon(user), there = e ? inAccount(e, VERSION_ID) : 0;
    return there > n ? versionText(there) : here;
  },

  /** The notes up to this version are seen. False when this browser can't remember it. */
  markVersion: (v: string): boolean => keep(VERSION_KEY, v, VERSION_ID, versionNumber(v)),
};
