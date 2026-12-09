import { OLD_DB_NAME } from "@/core/formats/brand";
import { local } from "@/core/storageKey";
import { GUEST_DB, openIdb, ownerDbName, PATTERN_STORES } from "./ownerDb";

/*
 * The patterns' stores in the per-owner database (B68 step D, finishes R3; §7.1).
 *
 * - Whose: the person the session says (setPatternOwner); before it's known, the one signed in here last (W1).
 * - The patterns follow the person using this browser, as they did in the one shared `stitchwork` database: when the
 *   owner changes (signing in, signing out — after the account's own patterns left, forgetAccountHere), what the
 *   previous owner's stores hold is moved into the new one's. Patterns only on this device stay with whoever is here.
 * - The old `stitchwork` database is moved in once, checked (every key there, each picture's size the same), the move
 *   recorded in `meta`, and only then deleted. Interrupted, it's done again on the next load (nothing is overwritten:
 *   what the new database has wins); the old database is read as long as it exists.
 * - Their bookkeeping — the account revisions (`accountRevs`), the photo windows' sync (`pictureSync`), the pattern
 *   being edited (`editedPattern`) — lives in `meta` too: read once from localStorage, then those keys removed. Read
 *   synchronously from a copy loaded with the database (`books`), written through, told to other tabs.
 */

export const OLD_DB = OLD_DB_NAME;
/** The bookkeeping kept in `meta` (the names its localStorage keys had). */
export const BOOK_KEYS = ["accountRevs", "pictureSync", "editedPattern"] as const;
export type BookKey = (typeof BOOK_KEYS)[number];
/** `meta` key recording that `stitchwork` was moved in (and what it held). */
export const MOVED_KEY = `${OLD_DB_NAME}Moved`;

const nameOf = (owner: string | null) => (owner ? ownerDbName(owner) : GUEST_DB);
const hint = (): string | null => {
  try {
    return local.get("lastUser");
  } catch {
    return null;
  }
};

const req = <T>(r: IDBRequest<T>) => new Promise<T>((resolve, reject) => {
  r.onsuccess = () => resolve(r.result);
  r.onerror = () => reject(r.error);
});
const done = (tx: IDBTransaction) => new Promise<void>((resolve, reject) => {
  tx.oncomplete = () => resolve();
  tx.onerror = tx.onabort = () => reject(tx.error ?? new DOMException("Aborted", "AbortError"));
});

/** Moves run one at a time across this browser's tabs. */
function locked<T>(f: () => Promise<T>): Promise<T> {
  const locks = typeof navigator !== "undefined" ? navigator.locks : undefined;
  return locks ? (locks.request("xbird-patterns-move", f) as Promise<T>) : f();
}

type Dump = Map<string, [IDBValidKey[], unknown[]]>;

async function dump(db: IDBDatabase): Promise<Dump> {
  const stores = PATTERN_STORES.filter((s) => db.objectStoreNames.contains(s));
  const out: Dump = new Map();
  if (!stores.length) return out;
  const tx = db.transaction(stores, "readonly");
  await Promise.all(stores.map(async (s) => out.set(s, [await req(tx.objectStore(s).getAllKeys()), await req(tx.objectStore(s).getAll())])));
  return out;
}

const sizeOf = (v: unknown) => (v && typeof v === "object" && "blob" in v && v.blob instanceof Blob ? v.blob.size : -1);

/** Every key of `from` is in `db`, each picture the same size: the copy is whole. */
async function checked(db: IDBDatabase, from: Dump): Promise<boolean> {
  const now = await dump(db);
  for (const [s, [keys, values]] of from) {
    const [hereKeys, hereValues] = now.get(s) ?? [[], []];
    const at = new Map(hereKeys.map((k, i) => [JSON.stringify(k), hereValues[i]]));
    for (let i = 0; i < keys.length; i++) {
      const k = JSON.stringify(keys[i]);
      if (!at.has(k)) return false;
      if (s === "images" && sizeOf(at.get(k)) !== sizeOf(values[i])) return false;
    }
  }
  return true;
}

