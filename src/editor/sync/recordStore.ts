import type { ItemKindId } from "@/core/items/items";
import { diffPatch } from "@/core/changes/generic";
import type { Item } from "@/core/sync/rebase";
import { accountSync } from "./account";

/*
 * A kind's items on the records engine (B68 step B), with the API the module stores had: read once, shown at once,
 * changed here and synced behind. `update(id, fn)` becomes a patch of what it changed (only those fields; a map key by
 * key), so edits made on two devices merge (§7.3). `local` fields are worked out on each device and never synced
 * (a project's needs, §7.4): changing only those writes nothing to the outbox.
 */

export interface RecordState<T> {
  /** By id; null until this device has the account's (signed out: null). */
  items: ReadonlyMap<string, T> | null;
  /** This device has no copy yet and couldn't read the account's (Try again). */
  failed: boolean;
}

export function recordStore<T extends { id: string }>(kind: ItemKindId, o: { local?: readonly string[]; read?: (item: T) => T } = {}) {
  const NONE: RecordState<T> = { items: null, failed: false };
  let state: RecordState<T> = NONE;
  const listeners = new Set<() => void>();
  let unhook: (() => void) | null = null;

  /** What the items are as the app reads them (an old shape brought up to date); the same map while the engine's is. */
  let rawMap: unknown = null, readMap: ReadonlyMap<string, T> | null = null;
  const view = (items: Map<string, T>): Map<string, T> => {
    if (!o.read) return items;
    if (rawMap !== items) {
      rawMap = items;
      readMap = new Map([...items].map(([id, x]) => [id, o.read!(x)]));
    }
    return readMap as Map<string, T>;
  };
  const set = (next: RecordState<T>) => {
    if (next.items === state.items && next.failed === state.failed) return;
    state = next;
    listeners.forEach((l) => l());
  };
  const recompute = () => {
    const { engine } = accountSync.get();
    if (!engine) return set(NONE);
    set({ items: engine.hasKind(kind) ? view(engine.items(kind) as unknown as Map<string, T>) : null, failed: engine.status().firstPullFailed });
  };
  const hook = () => {
    unhook?.();
    const engine = accountSync.get().engine;
    const offs = [accountSync.subscribe(() => (engine !== accountSync.get().engine ? hook() : recompute()))];
    if (engine) offs.push(engine.subscribe((kinds) => kinds.has(kind) && recompute()), engine.onStatus(recompute));
    unhook = () => offs.forEach((off) => off());
    recompute();
  };
  const engine = () => {
    const e = accountSync.get().engine;
    if (!e) throw new Error("Not signed in");
    return e;
  };
  // (async: no engine is a "not done" too, not a throw)
  const ok = (p: () => Promise<unknown>) => Promise.resolve().then(p).then(() => true, () => false);
  const localOnly = (patch: Record<string, unknown>) => !!o.local && Object.keys(patch).every((k) => o.local!.includes(k));

  return {
    subscribe(l: () => void): () => void {
      if (!unhook) hook();
      listeners.add(l);
      return () => listeners.delete(l);
    },
    get: (): RecordState<T> => state,
    /** The account signed in now (opens its engine). */
    load(user: string | null) {
      if (user) void accountSync.use(user);
      if (!unhook) hook();
    },
    /** Try again: sync now. */
    reload() {
      accountSync.get().engine?.wake();
    },
    /** A new item, or one replaced whole. */
    put: (item: T): Promise<boolean> => ok(() => engine().apply(kind, item.id, `${kind}.put`, [item])),
    /** An item changed: only what `change` changed goes up (a patch). */
    async update(id: string, change: Partial<T> | ((x: T) => T)): Promise<boolean> {
      const raw = engine().get(kind, id) as T | null, was = state.items?.get(id) ?? (raw && o.read ? o.read(raw) : raw);
      if (!was) return false;
      const next = typeof change === "function" ? change(was) : { ...was, ...change };
      const patch = diffPatch(was as unknown as Item, next as unknown as Item);
      if (!Object.keys(patch).length) return true;
      if (localOnly(patch)) return ok(() => engine().setLocal(kind, id, next as unknown as Item));
      return ok(() => engine().apply(kind, id, `${kind}.patch`, [patch]));
    },
    remove: (id: string): Promise<boolean> => ok(() => engine().apply(kind, id, `${kind}.remove`, [])),
    /** Many at once, written together. */
    change: (put: T[], remove: string[]): Promise<boolean> => ok(() => engine().applyMany([
      ...put.map((item) => ({ kind, id: item.id, change: `${kind}.put`, args: [item] as unknown[] })),
      ...remove.map((id) => ({ kind, id, change: `${kind}.remove`, args: [] as unknown[] })),
    ])),
    /** Several named changes at once (other kinds' too). */
    applyMany: (changes: { kind?: ItemKindId; id: string; change: string; args: unknown[] }[]) => ok(() => engine().applyMany(changes.map((c) => ({ kind, ...c })))),
  };
}
