import { changeOf } from "@/core/changes/registry";
import type { ItemKindId } from "@/core/items/items";
import { progressId } from "@/core/projects/progress";
import { backoff, classify, MAX_REDO, MAX_SAME_FAILURE, NOT_SYNCED_AFTER, OFFLINE_AFTER, type Answer, type Outcome } from "@/core/sync/classify";
import { noticesFor, type Notice } from "@/core/sync/notice";
import { baseOf, newChangeId, rebase, type Entry, type Item } from "@/core/sync/rebase";
import type { PullPage, SyncPattern, SyncRecord } from "@/core/sync/records";
import { MAX_PUSH_CHANGES, SCHEMA } from "@/core/sync/schema";
import { recKey, type LocalStore, type Meta, type Problem, type Rec } from "@/core/sync/store";

/*
 * The records engine on a device (B68 §7): the person's changes are written here at once — the item and its outbox
 * entry in one transaction — and the sync cycle runs behind: pull what changed since the cursor, merge it with what
 * waits (redo the waiting changes on the newer copy), push the outbox in order. Only one tab runs the cycle (the
 * leader); the others write into the same outbox and hear what changed. Every failure is kept and said (§13), never a
 * silent loss.
 */

export interface Transport {
  pull(since: number, o: { pending: number }): Promise<Answer>;
  /** `changeIds`: every change the push carries, oldest first (the last one names the push). */
  put(kind: ItemKindId, id: string, data: Item, baseRev: number, changeIds: string[]): Promise<Answer>;
  del(kind: ItemKindId, id: string, baseRev: number, changeIds: string[]): Promise<Answer>;
}

export type SyncState = "loading" | "synced" | "syncing" | "offline" | "notSynced" | "attention";

export interface SyncStatus {
  state: SyncState;
  /** Changes not confirmed by the account yet, in all and by kind. */
  pending: number;
  pendingByKind: Partial<Record<ItemKindId, number>>;
  problems: number;
  lastSynced: number | null;
  /** The whole sync stopped (§13.1 D): signed out, or the app is older than the account's data. */
  stopped: "session" | "update_app" | null;
  /** The first full read hasn't finished: a kind's list isn't whole yet. */
  firstPull: boolean;
  /** …and the last try at it failed: the page says so, with Try again (§17.2). */
  firstPullFailed: boolean;
  /** That full read (the first, or after a reset): rows read so far of all it brings (null: not known yet). */
  loading: { done: number; total: number | null } | null;
}

/** Something the person should hear of (a toast, and the Problems list). */
export type SyncEvent = { type: "notice"; notice: Notice } | { type: "problem"; problem: Problem } | { type: "stopped"; why: "session" | "update_app" };

export interface EngineOptions {
  store: LocalStore;
  transport: Transport;
  /** The kinds kept here (moved to the engine); the pull's other kinds are left to their old stores. */
  kinds: readonly ItemKindId[];
  /** Is the browser online, by its own word (navigator.onLine). */
  online?: () => boolean;
  now?: () => number;
  random?: () => number;
  /** Timers (tests drive them). */
  setTimeout?: (f: () => void, ms: number) => unknown;
  clearTimeout?: (t: unknown) => void;
  /** Debounce after a change before syncing. */
  syncAfter?: number;
  /** Another tab's news: a message to the others, and how this one hears theirs (BroadcastChannel). */
  channel?: { post(m: unknown): void; listen(f: (m: unknown) => void): () => void };
  /** Runs `lead` once this tab holds the sync lock (navigator.locks); absent: always the leader. */
  lock?: (lead: () => void) => void;
  /** A guest's database (§7.1): kept here only, never synced — until it's adopted at sign-in. */
  localOnly?: boolean;
  /** The pull's pattern rows (their own protocol — the engine only passes them on). A throw: the page is read again. */
  onPatterns?: (rows: SyncPattern[]) => Promise<unknown>;
  /**
   * A whole read of the account's patterns (the first pull, or after a reset — its tombstones may have been purged
   * meanwhile): the ids it has now, to drop what it no longer has (mobile 1.9).
   */
  onPatternsFull?: (live: string[]) => Promise<unknown>;
}

type Listener = (kinds: ReadonlySet<ItemKindId>) => void;

export class SyncEngine {
  private recs = new Map<string, Rec>();
  private outboxCache: Entry[] = [];
  private problemList: Problem[] = [];
  private meta: Meta = { cursor: 0, clientId: "", kinds: [], lastSynced: null, persistAsked: false, devices: {} };
  private listeners = new Set<Listener>();
  private eventListeners = new Set<(e: SyncEvent) => void>();
  private statusListeners = new Set<() => void>();
  private running = false;
  private again = false;
  private timer: unknown = null;
  private failures = 0;
  private connectFailures = 0;
  private failingSince: number | null = null;
  /** Cycles in which the server failed on an item (a 5xx), in a row, by its key. */
  private itemFailures = new Map<string, number>();
  private stopped: SyncStatus["stopped"] = null;
  /** The stop already told: tried again and stopped the same way, it isn't news. */
  private told: SyncStatus["stopped"] = null;
  private leader: boolean;
  private closed = false;
  private loaded = false;
  private firstPullDone = false;
  private readonly now: () => number;
  private readonly kinds: Set<ItemKindId>;
  private statusCache: SyncStatus | null = null;
  private unlisten: (() => void) | null = null;
  /** A reset under way: no cycle starts. */
  private resetting = false;
  /** Resolved when no cycle runs. */
  private idle: Promise<void> = Promise.resolve();
  /** Resets this tab asked the leader for, by id. */
  private resetWaits = new Map<string, () => void>();
  /** What the other tabs say is heard in order (a page's records before the word that the read is whole). */
  private hearing: Promise<unknown> = Promise.resolve();
  /** Resolved once the local database is read. */
  readonly ready: Promise<void>;

