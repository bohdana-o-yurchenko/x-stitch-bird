import { isItemId, ITEM_KINDS, type ItemKindId } from "../../src/core/items/items";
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
type PatternDoc = { id: string; name: string; w: number; h: number } & Record<string, unknown>;
export type Fate = "ok" | "drop" | "lose" | "error";

export class SyncServer {
  /** Rows a pull page holds (tests of a read over several pages make it small). */
  page = 1000;
  rows = new Map<string, Row>();
  seq = 0;
  /** A server from before the time of a change was sent (redesign L9): its answers have none. */
  noTimes = false;
  /** Patterns whose small picture the account has (a spec answers its route itself). */
  previews = new Set<string>();
  /** The changes the server applied, by id (the fuzz test's "reflected"). */
  applied = new Set<string>();

  /** Patterns as src/server/patterns.ts keeps them: their own rev per save and delete, a seq in the same counter. */
  patterns = new Map<string, { id: string; rev: number; seq: number; deleted: boolean; doc: PatternDoc; updatedAt: number }>();

  /** A save over `base` (none: regardless) — refused when the pattern had another save, or a delete, since. */
  savePattern(doc: PatternDoc, base?: number): Answer {
    const now = this.patterns.get(doc.id);
    if (now && base !== undefined && now.rev !== base) return { status: 409, body: now.deleted ? { rev: now.rev, deleted: true } : { rev: now.rev, doc: now.doc, updatedAt: now.updatedAt } };
    const row = { id: doc.id, rev: (now?.rev ?? 0) + 1, seq: ++this.seq, deleted: false, doc, updatedAt: Date.now() };
    this.patterns.set(doc.id, row);
    return { status: 200, body: { rev: row.rev, updatedAt: row.updatedAt } };
  }

  deletePattern(id: string) {
    const now = this.patterns.get(id);
    if (now && !now.deleted) this.patterns.set(id, { ...now, rev: now.rev + 1, seq: ++this.seq, deleted: true, updatedAt: Date.now() });
  }

  private summaryOf(p: { id: string; doc: PatternDoc; updatedAt: number }) {
    return { id: p.id, name: p.doc.name, w: p.doc.w, h: p.doc.h, updatedAt: p.updatedAt, hasPreview: this.previews.has(p.id) };
  }

  listPatterns() {
    return [...this.patterns.values()].filter((p) => !p.deleted).map((p) => this.summaryOf(p));
  }

  private sent(r: Row): SyncRecord {
    const out: SyncRecord = { ...r };
    if (this.noTimes) delete out.updatedAt;
    return out;
  }

  private key = (k: string, id: string) => `${k}/${id}`;

  pull(since: number, limit = this.page): PullPage {
    const records = [...this.rows.values()].map((r) => ({ seq: r.seq, record: r, pattern: null }));
    const patterns = [...this.patterns.values()].map((p) => ({ seq: p.seq, record: null, pattern: { id: p.id, rev: p.rev, seq: p.seq, deleted: p.deleted, header: null, ...(p.deleted ? {} : { summary: this.summaryOf(p) }) } }));
    const all = [...records, ...patterns].filter((r) => r.seq > since).sort((a, b) => a.seq - b.seq);
    const page = all.slice(0, limit);
    return { records: page.flatMap((r) => (r.record ? [this.sent(r.record)] : [])), patterns: page.flatMap((r) => (r.pattern ? [r.pattern] : [])), next: page.length ? page[page.length - 1]!.seq : since, more: all.length > limit, ...(since === 0 ? { total: all.length } : {}) };
  }

  push(kind: ItemKindId, id: string, data: Item | null, baseRev: number, changeIds: string[], clientId: string): Answer {
    // as the real route (`badId`): an id it can't store is refused
    if (!isItemId(id)) return { status: 400, body: { error: "invalid" } };
    const now = this.rows.get(this.key(kind, id)), changeId = changeIds[changeIds.length - 1]!;
    const plain = (r: Row): SyncRecord => this.sent(r);
    if (now && now.recent.includes(changeId)) return { status: 200, body: plain(now) };
    if ((now?.rev ?? 0) !== baseRev) return { status: 409, body: { error: "conflict", ...(now ? { record: plain(now) } : {}) } };
    if (data === null && (!now || now.deleted)) return now ? { status: 200, body: plain(now) } : { status: 404, body: { error: "gone" } };
    const clean = data === null ? null : ITEM_KINDS[kind].clean(data, { prev: now?.data as Record<string, unknown> | null });
    if (data !== null && !clean) return { status: 400, body: { error: "invalid" } };
    const row: Row = {
      kind, id, v: 1, rev: (now?.rev ?? 0) + 1, seq: ++this.seq, data: clean as Item | null, deleted: data === null, parent: null,
      changedBy: clientId, changeId, appVersion: "test", updatedAt: Date.now(), recent: [...[...changeIds].reverse(), ...(now?.recent ?? []).filter((c) => !changeIds.includes(c))].slice(0, 50),
    };
    this.rows.set(this.key(kind, id), row);
    changeIds.forEach((c) => this.applied.add(c));
    // what belonged to it goes with it (a project's progress days), each with its own rev and seq
    const children: readonly string[] = data === null ? ((ITEM_KINDS[kind] as { children?: readonly string[] }).children ?? []) : [];
    for (const [k, r] of this.rows)
      if (children.includes(r.kind) && !r.deleted && (r.data as { project?: string }).project === id)
        this.rows.set(k, { ...r, rev: r.rev + 1, seq: ++this.seq, deleted: true, changedBy: clientId, updatedAt: Date.now() });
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