/** Copies `from` into `db`: `overwrite` false — what `db` has wins (the old database moved in); true — `from` wins. */
async function copyInto(db: IDBDatabase, from: Dump, books: Partial<Record<BookKey, unknown>>, overwrite: boolean, extraMeta: Record<string, unknown> = {}) {
  const tx = db.transaction([...PATTERN_STORES, "meta"], "readwrite"), finished = done(tx);
  for (const [s, [keys, values]] of from) {
    const store = tx.objectStore(s);
    keys.forEach((k, i) => {
      if (overwrite) store.put(values[i], k);
      else {
        const has = store.count(k);
        has.onsuccess = () => void (has.result ? null : store.put(values[i], k));
      }
    });
  }
  const meta = tx.objectStore("meta");
  for (const k of BOOK_KEYS) {
    if (books[k] === undefined) continue;
    const r = meta.get(k);
    r.onsuccess = () => meta.put(mergeBook(k, r.result, books[k], overwrite), k);
  }
  for (const [k, v] of Object.entries(extraMeta)) meta.put(v, k);
  await finished;
}

/** Two copies of one bookkeeping key together: per pattern, the winner's entry. */
function mergeBook(k: BookKey, here: unknown, coming: unknown, comingWins: boolean): unknown {
  if (k === "editedPattern") return comingWins ? coming : here ?? coming;
  const a = (here && typeof here === "object" ? here : {}) as object, b = (coming && typeof coming === "object" ? coming : {}) as object;
  return comingWins ? { ...a, ...b } : { ...b, ...a };
}

/** The old `stitchwork` database, if this browser has one (opened without making it). */
function openOld(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    const r = indexedDB.open(OLD_DB);
    r.onupgradeneeded = (e) => {
      // it wasn't there: not made now either
      if (e.oldVersion === 0) r.transaction?.abort();
    };
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => resolve(null);
    r.onblocked = () => resolve(null);
  });
}

function deleteOld(): Promise<void> {
  return new Promise((resolve) => {
    const r = indexedDB.deleteDatabase(OLD_DB);
    r.onsuccess = r.onerror = r.onblocked = () => resolve();
  });
}

/** The bookkeeping still in localStorage (before step D). */
function legacyBooks(): Partial<Record<BookKey, unknown>> {
  const out: Partial<Record<BookKey, unknown>> = {};
  for (const k of BOOK_KEYS) {
    let raw: string | null = null;
    try {
      raw = local.get(k);
    } catch {}
    if (raw === null) continue;
    if (k === "editedPattern") out[k] = raw;
    else
      try {
        out[k] = JSON.parse(raw);
      } catch {}
  }
  return out;
}

function forgetLegacyBooks() {
  for (const k of BOOK_KEYS)
    try {
      local.remove(k);
    } catch {}
}

/** `stitchwork` and the old keys, into this database (R3): copied, checked, recorded, then the old ones removed. */
async function moveOldIn(db: IDBDatabase) {
  const books = legacyBooks();
  const moved = await req(db.transaction("meta", "readonly").objectStore("meta").get(MOVED_KEY));
  const old = moved ? null : await openOld();
  if (old) {
    const from = await dump(old);
    old.close();
    await copyInto(db, from, books, false);
    if (!(await checked(db, from))) throw new Error(`${OLD_DB}: the copy isn't whole`);
    const counts = Object.fromEntries([...from].map(([s, [keys]]) => [s, keys.length]));
    await copyInto(db, new Map(), {}, false, { [MOVED_KEY]: { at: Date.now(), counts } });
  } else if (Object.keys(books).length) await copyInto(db, new Map(), books, false);
  forgetLegacyBooks();
  // (already moved: an old tab may still have held it open — tried again)
  await deleteOld();
}

/** Everything of one owner's pattern stores into another's (the owner changed), then the first's emptied. */
async function moveBetween(from: IDBDatabase, to: IDBDatabase) {
  const stuff = await dump(from);
  const metaFrom = from.transaction("meta", "readonly").objectStore("meta");
  const books = Object.fromEntries(await Promise.all(BOOK_KEYS.map(async (k) => [k, await req(metaFrom.get(k))] as const)));
  const any = [...stuff.values()].some(([keys]) => keys.length) || BOOK_KEYS.some((k) => books[k] !== undefined);
  if (!any) return;
  await copyInto(to, stuff, books, true);
  if (!(await checked(to, stuff))) throw new Error("patterns: the copy isn't whole");
  const tx = from.transaction([...PATTERN_STORES, "meta"], "readwrite"), finished = done(tx);
  for (const s of PATTERN_STORES) tx.objectStore(s).clear();
  for (const k of BOOK_KEYS) tx.objectStore("meta").delete(k);
  await finished;
}

/* ---------- whose, and the bookkeeping's copy ---------- */

let owner: string | null | undefined;
let current: { owner: string | null; db: Promise<IDBDatabase>; guessed: boolean } | null = null;
const opened = new Map<string, Promise<IDBDatabase>>();
let books: Partial<Record<BookKey, unknown>> = {};
let writing: Promise<unknown> = Promise.resolve();
let channel: BroadcastChannel | null = null;