  constructor(private o: EngineOptions) {
    this.now = o.now ?? Date.now;
    this.kinds = new Set(o.kinds);
    this.leader = !o.lock;
    this.ready = this.load();
  }

  // ——— reading ———

  private async load() {
    const { records, outbox, problems, meta } = await this.o.store.load();
    for (const r of records) this.recs.set(recKey(r.kind, r.id), r);
    this.outboxCache = outbox;
    this.problemList = problems;
    this.meta = { cursor: 0, clientId: "", kinds: [], lastSynced: null, persistAsked: false, devices: {}, ...meta };
    // a kind not read in full yet (moved over since the last pull): everything is read again from 0
    const missing = [...this.kinds].filter((k) => !this.meta.kinds.includes(k));
    const fresh: Partial<Meta> = {};
    if (!this.meta.clientId) fresh.clientId = `c-${newChangeId()}`;
    if (missing.length) fresh.cursor = 0;
    if (Object.keys(fresh).length) {
      this.meta = { ...this.meta, ...fresh };
      await this.o.store.write({ meta: fresh });
    }
    this.firstPullDone = !missing.length || !!this.o.localOnly;
    this.loaded = true;
    if (this.o.localOnly) {
      this.changed(new Set(this.kinds));
      return;
    }
    this.unlisten = this.o.channel?.listen((m) => {
      this.hearing = this.hearing.then(() => this.hear(m)).catch(() => {});
    }) ?? null;
    if (this.o.lock)
      this.o.lock(() => {
        this.leader = true;
        this.schedule(0);
      });
    else this.schedule(0);
    this.changed(new Set(this.kinds));
  }

  get clientId() {
    return this.meta.clientId;
  }

  private itemsCache = new Map<ItemKindId, Map<string, Item>>();

  /** A kind's items as the person sees them (pending changes in) — the same map until the kind changes (§19 W3). */
  items(kind: ItemKindId): Map<string, Item> {
    const cached = this.itemsCache.get(kind);
    if (cached) return cached;
    const out = new Map<string, Item>();
    for (const r of this.recs.values()) {
      if (r.kind !== kind) continue;
      const v = r.view !== undefined ? r.view : r.server;
      if (v) out.set(r.id, v);
    }
    this.itemsCache.set(kind, out);
    return out;
  }

  get(kind: ItemKindId, id: string): Item | null {
    const r = this.recs.get(recKey(kind, id));
    return r ? (r.view !== undefined ? r.view : r.server) : null;
  }

  /** Whether a kind's list is whole here: read in full once (§17.2: until then, its skeleton). */
  hasKind(kind: ItemKindId): boolean {
    if (this.o.localOnly) return this.loaded && this.kinds.has(kind);
    return this.loaded && (this.firstPullDone || this.meta.kinds.includes(kind));
  }

