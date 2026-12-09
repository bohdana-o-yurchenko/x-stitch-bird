import { ITEM_KINDS, type ItemKindId } from "../../src/core/items/items";
import type { Answer } from "../../src/core/sync/classify";
import type { PullPage, SyncRecord } from "../../src/core/sync/records";
import type { Item } from "../../src/core/sync/rebase";
import type { Transport } from "../../src/editor/sync/engine";

/*
 * The account's records in memory, as src/server/sync.ts keeps them (B68 §6.1, §7.3): a per-user counter, revs,
 * tombstones, the change token and the last few change ids — so the engine's tests and the fuzz test meet the same
 * rules as the real server, without a database. `net` decides what happens to each request on the way.
 */

type Row = SyncRecord & { recent: string[] };
export type Fate = "ok" | "drop" | "lose" | "error";

export class SyncServer {
  rows = new Map<string, Row>();
  seq = 0;
  /** The changes the server applied, by id (the fuzz test's "reflected"). */
  applied = new Set<string>();

  private key = (k: string, id: string) => `${k}/${id}`;

  pull(since: number, limit = 1000): PullPage {
    const all = [...this.rows.values()].filter((r) => r.seq > since).sort((a, b) => a.seq - b.seq);
    const page = all.slice(0, limit);
    return { records: page.map((r) => ({ ...r })), patterns: [], next: page.length ? page[page.length - 1]!.seq : since, more: all.length > limit };
  }

  push(kind: ItemKindId, id: string, data: Item | null, baseRev: number, changeIds: string[], clientId: string): Answer {
    const now = this.rows.get(this.key(kind, id)), changeId = changeIds[changeIds.length - 1]!;
    const plain = (r: Row): SyncRecord => ({ ...r });
    if (now && now.recent.includes(changeId)) return { status: 200, body: plain(now) };
    if ((now?.rev ?? 0) !== baseRev) return { status: 409, body: { error: "conflict", ...(now ? { record: plain(now) } : {}) } };
    if (data === null && (!now || now.deleted)) return now ? { status: 200, body: plain(now) } : { status: 404, body: { error: "gone" } };
    const clean = data === null ? null : ITEM_KINDS[kind].clean(data, { prev: now?.data as Record<string, unknown> | null });
    if (data !== null && !clean) return { status: 400, body: { error: "invalid" } };
    const row: Row = {
      kind, id, v: 1, rev: (now?.rev ?? 0) + 1, seq: ++this.seq, data: clean as Item | null, deleted: data === null, parent: null,
      changedBy: clientId, changeId, appVersion: "test", recent: [...[...changeIds].reverse(), ...(now?.recent ?? []).filter((c) => !changeIds.includes(c))].slice(0, 50),
    };
    this.rows.set(this.key(kind, id), row);
    changeIds.forEach((c) => this.applied.add(c));
    return { status: 200, body: plain(row) };
  }

  /** A device's way to the server: every request meets `fate()` (ok; dropped before it gets there; its answer lost; a 500). */
  transport(clientId: string, fate: () => Fate = () => "ok"): Transport {
    const via = (f: () => Answer): Promise<Answer> => {
      const what = fate();
      if (what === "drop") return Promise.resolve({ thrown: "offline" });
      if (what === "error") return Promise.resolve({ status: 500, body: { error: "down" } });
      const a = f();
      return Promise.resolve(what === "lose" ? { thrown: "timeout" } : structuredClone(a));
    };
    return {
      pull: (since) => via(() => ({ status: 200, body: this.pull(since) })),
      put: (kind, id, data, baseRev, changeIds) => via(() => this.push(kind, id, data, baseRev, changeIds, clientId)),
      del: (kind, id, baseRev, changeIds) => via(() => this.push(kind, id, null, baseRev, changeIds, clientId)),
    };
  }

  items(kind: ItemKindId): Map<string, Item> {
    return new Map([...this.rows.values()].filter((r) => r.kind === kind && !r.deleted).map((r) => [r.id, r.data as Item]));
  }
}
