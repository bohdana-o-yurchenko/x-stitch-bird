import type { ItemKindId, ItemOf } from "@/core/items/items";
import { account } from "./accountPatterns";

/*
 * The signed-in user's own things of one kind (SPEC §15.69–15.71) through `/api/items/<kind>`. Signed out, nothing
 * here runs. `false` / null: not saved / not reachable (or not allowed).
 */

async function call(path: string, init?: RequestInit): Promise<Response | null> {
  if (!account.signedIn) return null;
  try {
    const res = await fetch(`/api/items/${path}`, { credentials: "same-origin", ...init });
    return res.ok ? res : null;
  } catch {
    return null;
  }
}

const json = (body: unknown): RequestInit => ({ headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export function accountItems<K extends ItemKindId>(kind: K) {
  return {
    async list(): Promise<ItemOf<K>[] | null> {
      const res = await call(kind);
      return res ? ((await res.json()) as ItemOf<K>[]) : null;
    },
    save: async (item: ItemOf<K>): Promise<boolean> => !!(await call(`${kind}/${encodeURIComponent(item.id)}`, { method: "PUT", ...json(item) })),
    remove: async (id: string): Promise<boolean> => !!(await call(`${kind}/${encodeURIComponent(id)}`, { method: "DELETE" })),
    /** Many at once, all or none. */
    change: async (put: ItemOf<K>[], remove: string[] = [], opts: { keepalive?: boolean } = {}): Promise<boolean> => !!(await call(kind, { method: "PATCH", ...json({ put, remove }), ...opts })),
  };
}