  subscribe(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  onEvent(l: (e: SyncEvent) => void): () => void {
    this.eventListeners.add(l);
    return () => this.eventListeners.delete(l);
  }

  onStatus(l: () => void): () => void {
    this.statusListeners.add(l);
    return () => this.statusListeners.delete(l);
  }

  private changed(kinds: ReadonlySet<ItemKindId>) {
    kinds.forEach((k) => this.itemsCache.delete(k));
    if (kinds.size) this.listeners.forEach((l) => l(kinds));
    this.statusChanged();
  }

  private statusChanged() {
    this.statusCache = null;
    this.statusListeners.forEach((l) => l());
  }

  private emit(e: SyncEvent) {
    this.eventListeners.forEach((l) => l(e));
  }

  status(): SyncStatus {
    if (this.statusCache) return this.statusCache;
    const pendingByKind: Partial<Record<ItemKindId, number>> = {};
    for (const e of this.outboxCache) pendingByKind[e.kind] = (pendingByKind[e.kind] ?? 0) + 1;
    const online = (this.o.online?.() ?? true) && this.connectFailures < OFFLINE_AFTER;
    const state: SyncState = !this.loaded ? "loading"
      : this.stopped || this.problemList.length ? "attention"
      : !online ? "offline"
      : this.failingSince !== null && this.now() - this.failingSince > NOT_SYNCED_AFTER ? "notSynced"
      : this.running ? "syncing"
      : "synced";
    return (this.statusCache = { state, pending: this.outboxCache.length, pendingByKind, problems: this.problemList.length, lastSynced: this.meta.lastSynced, stopped: this.stopped, firstPull: !this.firstPullDone, firstPullFailed: !this.firstPullDone && (this.failures > 0 || !!this.stopped),
      loading: !this.loaded || this.firstPullDone ? null : (this.meta.reading ?? { done: 0, total: null }) });
  }

  problems(): readonly Problem[] {
    return this.problemList;
  }

  pending(): number {
    return this.outboxCache.length;
  }

  // ——— changing ———

  /**
   * A change made here (§7.3): run on the item as it's seen, written with its outbox entry in one transaction, shown
   * at once, synced behind. "nothing": it has nothing to do; it throws when this device can't store it (E1).
   */
  async apply(kind: ItemKindId, id: string, change: string, args: unknown[]): Promise<"done" | "clamped" | "nothing"> {
    const [r] = await this.applyMany([{ kind, id, change, args }]);
    return r!;
  }

  /** Changes are written one call after another: each runs on what the last one made (I2). */
  private applying: Promise<unknown> = Promise.resolve();

  /** Several changes at once (an order, a finished project's materials): all written in one transaction. */
  applyMany(changes: { kind: ItemKindId; id: string; change: string; args: unknown[] }[]): Promise<("done" | "clamped" | "nothing")[]> {
    const run = this.applying.then(() => this.applyNow(changes));
    this.applying = run.catch(() => {});
    return run;
  }

  private async applyNow(changes: { kind: ItemKindId; id: string; change: string; args: unknown[] }[]): Promise<("done" | "clamped" | "nothing")[]> {
    await this.ready;
    const def = (c: string) => {
      const d = changeOf(c);
      if (!d) throw new Error(`No change ${c}`);
      return d;
    };
    const results: ("done" | "clamped" | "nothing")[] = [], put = new Map<string, Rec>(), add: Entry[] = [];
    for (const c of changes) {
      const key = recKey(c.kind, c.id), rec = put.get(key) ?? this.recs.get(key) ?? { kind: c.kind, id: c.id, rev: 0, server: null };
      const seen = rec.view !== undefined ? rec.view : rec.server;
      const out = def(c.change).run(seen, ...c.args);
      if (out === "nothing") {
        results.push("nothing");
        continue;
      }
      const baseRev = this.outboxCache.find((e) => e.kind === c.kind && e.id === c.id)?.baseRev ?? rec.rev;
      add.push({ kind: c.kind, id: c.id, change: c.change, args: c.args, baseRev, base: baseOf(c.change, seen, c.args), changeId: newChangeId(), at: this.now() });
      put.set(key, { ...rec, view: out.item as Item | null });
      results.push(out.clamped ? "clamped" : "done");
    }
    if (!add.length) return results;
    await this.o.store.write({ put: [...put.values()], addEntries: add });
    for (const [k, r] of put) this.recs.set(k, r);
    this.outboxCache.push(...add);
    this.changed(new Set(changes.map((c) => c.kind)));
    this.o.channel?.post({ t: "changed", keys: [...put.values()].map((r) => [r.kind, r.id]) });
    this.schedule(this.o.syncAfter ?? 400);
    return results;
  }

  // ——— the cycle ———

  /** Runs a cycle soon (after `ms`), unless one is already due sooner. */
  schedule(ms = 0) {
    if (this.closed || this.o.localOnly) return;
    if (!this.leader) {
      if (ms === 0) this.o.channel?.post({ t: "sync" });
      return;
    }
    const st = this.o.setTimeout ?? ((f: () => void, t: number) => setTimeout(f, t));
    const ct = this.o.clearTimeout ?? ((t: unknown) => clearTimeout(t as ReturnType<typeof setTimeout>));
    if (this.timer !== null) ct(this.timer);
    this.timer = st(() => {
      this.timer = null;
      void this.sync();
    }, ms);
  }

  /** One cycle now: pull, merge, push (§7.7). Only the leader runs it. */
  async sync(): Promise<void> {
    await this.ready;
    if (this.closed || !this.leader) return;
    if (this.stopped || this.resetting) return;
    if (this.running) {
      this.again = true;
      return;
    }
    // the browser says it's offline: no request can go, so none is tried (and retried) — it wakes us when it's back
    // ("online", wake()). Counted as a failed try, so what waits for the first pull knows it won't come yet.
    if (this.o.online && !this.o.online()) {
      this.failures = Math.max(this.failures, 1);
      this.failingSince ??= this.now();
      this.statusChanged();
      return;
    }
    this.running = true;
    let end = () => {};
    this.idle = new Promise((r) => (end = r));
    this.statusChanged();
    let wait: number | null = null;
    try {
      // a design row that can't be taken in ends the pull, but what waits here still goes up
      const rows = await this.pullAll().then(() => null, (e: unknown) => {
        if (e instanceof RowsFailed) return e;
        throw e;
      });
      // what went up is read again: the other device's changes made meanwhile, and that nothing waits here any more
      if ((await this.pushAll()) && !rows) await this.pullAll();
      if (rows) throw rows;
      const lastSynced = this.now();
      await this.o.store.write({ meta: { lastSynced } });
      this.meta.lastSynced = lastSynced;
      this.failures = 0;
      this.connectFailures = 0;
      this.failingSince = null;
      this.told = null;
    } catch (e) {
      if (e instanceof Stop) {
        this.stopped = e.why;
        if (this.told !== e.why) this.emit({ type: "stopped", why: e.why });
        this.told = e.why;
      } else {
        // anything else (a full disk) is a failed try too: nothing here is waited for, so nothing would catch it
        if (!(e instanceof Transient)) console.error(e);
        const transient = e instanceof Transient ? e : new Transient(false);
        this.failures++;
        if (transient.offline) this.connectFailures++;
        this.failingSince ??= this.now();
        wait = transient.after ?? backoff(this.failures, this.o.random?.() ?? Math.random());
      }
    } finally {
      this.running = false;
      end();
      this.statusChanged();
      this.postStatus();
    }
    if (this.again) {
      this.again = false;
      this.schedule(0);
    } else if (wait !== null) this.schedule(wait);
    else if (this.outboxCache.length) this.schedule(0);
  }

  private async pullAll() {
    let cursor = this.meta.cursor;
    // a full read again (reset, or a kind moved over): what isn't in it goes, unless changes wait for it
    let seen: Set<string> | null = cursor === 0 && this.recs.size ? new Set() : null;
    // the patterns the account has, when this pull reads them all
    let live: Set<string> | null = cursor === 0 ? new Set() : null;
    // a full read's progress (one begun before a reload goes on from where it was)
    let reading = cursor === 0 ? { done: 0, total: null as number | null } : !this.firstPullDone ? (this.meta.reading ?? null) : null;
    for (;;) {
      const page = await this.call<PullPage>(() => this.o.transport.pull(cursor, { pending: this.outboxCache.length }));
      if (page.reset) {
        cursor = 0;
        seen = new Set();
        live = new Set();
        reading = { done: 0, total: null };
        continue;
      }
      if (!Array.isArray(page.records) || typeof page.next !== "number") throw new Transient(false);
      if (reading) reading = { done: reading.done + page.records.length + (page.patterns?.length ?? 0), total: reading.total ?? (typeof page.total === "number" ? page.total : null) };
      const outbox = await this.o.store.outbox();
      this.outboxCache = outbox;
      const put: Rec[] = [], update: Entry[] = [], remove: number[] = [], kinds = new Set<ItemKindId>(), notices: Notice[] = [];
      const kept: Kept = { add: [], remove: [] };
      for (const r of page.records) {
        if (!this.kinds.has(r.kind)) continue;
        seen?.add(recKey(r.kind, r.id));
        if (r.v > SCHEMA) throw new Stop("update_app");
        const merged = this.merge(r, outbox.filter((e) => e.kind === r.kind && e.id === r.id));
        if (!merged) continue;
        put.push(merged.rec);
        update.push(...merged.update);
        remove.push(...merged.remove);
        notices.push(...merged.notices);
        kept.add.push(...merged.problems.add);
        kept.remove.push(...merged.problems.remove);
        kinds.add(r.kind);
      }
      if (page.patterns?.length && this.o.onPatterns)
        await this.o.onPatterns(page.patterns).catch(() => {
          // the cursor stays: they come again
          throw new RowsFailed(false);
        });
      if (live) for (const row of page.patterns ?? []) if (!row.deleted) live.add(row.id);
      if (!page.more && live && this.o.onPatternsFull)
        await this.o.onPatternsFull([...live]).catch(() => {
          // the cursor stays: asked again
          throw new RowsFailed(false);
        });
      const done = !page.more;
      if (done && seen) {
        for (const [k, r] of this.recs)
          if (!seen.has(k) && this.kinds.has(r.kind) && !outbox.some((e) => recKey(e.kind, e.id) === k) && r.server) {
            put.push({ ...r, server: null, rev: 0 });
            kinds.add(r.kind);
          }
      }
      const meta: Partial<Meta> = { cursor: page.next, ...(done ? { kinds: [...new Set([...this.meta.kinds, ...this.kinds])] } : {}), ...(page.devices ? { devices: page.devices } : {}), ...(page.seen ? { seen: page.seen } : {}), ...(reading ? { reading: done ? null : reading } : {}) };
      await this.o.store.write({ put, updateEntries: update, removeEntries: remove, addProblems: kept.add, removeProblems: kept.remove, meta });
      if (kept.add.length) this.problemList = await this.o.store.problems();
      for (const r of put) this.recs.set(recKey(r.kind, r.id), r);
      this.outboxCache = this.outboxCache.filter((e) => !remove.includes(e.key!)).map((e) => update.find((u) => u.key === e.key) ?? e);
      this.meta = { ...this.meta, ...meta };
      cursor = page.next;
      if (done) this.firstPullDone = true;
      this.changed(kinds);
      if (put.length) this.o.channel?.post({ t: "changed", keys: put.map((r) => [r.kind, r.id]) });
      notices.forEach((n) => this.emit({ type: "notice", notice: n }));
      if (reading) this.postStatus();
      if (done) return;
    }
  }

  /** A newer copy of an item meets what waits for it (§7.7 step 2, §7.9). Null: nothing to store. */
  private merge(r: SyncRecord, entries: Entry[]): { rec: Rec; update: Entry[]; remove: number[]; notices: Notice[]; problems: Kept } | null {
    const local = this.recs.get(recKey(r.kind, r.id));
    const theirs = r.deleted ? null : (r.data as Item | null);
    const rec: Rec = { kind: r.kind, id: r.id, rev: r.rev, server: theirs, changedBy: r.changedBy ?? null, v: r.v };
    if (!entries.length) return { rec, update: [], remove: [], notices: [], problems: { add: [], remove: [] } };
    // our own write coming back
    if (local && r.changedBy === this.meta.clientId && r.rev === local.rev) return null;
    // pushes of ours whose answers were lost: the entries they carried are in this copy already — confirmed here,
    // never redone (§13.1 A6)
    const inAlready = new Set(r.recent ?? (r.changeId ? [r.changeId] : []));
    const confirmed = entries.filter((e) => inAlready.has(e.changeId));
    if (confirmed.length) {
      const rest = entries.filter((e) => !inAlready.has(e.changeId));
      const after = this.merge(r, rest);
      return after ? { ...after, remove: [...after.remove, ...confirmed.map((e) => e.key!)] } : { rec: { ...rec, ...(rest.length ? { view: rebase(theirs, rest).view } : {}) }, update: rest.map((e) => ({ ...e, baseRev: r.rev })), remove: confirmed.map((e) => e.key!), notices: [], problems: { add: [], remove: [] } };
    }
    const before = local ? (local.view !== undefined ? local.view : local.server) : null;
    const rebased = rebase(theirs, entries);
    // a project deleted elsewhere takes its days of progress with it: kept with the notice, for Restore it (mobile 1.8)
    const notices = noticesFor({ item: theirs, rev: r.rev, changedBy: r.changedBy ?? null, ...(r.updatedAt ? { at: r.updatedAt } : {}) }, entries, rebased, this.meta.clientId, before)
      .map((n) => (n.kind === "deletedElsewhere" && n.itemKind === "project" && n.ours && this.daysOf(n.id).length ? { ...n, days: this.daysOf(n.id) } : n));
    const dropped = new Set(rebased.dropped.map((e) => e.key));
    const kept = entries.filter((e) => !dropped.has(e.key));
    return {
      rec: { ...rec, ...(kept.length ? { view: rebased.view } : {}) },
      update: kept.map((e) => ({ ...e, baseRev: r.rev })),
      remove: [...dropped].filter((k): k is number => k !== undefined),
      notices,
      problems: this.keptNotices(notices, entries, rebased.dropped),
    };
  }

  /** A project's days of progress, as this device has them now. */
  private daysOf(project: string): Item[] {
    const out: Item[] = [];
    for (const r of this.recs.values()) {
      const item = r.kind === "progress" ? (r.view !== undefined ? r.view : r.server) : null;
      if (item && item.project === project) out.push(item);
    }
    return out;
  }

  /**
   * The notices that need an answer, as Problems (§13.1 B2–B4, B69 H2): written with the merge, so none is lost with a
   * toast nobody saw. One per item and notice: a newer one takes the older one's place (with what that had dropped).
   */
  private keptNotices(notices: Notice[], entries: Entry[], dropped: Entry[]): Kept {
    const out: Kept = { add: [], remove: [] };
    for (const notice of notices) {
      // nothing to answer: a rule clamped it, or it was removed here as well as there
      if (notice.kind === "clamped" || (notice.kind === "deletedElsewhere" && !notice.ours)) continue;
      const old = this.problemList.find((p) => p.notice?.kind === notice.kind && p.entry.kind === notice.itemKind && p.entry.id === notice.id);
      const mine = notice.kind === "deletedElsewhere" ? dropped : notice.kind === "deletedChanged" ? entries.filter((e) => e.change.endsWith(".remove")) : entries;
      const all = [...(old && notice.kind === "deletedElsewhere" ? [old.entry, ...(old.dropped ?? [])] : []), ...mine];
      const [entry, ...others] = all.filter((e, i) => all.findIndex((x) => x.changeId === e.changeId) === i);
      // an overridden item: with it, the changes that found nothing to do on the newer copy (B69 H2)
      const rest = notice.kind === "deletedElsewhere" ? others : others.filter((e) => dropped.includes(e));
      if (!entry) continue;
      if (old && sameNotice(old.notice!, notice) && (old.dropped?.length ?? 0) === rest.length) continue;
      if (old) out.remove.push(old.key!);
      out.add.push({ entry, error: "conflict", at: this.now(), notice, ...(rest.length ? { dropped: rest } : {}) });
    }
    return out;
  }

  /**
   * Every item in turn; true when something went up. One the server fails on is left for the next cycle and the others
   * go on (then the cycle ends as failed); failing again and again while others get through, it's set aside (E5).
   */
  private async pushAll(): Promise<boolean> {
    const failed = new Map<string, Entry[]>(), accepted = new Set<string>();
    for (let guard = 0; guard < 10_000; guard++) {
      const outbox = await this.o.store.outbox();
      this.outboxCache = outbox;
      const next = outbox.find((e) => !failed.has(recKey(e.kind, e.id)) && !waitsForProject(e, failed));
      if (next) {
        const key = recKey(next.kind, next.id), out = await this.pushItem(next.kind, next.id);
        if (typeof out === "object") {
          failed.set(key, out.failed);
          this.itemFailures.set(key, (this.itemFailures.get(key) ?? 0) + 1);
        } else {
          this.itemFailures.delete(key);
          if (out === "accepted") accepted.add(key);
        }
        continue;
      }
      const stuck = [...failed].find(([key]) => this.itemFailures.get(key)! >= MAX_SAME_FAILURE && [...accepted].some((k) => k !== key));
      if (!stuck) {
        if (failed.size) throw new Transient(false);
        return guard > 0;
      }
      const [key, entries] = stuck, { kind, id } = entries[0]!;
      const [rec = { kind, id, rev: 0, server: null } as Rec] = await this.o.store.records([[kind, id]]);
      await this.setAside(rec, entries, "repeated");
      failed.delete(key);
      this.itemFailures.delete(key);
    }
    return true;
  }

  /**
   * The waiting changes of one item go up as the item they make, over the first one's base rev (§7.7 step 3).
   * `failed`: the server's own error (a 5xx), with what was sent.
   */
  private async pushItem(kind: ItemKindId, id: string): Promise<"accepted" | "done" | { failed: Entry[] }> {
    for (let redo = 0; ; redo++) {
      const [rec = { kind, id, rev: 0, server: null } as Rec] = await this.o.store.records([[kind, id]]);
      const entries = (await this.o.store.outbox()).filter((e) => e.kind === kind && e.id === id).slice(0, MAX_PUSH_CHANGES);
      if (!entries.length) return "done";
      const rebased = rebase(rec.server, entries);
      if (rebased.broken.length) {
        const problems: Problem[] = rebased.broken.map((entry) => ({ entry, error: "repeated", at: this.now() }));
        await this.finish(rec, rec.server, rec.rev, rebased.broken.map((e) => e.key!), problems);
        problems.forEach((p) => this.emit({ type: "problem", problem: p }));
        continue;
      }
      const sent = entries.filter((e) => !rebased.dropped.includes(e));
      const last = sent[sent.length - 1];
      // nothing left to do (made and removed here before it ever went up, or every change dropped)
      if (!last || (rebased.view === null && rec.server === null && rec.rev === 0)) {
        await this.finish(rec, rec.server, rec.rev, entries.map((e) => e.key!), []);
        return "done";
      }
      const baseRev = entries[0]!.baseRev;
      const ids = sent.map((e) => e.changeId);
      const answer = await this.send(() => (rebased.view === null ? this.o.transport.del(kind, id, baseRev, ids) : this.o.transport.put(kind, id, rebased.view, baseRev, ids)));
      if (answer.do === "retry") return { failed: entries };
      if (answer.do === "ok") {
        const r = answer.record;
        await this.finish({ ...rec, changedBy: r.changedBy ?? null, v: r.v }, r.deleted ? null : (r.data as Item), r.rev, entries.map((e) => e.key!), []);
        return "accepted";
      }
      if (answer.do === "conflict") {
        const r = answer.record;
        if (!r) {
          // the server has none of it: as new
          await this.o.store.write({ updateEntries: entries.map((e) => ({ ...e, baseRev: 0 })), put: [{ ...rec, rev: 0, server: null }] });
        } else {
          const theirs = r.deleted ? null : (r.data as Item | null);
          const merged = this.merge(r, entries) ?? { rec: { kind, id, rev: r.rev, server: theirs, view: rebase(theirs, entries).view, changedBy: r.changedBy ?? null, v: r.v }, update: entries.map((e) => ({ ...e, baseRev: r.rev })), remove: [], notices: [], problems: { add: [], remove: [] } };
          await this.o.store.write({ put: [merged.rec], updateEntries: merged.update, removeEntries: merged.remove, addProblems: merged.problems.add, removeProblems: merged.problems.remove });
          if (merged.problems.add.length) this.problemList = await this.o.store.problems();
          this.recs.set(recKey(kind, id), merged.rec);
          merged.notices.forEach((n) => this.emit({ type: "notice", notice: n }));
          this.changed(new Set([kind]));
        }
        if (redo + 1 >= MAX_REDO) throw new Transient(false);
        continue;
      }
      if (answer.do === "refused") {
        // deleting what the server never had: done
        if (answer.error === "gone" && rebased.view === null) {
          await this.finish(rec, null, rec.rev, entries.map((e) => e.key!), []);
          return "done";
        }
        await this.setAside(rec, entries, answer.error);
        return "done";
      }
    }
  }

  /** Changes of an item that can't go up: kept in Problems, the item back to the server's copy (§13.1 C, E5). */
  private async setAside(rec: Rec, entries: Entry[], error: Problem["error"]) {
    const problems: Problem[] = entries.map((entry) => ({ entry, error, at: this.now() }));
    await this.finish(rec, rec.server, rec.rev, entries.map((e) => e.key!), problems);
    problems.forEach((p) => this.emit({ type: "problem", problem: p }));
  }

  /** An item's entries are dealt with: the server's copy stored, entries made after them redone on it (§7.9). */
  private async finish(rec: Rec, answer: Item | null, rev: number, done: number[], problems: Problem[]) {
    const server = answer;
    const left = (await this.o.store.outbox()).filter((e) => e.kind === rec.kind && e.id === rec.id && !done.includes(e.key!));
    const next: Rec = { kind: rec.kind, id: rec.id, rev, server, changedBy: rec.changedBy ?? null, ...(rec.v !== undefined ? { v: rec.v } : {}) };
    if (left.length) next.view = rebase(server, left).view;
    await this.o.store.write({ put: [next], removeEntries: done, updateEntries: left.map((e) => ({ ...e, baseRev: rev })), addProblems: problems });
    this.recs.set(recKey(rec.kind, rec.id), next);
    this.outboxCache = this.outboxCache.filter((e) => !done.includes(e.key!));
    if (problems.length) this.problemList = await this.o.store.problems();
    this.changed(new Set([rec.kind]));
    this.o.channel?.post({ t: "changed", keys: [[rec.kind, rec.id]] });
  }

  /** A push, sorted: transient failures and stops are thrown (they end the cycle) — but the server's own error is the item's: "retry". */
  private async send(req: () => Promise<Answer>): Promise<Exclude<Outcome, { do: "retry" } | { do: "stop" }> | { do: "retry" }> {
    const a = await req().catch((): Answer => ({ thrown: "offline" }));
    const o = classify(a);
    if (o.do === "retry" && o.why === "server") return { do: "retry" };
    if (o.do === "retry") throw new Transient(o.why === "offline" || o.why === "timeout", o.after);
    if (o.do === "stop") throw new Stop(o.error);
    // a 2xx without the stored record (a proxy, an older server's page) isn't an answer to go on: tried again
    if (o.do === "ok" && typeof o.record?.rev !== "number") throw new Transient(false);
    this.connectFailures = 0;
    return o;
  }

  private async call<T>(req: () => Promise<Answer>): Promise<T> {
    const a = await req().catch((): Answer => ({ thrown: "offline" }));
    const o = classify(a);
    if (o.do === "retry") throw new Transient(o.why === "offline" || o.why === "timeout", o.after);
    if (o.do === "stop") throw new Stop(o.error);
    if (o.do !== "ok") throw new Transient(false);
    this.connectFailures = 0;
    return (a as { body: T }).body;
  }

  // ——— problems and their actions (§13.2) ———

  /** A set-aside change tried again: back in the outbox, over the item's rev now. */
  async retryProblem(key: number) {
    const p = this.problemList.find((x) => x.key === key);
    if (!p) return;
    const rec = this.recs.get(recKey(p.entry.kind, p.entry.id));
    await this.o.store.write({ removeProblems: [key], addEntries: [{ ...p.entry, key: undefined, baseRev: rec?.rev ?? 0 } as Entry] });
    await this.reloadFromStore([[p.entry.kind, p.entry.id]]);
    this.schedule(0);
  }

  /**
   * A kept notice answered: theirs taken (B2), Restore it (B3), Undo delete (B4) — a new change of the item's own kind.
   * It throws when this device can't store it; the notice stays then. After a conflict (B2) it gives the way back:
   * mine again, and the question with it (redesign L9).
   */
  async answerProblem(key: number): Promise<(() => Promise<void>) | null> {
    await this.ready;
    const problem = this.problemList.find((x) => x.key === key), n = problem?.notice;
    if (!n || n.kind === "clamped") return null;
    const before = this.get(n.itemKind, n.id);
    let item = n.kind === "deletedElsewhere" ? n.ours : n.theirs;
    // only the fields both set go back to theirs: what was done here since stays
    if (n.kind === "overridden") {
      if (before) item = { ...before, ...Object.fromEntries(n.fields.map((f) => [f, n.theirs[f]])) } as Item;
    }
    if (item) await this.apply(n.itemKind, n.id, `${n.itemKind}.put`, [item]);
    // a project comes back with its days of progress (mobile 1.8)
    if (item && n.kind === "deletedElsewhere") for (const day of n.days ?? []) await this.apply("progress", day.id, "progress.put", [day]);
    await this.discardProblem(key);
    if (n.kind !== "overridden" || !before) return null;
    return async () => {
      const now = this.get(n.itemKind, n.id);
      // what was changed since the answer stays
      const back = now ? n.fields.filter((f) => JSON.stringify(now[f] ?? null) === JSON.stringify(n.theirs[f] ?? null)) : [];
      if (now && back.length) await this.apply(n.itemKind, n.id, `${n.itemKind}.put`, [{ ...now, ...Object.fromEntries(back.map((f) => [f, before[f]])) }]);
      await this.askAgain(problem!);
    };
  }

  /** A conflict (B2) answered with what is here already: only the question goes. Gives the way back to it. */
  async keepProblem(key: number): Promise<(() => Promise<void>) | null> {
    await this.ready;
    const problem = this.problemList.find((x) => x.key === key);
    if (!problem) return null;
    await this.discardProblem(key);
    return () => this.askAgain(problem);
  }

  /** An answered question back in Problems — unless its item is gone, or a newer one about it is there. */
  private async askAgain(p: Problem) {
    const { kind, id } = p.entry;
    if (!this.get(kind, id) || this.problemList.some((x) => x.notice?.kind === p.notice?.kind && x.entry.kind === kind && x.entry.id === id)) return;
    await this.o.store.write({ addProblems: [{ ...p, key: undefined }] });
    this.problemList = await this.o.store.problems();
    this.statusChanged();
    this.o.channel?.post({ t: "problems" });
  }

  /** A set-aside change dropped for good — the only way one ever is (asked first, in the UI). */
  async discardProblem(key: number) {
    await this.o.store.write({ removeProblems: [key] });
    this.problemList = await this.o.store.problems();
    this.statusChanged();
    this.o.channel?.post({ t: "problems" });
  }

  /** Signed in again, or the app reloaded: the sync goes on. */
  resume() {
    this.stopped = null;
    this.statusChanged();
    this.schedule(0);
  }

  /** The browser is back online, the tab is shown again, Sync now. */
  wake() {
    this.connectFailures = 0;
    this.failures = 0;
    this.statusChanged();
    this.schedule(0);
  }

  /**
   * Reset this device (§11.3): the local copy wiped and read again; nothing waiting is kept (the UI asks first). Done by
   * the tab that syncs (another one's cycle would write its cursor over the wiped copy): asked over the channel from
   * any other, and every tab forgets what it held. Resolves once the copy is wiped; the read shows in `status().loading`.
   */
  async reset() {
    await this.ready;
    if (this.leader || !this.o.channel) return this.resetHere();
    const id = newChangeId(), channel = this.o.channel;
    return new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.resetWaits.delete(id);
        reject(new Error("No tab answered the reset"));
      }, 30_000);
      this.resetWaits.set(id, () => {
        clearTimeout(timer);
        resolve();
      });
      channel.post({ t: "reset", id });
    });
  }

  private async resetHere(id?: string) {
    this.resetting = true;
    try {
      // what's being written, and the cycle under way, end first
      await this.applying;
      await this.idle;
      await this.o.store.clear();
      await this.o.store.write({ meta: { clientId: this.meta.clientId, cursor: 0, kinds: [], reading: { done: 0, total: null } } });
    } finally {
      this.resetting = false;
    }
    this.failures = 0;
    this.connectFailures = 0;
    this.failingSince = null;
    this.forget();
    this.o.channel?.post({ t: "wiped", id });
    this.schedule(0);
  }

  /** The copy in memory dropped (the store was wiped): every list waits for the read again. */
  private forget() {
    this.recs.clear();
    this.outboxCache = [];
    this.problemList = [];
    this.itemFailures.clear();
    this.meta = { ...this.meta, cursor: 0, kinds: [], lastSynced: null, reading: { done: 0, total: null } };
    this.firstPullDone = false;
    this.changed(new Set(this.kinds));
  }

  /** What the other tabs keep in step with: how far the account is read, when it last synced. */
  private postStatus() {
    const { cursor, kinds, lastSynced, reading, devices, seen } = this.meta;
    this.o.channel?.post({ t: "status", meta: { cursor, kinds, lastSynced, reading, devices, seen }, firstPullDone: this.firstPullDone });
  }

  // ——— other tabs ———

  private async hear(m: unknown) {
    const msg = m as { t?: string; keys?: [ItemKindId, string][]; id?: string; meta?: Partial<Meta>; firstPullDone?: boolean };
    if (msg.t === "reset" && this.leader) return this.resetHere(msg.id);
    if (msg.t === "wiped") {
      if (!this.leader) this.forget();
      if (msg.id) this.resetWaits.get(msg.id)?.();
      return;
    }
    if (msg.t === "sync" && this.leader) this.schedule(this.o.syncAfter ?? 400);
    if (msg.t === "changed" && msg.keys) {
      await this.reloadFromStore(msg.keys);
      if (this.leader) this.schedule(this.o.syncAfter ?? 400);
    }
    if (msg.t === "problems" || (msg.t === "status" && !this.leader)) {
      this.outboxCache = await this.o.store.outbox();
      this.problemList = await this.o.store.problems();
      // how far the leader has read: a list becomes whole here when it's whole there
      if (msg.t === "status" && msg.meta) {
        const was = this.firstPullDone;
        this.meta = { ...this.meta, ...msg.meta };
        this.firstPullDone = !!msg.firstPullDone;
        if (was !== this.firstPullDone) return this.changed(new Set(this.kinds));
      }
      this.statusChanged();
    }
  }

  private async reloadFromStore(keys: [ItemKindId, string][]) {
    const fresh = await this.o.store.records(keys);
    for (const r of fresh) this.recs.set(recKey(r.kind, r.id), r);
    this.outboxCache = await this.o.store.outbox();
    this.problemList = await this.o.store.problems();
    this.changed(new Set(keys.map(([k]) => k)));
  }

  close() {
    this.closed = true;
    if (this.timer !== null) (this.o.clearTimeout ?? ((t: unknown) => clearTimeout(t as ReturnType<typeof setTimeout>)))(this.timer);
    this.unlisten?.();
    this.o.store.close();
  }

  /** What a device calls itself (for notices: "Also changed on iPhone · Safari"); null when it never said. */
  deviceName(clientId: string | null): string | null {
    return (clientId && this.meta.devices[clientId]) || null;
  }

  /** The account's other devices worth showing (see `shownDevices`), as the last pull saw them: newest first. */
  otherDevices(now = Date.now()): OtherDevice[] {
    const seen = this.meta.seen ?? {};
    return shownDevices(Object.entries(this.meta.devices)
      .filter(([id]) => id !== this.meta.clientId)
      .map(([id, label]) => ({ id, label, at: seen[id]?.at ?? null, pending: seen[id]?.pending ?? 0 })), now);
  }

  /**
   * The regular look for what other devices changed (§7.7): a cycle now, unless one runs or is already due. Never cuts
   * a back-off short, nor runs while stopped, offline or resetting (those wait for their own wake). Another tab asks
   * the one that syncs.
   */
  poll() {
    if (this.closed || this.o.localOnly || this.stopped || this.resetting) return;
    if (this.running || this.timer !== null || this.failures > 0) return;
    if (this.o.online && !this.o.online()) return;
    this.schedule(0);
  }

  /** The browser went offline (or back): the status says so at once. */
  poke() {
    this.statusChanged();
  }

  /** Everything kept of these kinds, as seen (adoption at sign-in reads the guest's). */
  all(kinds: readonly ItemKindId[]): { kind: ItemKindId; item: Item }[] {
    return kinds.flatMap((kind) => [...this.items(kind).values()].map((item) => ({ kind, item })));
  }

  /** Whether any of these items still wait for the account (adopted ones, before the guest's copy goes). */
  waiting(keys: readonly [ItemKindId, string][]): boolean {
    return this.outboxCache.some((e) => keys.some(([k, id]) => e.kind === k && e.id === id));
  }

  /** Forget all of it (the guest's database, once adopted). */
  async clear() {
    await this.o.store.clear();
    this.recs.clear();
    this.outboxCache = [];
    this.itemsCache.clear();
    this.changed(new Set(this.kinds));
  }

  /** Bookkeeping the device keeps (tests). */
  metaNow(): Readonly<Meta> {
    return this.meta;
  }
}