/** One connection per database for this page; the old database moved into the first one opened. */
function raw(who: string | null): Promise<IDBDatabase> {
  const name = nameOf(who);
  let p = opened.get(name);
  if (!p) {
    p = openIdb(name).then(async (db) => {
      await locked(() => moveOldIn(db)).catch(() => {
        // kept where it was, read again next time (the stores here are used meanwhile)
      });
      return db;
    });
    p.catch(() => opened.delete(name));
    opened.set(name, p);
  }
  return p;
}

async function loadBooks(db: IDBDatabase, who: string | null) {
  const meta = db.transaction("meta", "readonly").objectStore("meta");
  const got = await Promise.all(BOOK_KEYS.map(async (k) => [k, await req(meta.get(k))] as const));
  if (current?.owner !== who) return;
  books = Object.fromEntries(got.filter(([, v]) => v !== undefined));
}

function listen() {
  if (channel || typeof BroadcastChannel === "undefined") return;
  channel = new BroadcastChannel("xbird-books");
  channel.onmessage = (e: MessageEvent<{ db: string; key: BookKey; value: unknown }>) => {
    if (current && nameOf(current.owner) === e.data.db) books[e.data.key] = e.data.value;
  };
}

/** The pattern stores' database for whoever uses this browser now, its bookkeeping loaded. */
export function openPatternDb(): Promise<IDBDatabase> {
  if (!current) {
    const who = owner !== undefined ? owner : hint();
    const db = raw(who).then(async (d) => (await loadBooks(d, who), d));
    current = { owner: who, db, guessed: owner === undefined };
    listen();
  }
  return current.db;
}

/** Resolves once the pattern stores (and their bookkeeping) are loaded — or can't be had (kept in memory then). */
export const patternsReady = () => openPatternDb().then(() => {}, () => {});

/**
 * The session says who uses this browser (null: nobody signed in). Another person than the stores were opened for:
 * what they held moves to the new owner's database first. `was`: who was signed in here before (the hint as it was,
 * before the session overwrote it) — where the patterns are when none was opened on this page yet.
 */
export function setPatternOwner(user: string | null, was?: string | null): Promise<void> {
  owner = user;
  // opened from the hint (before the session was known — maybe after it overwrote the hint): the patterns are where
  // `was` says, not necessarily there
  const fromOwner = current && !current.guessed ? current.owner : was !== undefined ? was : current ? current.owner : hint();
  if (current?.owner === user && fromOwner === user) {
    current.guessed = false;
    return current.db.then(() => {});
  }
  const before = current && current.owner === fromOwner ? current.db : null;
  const db = (async () => {
    const to = await raw(user);
    if (fromOwner !== user) {
      const from = await (before ?? raw(fromOwner)).catch(() => null);
      if (from) await locked(() => moveBetween(from, to)).catch(() => {});
    }
    await loadBooks(to, user);
    return to;
  })();
  current = { owner: user, db, guessed: false };
  listen();
  return db.then(() => {});
}

/** The bookkeeping, as loaded with the database (synchronous; empty until `patternsReady`). */
export const patternBooks = {
  get<T>(key: BookKey): T | undefined {
    return books[key] as T | undefined;
  },
  set(key: BookKey, value: unknown) {
    if (value === undefined) delete books[key];
    else books[key] = value;
    const db = current?.db;
    if (!db) return;
    void db.then((d) => {
      channel?.postMessage({ db: d.name, key, value });
      writing = writing.then(async () => {
        const tx = d.transaction("meta", "readwrite");
        if (value === undefined) tx.objectStore("meta").delete(key);
        else tx.objectStore("meta").put(value, key);
        await done(tx);
      }).catch(() => {});
    }, () => {});
  },
};

/** Run one request on a pattern store in a transaction; resolves when it completes. */
export async function run<T>(store: (typeof PATTERN_STORES)[number], mode: IDBTransactionMode, fn: (s: IDBObjectStore) => { readonly result: unknown } | void): Promise<T | undefined> {
  const db = await openPatternDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(store, mode);
    const r = fn(tx.objectStore(store));
    tx.oncomplete = () => resolve(r ? (r.result as T) : undefined);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

/** Tests: forget what this page opened. */
export function resetPatternDb() {
  for (const p of opened.values()) void p.then((d) => d.close(), () => {});
  opened.clear();
  current = null;
  owner = undefined;
  books = {};
  channel?.close();
  channel = null;
}
