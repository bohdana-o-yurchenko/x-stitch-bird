import type { ItemKindId } from "@/core/items/items";
import type { Entry } from "@/core/sync/rebase";
import type { LocalStore, Meta, Problem, Rec, Write } from "@/core/sync/store";

/*
 * One IndexedDB database per owner (B68 §7.1, R3): `xbird-u-<userId>` holds everything of a signed-in person — the
 * records engine's `records`, `outbox`, `problems` and `meta`. Signing out closes it; nothing of two people is ever
 * mixed. Version 2 (step D) adds the pattern stores, moved here from the database before it (patternDb.ts).
 */

const VERSION = 2;
/** The patterns' own stores (out-of-line keys, as in the old database's v5): kept in the same database since step D. */
export const PATTERN_STORES = ["refs", "snaps", "underlays", "images", "patterns", "patternMeta", "drafts"] as const;
export type PatternStore = (typeof PATTERN_STORES)[number];
export const ownerDbName = (userId: string) => `xbird-u-${userId}`;
/** Signed out: what works without an account (§7.1) — specials, presets, checks, tips; adopted at sign-in, then deleted. */
export const GUEST_DB = "xbird-guest";

/**
 * What another tab's database upgrade means here (B68 §13.1 E4, B69 L2): `outdated` — a newer version opened it, so
 * this page's connection closed and nothing more is written until it reloads; `blocked` — this page waits for older
 * tabs to close.
 */
export type DbState = "ok" | "outdated" | "blocked";
let outdated = false;
/** The databases being waited for, by name: one opening doesn't mean the others did. */
const waiting = new Set<string>();
const states = new Set<() => void>();
const changed = () => states.forEach((f) => f());
export const dbState = {
  get: (): DbState => (outdated ? "outdated" : waiting.size ? "blocked" : "ok"),
  subscribe(f: () => void): () => void {
    states.add(f);
    return () => states.delete(f);
  },
};

/** An owner's database as it is (the engine's stores and the patterns'), made or brought up to this version. */
export function openIdb(name: string): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains("records")) {
        const s = db.createObjectStore("records", { keyPath: ["kind", "id"] });
        s.createIndex("kind", "kind");
      }
      if (!db.objectStoreNames.contains("outbox")) {
        const s = db.createObjectStore("outbox", { keyPath: "key", autoIncrement: true });
        s.createIndex("item", ["kind", "id"]);
      }
      if (!db.objectStoreNames.contains("problems")) db.createObjectStore("problems", { keyPath: "key", autoIncrement: true });
      if (!db.objectStoreNames.contains("meta")) db.createObjectStore("meta");
      for (const s of PATTERN_STORES) if (!db.objectStoreNames.contains(s)) db.createObjectStore(s);
    };
    // another tab has the database open on an older version (§13.1 E4): it's asked to close, and this waits
    req.onblocked = () => {
      waiting.add(name);
      changed();
    };
    req.onsuccess = () => {
      const db = req.result;
      if (waiting.delete(name)) changed();
      db.onversionchange = (e) => {
        db.close();
        // (a delete — the account's, or a reset — has no new version: nothing to update to)
        if (!e.newVersion) return;
        // an outdated page stays so until it reloads
        outdated = true;
        changed();
      };
      resolve(db);
    };
    req.onerror = () => reject(req.error);
  });
}

const done = (tx: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = tx.onabort = () => reject(tx.error ?? new DOMException("Aborted", "AbortError"));
  });

const all = <T>(req: IDBRequest<T[]>) => new Promise<T[]>((resolve, reject) => {
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

/** The owner's database (`null`: the guest's); rejects when IndexedDB can't be had (private mode, a broken profile — §13.1 E3). */
export async function openOwnerDb(userId: string | null): Promise<LocalStore> {
  const db = await openIdb(userId ? ownerDbName(userId) : GUEST_DB);
  const read = async () => {
    const tx = db.transaction(["records", "outbox", "problems", "meta"], "readonly");
    const [records, outbox, problems, keys, values] = await Promise.all([
      all<Rec>(tx.objectStore("records").getAll()),
      all<Entry>(tx.objectStore("outbox").getAll()),
      all<Problem>(tx.objectStore("problems").getAll()),
      all<IDBValidKey>(tx.objectStore("meta").getAllKeys()),
      all<unknown>(tx.objectStore("meta").getAll()),
    ]);
    const meta = Object.fromEntries(keys.map((k, i) => [String(k), values[i]])) as Partial<Meta>;
    return { records, outbox, problems, meta };
  };
  return {
    load: read,
    async records(keys: [ItemKindId, string][]) {
      const tx = db.transaction("records", "readonly"), s = tx.objectStore("records");
      const out = await Promise.all(keys.map((k) => new Promise<Rec | undefined>((resolve, reject) => {
        const r = s.get(k);
        r.onsuccess = () => resolve(r.result as Rec | undefined);
        r.onerror = () => reject(r.error);
      })));
      return out.filter((r): r is Rec => !!r);
    },
    outbox: () => all<Entry>(db.transaction("outbox", "readonly").objectStore("outbox").getAll()),
    problems: () => all<Problem>(db.transaction("problems", "readonly").objectStore("problems").getAll()),
    async write(w: Write) {
      const tx = db.transaction(["records", "outbox", "problems", "meta"], "readwrite"), finished = done(tx);
      try {
        const recs = tx.objectStore("records"), out = tx.objectStore("outbox"), probs = tx.objectStore("problems"), meta = tx.objectStore("meta");
        for (const r of w.put ?? []) recs.put(r);
        for (const k of w.removeEntries ?? []) out.delete(k);
        for (const e of w.updateEntries ?? []) if (e.key !== undefined) out.put(e);
        for (const e of w.addEntries ?? []) {
          const copy = { ...e };
          delete copy.key;
          const req = out.add(copy);
          req.onsuccess = () => (e.key = req.result as number);
        }
        for (const k of w.removeProblems ?? []) probs.delete(k);
        for (const p of w.addProblems ?? []) {
          const copy = { ...p };
          delete copy.key;
          const req = probs.add(copy);
          req.onsuccess = () => (p.key = req.result as number);
        }
        for (const [k, v] of Object.entries(w.meta ?? {})) meta.put(v, k);
      } catch (e) {
        // something couldn't be queued (it can't be stored): none of it is — the item and its entry go together (I1)
        tx.abort();
        await finished.catch(() => {});
        throw e;
      }
      await finished;
    },
    async clear() {
      const tx = db.transaction(["records", "outbox", "problems", "meta"], "readwrite");
      for (const s of ["records", "outbox", "problems", "meta"]) tx.objectStore(s).clear();
      await done(tx);
    },
    close: () => db.close(),
  };
}

/** Removes an owner's database (`null`: the guest's, once adopted; an account deleted on another device — §13.1 D3). */
export function deleteOwnerDb(userId: string | null): Promise<void> {
  return new Promise((resolve) => {
    const req = indexedDB.deleteDatabase(userId ? ownerDbName(userId) : GUEST_DB);
    req.onsuccess = req.onerror = req.onblocked = () => resolve();
  });
}