/** The same thing told again: the times alone (another save of the same values) don't make it news. */
const sameNotice = (a: Notice, b: Notice) => {
  const plain = (n: Notice) => JSON.stringify({ ...n, at: undefined, mineAt: undefined });
  return plain(a) === plain(b);
};

/** Kept notices to write with a merge: the new ones, and the older ones they replace. */
type Kept = { add: Problem[]; remove: number[] };

/** A day of progress whose project failed in this cycle: it goes after it (the server keeps a day by its project). */
const waitsForProject = (e: Entry, failed: ReadonlyMap<string, Entry[]>) =>
  e.kind === "progress" && [...failed.values()].some(([f]) => f!.kind === "project" && e.id.startsWith(progressId(f!.id, "")));

class Transient extends Error {
  constructor(readonly offline: boolean, readonly after?: number) {
    super("transient");
  }
}

/** The designs' rows of a pull couldn't be taken in here (`onPatterns`, `onPatternsFull`). */
class RowsFailed extends Transient {}

class Stop extends Error {
  constructor(readonly why: "session" | "update_app") {
    super(why);
  }
}

export interface OtherDevice {
  id: string;
  label: string;
  /** When it last pulled (null: not known — a pull from before this was sent). */
  at: number | null;
  /** What it had not sent then. */
  pending: number;
}

/** A device not seen for this long is left out of the list (it's most likely a browser copy cleared since). */
export const DEVICE_STALE = 30 * 864e5;

/**
 * The devices worth showing: a "device" is one browser's storage at one address, so the same computer becomes a new one
 * after its site data is cleared or at another address — and the old one never says it's gone. Left out: not seen for
 * 30 days, and an older one with the same name as a newer one. One with changes waiting always stays (they'd be lost).
 * Newest first.
 */
export function shownDevices(list: OtherDevice[], now: number): OtherDevice[] {
  const newest = new Set<string>();
  const sorted = [...list].sort((a, b) => (b.at ?? 0) - (a.at ?? 0));
  return sorted.filter((d) => {
    if (d.pending > 0) return true;
    if (d.at !== null && now - d.at > DEVICE_STALE) return false;
    if (newest.has(d.label)) return false;
    newest.add(d.label);
    return true;
  });
}
