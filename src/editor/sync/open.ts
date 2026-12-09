import type { ItemKindId } from "@/core/items/items";
import type { Item } from "@/core/sync/rebase";
import { accountSync } from "./account";
import type { SyncEngine } from "./engine";

/*
 * The database open now — the account's, or (signed out) the guest's — for the libraries that read synchronously
 * (special stitches, presets, tips): their items as they are, and a change written as soon as it's open.
 */

/** The open database, once it's there (opening the guest's when nothing is open yet). */
export function whenOpen(): Promise<SyncEngine> {
  const now = accountSync.get();
  if (now.engine) return now.engine.ready.then(() => now.engine!);
  // nothing open yet: the guest's (whoever signs in after, theirs opens instead)
  if (now.user === null) void accountSync.use(null);
  return new Promise((resolve) => {
    const off = accountSync.subscribe(() => {
      const e = accountSync.get().engine;
      if (!e) return;
      off();
      void e.ready.then(() => resolve(e));
    });
  });
}

/** A kind's items in the open database, right now ([] while it opens). */
export function itemsNow<T>(kind: ItemKindId): T[] {
  const e = accountSync.get().engine;
  return e && e.hasKind(kind) ? ([...e.items(kind).values()] as unknown as T[]) : [];
}

/** A change written to the open database (waiting for it to open). */
export function applyWhenOpen(kind: ItemKindId, id: string, change: string, args: unknown[]): Promise<boolean> {
  return whenOpen().then((e) => e.apply(kind, id, change, args)).then(() => true, () => false);
}

/** The database of this person (null: the guest's), once it's the one open. */
export function whenOpenFor(user: string | null): Promise<SyncEngine> {
  return new Promise((resolve) => {
    const check = () => {
      const { user: u, engine } = accountSync.get();
      if (u !== user || !engine) return;
      off();
      void engine.ready.then(() => resolve(engine));
    };
    const off = accountSync.subscribe(check);
    if (accountSync.get().user !== user && user === null) void accountSync.use(null);
    check();
  });
}

/**
 * A kind's items once the open database has them. `partial`: when the account's first read fails, what this device
 * has (its own changes) rather than waiting.
 */
export async function itemsWhenOpen<T>(kind: ItemKindId, o: { user?: string | null; partial?: boolean } = {}): Promise<T[]> {
  const e = o.user === undefined ? await whenOpen() : await whenOpenFor(o.user);
  const now = () => [...e.items(kind).values()] as unknown as T[];
  if (e.hasKind(kind)) return now();
  return new Promise((resolve) => {
    const check = () => {
      if (!e.hasKind(kind) && !(o.partial && e.status().firstPullFailed)) return;
      offs.forEach((off) => off());
      resolve(now());
    };
    const offs = [e.subscribe(check), e.onStatus(check)];
    check();
  });
}

/** Whether the open database's first read of the account failed (the page says "can't be reached"). */
export const firstReadFailed = () => !!accountSync.get().engine?.status().firstPullFailed;

/** Told when a kind changes in whichever database is open. */
export function onKind(kind: ItemKindId, f: () => void): () => void {
  let off: (() => void) | null = null, at: SyncEngine | null = null;
  const hook = () => {
    const e = accountSync.get().engine;
    if (e === at) return;
    off?.();
    at = e;
    off = e ? e.subscribe((kinds) => kinds.has(kind) && f()) : null;
    f();
  };
  const offAccount = accountSync.subscribe(hook);
  hook();
  return () => {
    offAccount();
    off?.();
  };
}

export type { Item };

/**
 * A kind's items as this tab sees them at once: the open database's, with this tab's own changes on top until they're
 * written (a library read right after a save has it).
 */
export function overlaid<T extends { id: string }>(kind: ItemKindId) {
  const put = new Map<string, T>(), gone = new Set<string>();
  const settle = (id: string, p: Promise<boolean>) => void p.finally(() => {
    put.delete(id);
    gone.delete(id);
  });
  return {
    list(): T[] {
      const base = itemsNow<T>(kind).filter((x) => !gone.has(x.id) && !put.has(x.id));
      return [...base, ...put.values()];
    },
    put(item: T, change = `${kind}.put`, args: unknown[] = [item]) {
      gone.delete(item.id);
      put.set(item.id, item);
      settle(item.id, applyWhenOpen(kind, item.id, change, args));
    },
    remove(id: string) {
      put.delete(id);
      gone.add(id);
      settle(id, applyWhenOpen(kind, id, `${kind}.remove`, []));
    },
  };
}
