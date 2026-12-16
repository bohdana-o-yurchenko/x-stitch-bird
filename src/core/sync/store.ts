import type { ItemKindId } from "../items/items";
import type { Entry, Item } from "./rebase";
import type { SyncError } from "./errors";
import type { Notice } from "./notice";
import type { DeviceSeen } from "./records";

/*
 * What the device keeps of the account's records (B68 §7.1, §7.9): one row per item — the server's last confirmed copy
 * and, while changes made here wait, what the person sees (`view`) — the outbox of those changes, the problems set
 * aside, and a little bookkeeping (`meta`). IndexedDB in the browser (persistence/local/ownerDb.ts), memory in tests
 * and where IndexedDB can't be had (§13.1 E3).
 */

export interface Rec {
  kind: ItemKindId;
  id: string;
  rev: number;
  /** The account's copy as last confirmed; null: none (never there, or deleted). */
  server: Item | null;
  /** Only while entries wait: what the person sees — rebase(server, entries) (I2). */
  view?: Item | null;
  changedBy?: string | null;
  v?: number;
}

/** A change set aside (§13.1 C, E5): kept with what it was, so nothing typed is lost; dealt with in Problems. */
export interface Problem {
  key?: number;
  entry: Entry;
  error: SyncError | "repeated";
  at: number;
  /** A merge the person should answer (§13.1 B2–B4), with the copy to bring back; `error` is then "conflict". */
  notice?: Notice;
  /** B3: the changes after `entry` that weren't applied either — kept with it. */
  dropped?: Entry[];
}

export interface Meta {
  /** The highest seq pulled (§7.10). */
  cursor: number;
  /** This database's own id, shared by every tab of the browser (§7.8). */
  clientId: string;
  /** The kinds the cursor has read in full (a kind moving over starts with a full read). */
  kinds: ItemKindId[];
  /** When the last cycle ended well (ms). */
  lastSynced: number | null;
  /** navigator.storage.persist() asked (§20.4). */
  persistAsked: boolean;
  /** The account's devices, as the last pull named them (client id → label). */
  devices: Record<string, string>;
  /** When each last pulled, and what it had not sent (absent in a database from before it). */
  seen?: Record<string, DeviceSeen>;
  /** A full read under way (the first, or after a reset): rows read of all it brings — kept over a reload. */
  reading?: { done: number; total: number | null } | null;
}

export interface Write {
  put?: Rec[];
  addEntries?: Entry[];
  updateEntries?: Entry[];
  removeEntries?: number[];
  addProblems?: Problem[];
  removeProblems?: number[];
  meta?: Partial<Meta>;
}

export interface LocalStore {
  /** Everything, at once (§19 W3: read in bulk, kept in memory). */
  load(): Promise<{ records: Rec[]; outbox: Entry[]; problems: Problem[]; meta: Partial<Meta> }>;
  /** Some records, fresh (another tab may have written them). */
  records(keys: [ItemKindId, string][]): Promise<Rec[]>;
  /** The outbox, fresh, in order. */
  outbox(): Promise<Entry[]>;
  problems(): Promise<Problem[]>;
  /** All of it in one transaction: a change and its outbox entry are written together or not at all (I1). New entries get their keys. */
  write(w: Write): Promise<void>;
  /** Forget everything (Reset this device). */
  clear(): Promise<void>;
  close(): void;
}

export const recKey = (kind: string, id: string) => `${kind}\u0000${id}`;

/** A store in memory: tests, and a browser without IndexedDB (changes then go straight up; nothing kept on reload). */
export class MemoryStore implements LocalStore {
  private recs = new Map<string, Rec>();
  private entries = new Map<number, Entry>();
  private probs = new Map<number, Problem>();
  private meta: Partial<Meta> = {};
  private next = 1;
  /** Fails the next writes (a full disk, a crash in the middle) — tests. */
  failWrites = 0;

  async load() {
    return { records: [...this.recs.values()].map(clone), outbox: await this.outbox(), problems: await this.problems(), meta: { ...this.meta } };
  }
  async records(keys: [ItemKindId, string][]) {
    return keys.flatMap(([k, id]) => (this.recs.has(recKey(k, id)) ? [clone(this.recs.get(recKey(k, id))!)] : []));
  }
  async outbox() {
    return [...this.entries.values()].sort((a, b) => a.key! - b.key!).map(clone);
  }
  async problems() {
    return [...this.probs.values()].sort((a, b) => a.key! - b.key!).map(clone);
  }
  async write(w: Write) {
    if (this.failWrites > 0) {
      this.failWrites--;
      throw new DOMException("The disk is full", "QuotaExceededError");
    }
    for (const r of w.put ?? []) this.recs.set(recKey(r.kind, r.id), clone(r));
    for (const k of w.removeEntries ?? []) this.entries.delete(k);
    for (const e of w.updateEntries ?? []) if (e.key !== undefined && this.entries.has(e.key)) this.entries.set(e.key, clone(e));
    for (const e of w.addEntries ?? []) {
      e.key = this.next++;
      this.entries.set(e.key, clone(e));
    }
    for (const k of w.removeProblems ?? []) this.probs.delete(k);
    for (const p of w.addProblems ?? []) {
      p.key = this.next++;
      this.probs.set(p.key, clone(p));
    }
    if (w.meta) this.meta = { ...this.meta, ...w.meta };
  }
  async clear() {
    this.recs.clear();
    this.entries.clear();
    this.probs.clear();
    this.meta = {};
  }
  close() {}
}

const clone = <T>(v: T): T => structuredClone(v);
