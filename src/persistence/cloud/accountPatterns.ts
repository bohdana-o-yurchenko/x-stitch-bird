import type { PatternFile } from "@/core/formats/json/serialize";
import type { AccountCopy, PatternRepository, PatternSummary, PictureSync, SaveOptions } from "../ports";
import { patternBooks, patternsReady } from "../local/patternDb";
import type { PatternHeader } from "@/core/pattern/header";
import { patternEvents } from "./patternEvents";

/*
 * Patterns in the signed-in user's account (SPEC §15.23), through the app's own API (/api/patterns). Local-first:
 * this browser stays the working copy; while signed in, every save also goes to the account, and the Open dialog
 * lists both. Signed out, nothing here runs.
 */

/** Set by the editor when someone signs in or out. */
let signedIn = false;
export const account = {
  get signedIn() {
    return signedIn;
  },
  /** Signing in or out: the answers read for whoever was here before are forgotten. */
  set signedIn(v: boolean) {
    if (v !== signedIn) changed();
    signedIn = v;
  },
};

type CloudSummary = Omit<PatternSummary, "where">;

/**
 * Deletes made here that the account hasn't heard of (offline, or the request failed): the pattern is gone from this
 * device and from every list meanwhile, and the delete goes up on reconnect / with the next catch-up. A 404 counts as
 * done. Kept in the owner's database with the other account-only books (mobile plan 1.2).
 */
export const pendingDeletes = {
  all(): string[] {
    return patternBooks.get<string[]>("pendingDeletes") ?? [];
  },
  add(id: string) {
    if (!this.all().includes(id)) counting(() => patternBooks.set("pendingDeletes", [...this.all(), id]));
  },
  drop(id: string) {
    const rest = this.all().filter((x) => x !== id);
    if (rest.length !== this.all().length) counting(() => patternBooks.set("pendingDeletes", rest.length ? rest : undefined));
  },
};

/**
 * Per pattern, what this browser knows of the account's copy (SPEC §15.34): its revision (null: not known), and
 * whether this browser's copy has changes the account hasn't taken (offline, or refused as made over an older one).
 */
export interface AccountRev {
  rev: number | null;
  pending?: boolean;
}

// kept in the owner's database with the patterns (B68 step D; was localStorage `accountRevs`)
export const accountRevs = {
  all(): Record<string, AccountRev> {
    return { ...(patternBooks.get<Record<string, AccountRev>>("accountRevs") ?? {}) };
  },
  get(id: string): AccountRev | null {
    return this.all()[id] ?? null;
  },
  set(id: string, r: AccountRev | null) {
    const all = this.all();
    if (r) all[id] = r;
    else delete all[id];
    counting(() => patternBooks.set("accountRevs", all));
  },
  /** This browser has changes the account didn't take. */
  markPending(id: string) {
    this.set(id, { rev: this.get(id)?.rev ?? null, pending: true });
  },
};

/** Patterns whose changes (or delete) the account hasn't taken yet: for the sync panel. */
export function patternsWaiting(): number {
  const ids = new Set(pendingDeletes.all());
  for (const [id, r] of Object.entries(accountRevs.all())) if (r.pending) ids.add(id);
  return ids.size;
}

/** Says it when the number of patterns waiting for the account changes: the status and sign-out count them. */
function counting(write: () => void) {
  const before = patternsWaiting();
  write();
  if (patternsWaiting() !== before) patternEvents.emit({ type: "waiting" });
}

/**
 * The account's list as this device has it (B69 M9): from the last time it was asked and the pull's pattern rows, so
 * the lists don't wait for the server. Undefined: never read here.
 */
export const accountList = {
  get(): Record<string, CloudSummary> | undefined {
    return patternBooks.get<Record<string, CloudSummary>>("accountList");
  },
  set(next: Record<string, CloudSummary> | undefined) {
    // said only when it differs: the lists read again on it
    if (JSON.stringify(next) === JSON.stringify(this.get())) return;
    patternBooks.set("accountList", next);
    patternEvents.emit({ type: "list" });
  },
  /** One entry as it is now — only in a list already read whole. */
  put(entry: CloudSummary) {
    const all = this.get();
    if (all) this.set({ ...all, [entry.id]: entry });
  },
  remove(id: string) {
    const all = this.get();
    if (!all?.[id]) return;
    const next = { ...all };
    delete next[id];
    this.set(next);
  },
};

export type AccountSave = { ok: true; rev: number } | { ok: false; conflict?: AccountCopy; limit?: number; tooBig?: boolean };

/**
 * The biggest pattern sent to the account (B69 M6): a function takes a request body of at most 4.5 MB, and a bigger
 * one would be refused before reaching the app — so it isn't sent, and the person is told. (The biggest chart the app
 * makes, 500 × 500, is about 1 MB.)
 */
export const MAX_UPLOAD = 4_000_000;

/** What the account holds against its limits (SPEC §15.35). */
export interface AccountUsage {
  patterns: number;
  maxPatterns: number;
  /** The space used, bytes: references and project files together (BACKLOG B62: one pool). */
  photos: number;
  maxPhotos: number;
  /** Of it: what patterns use; what only projects use (their photos and pattern files). Absent from an older server. */
  references?: number;
  projectFiles?: number;
  plan?: "free" | "pro";
}

/** The account itself (SPEC §15.38). */
export const accountApi = {
  /** Deletes the account and everything in it; `email` typed to confirm. False when refused or unreachable. */
  async remove(email: string): Promise<boolean> {
    try {
      const res = await fetch("/api/account", { method: "DELETE", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email }) });
      if (res.ok) account.signedIn = false;
      return res.ok;
    } catch {
      return false;
    }
  },
};

/**
 * A read several pages ask for as they open (the patterns list, the usage): one request shared by everyone asking at
 * the same time, and its answer reused for a few seconds — moving between pages (and React's dev double effects)
 * would otherwise ask again on every click. Failed answers (null) aren't kept. Forgotten when this browser changes
 * the account's patterns.
 */
const FRESH_MS = 10_000;
function shared<T>(read: () => Promise<T | null>) {
  let kept: { at: number; value: Promise<T | null> } | null = null;
  return {
    get(): Promise<T | null> {
      if (kept && Date.now() - kept.at < FRESH_MS) return kept.value;
      const value = read();
      const mine = (kept = { at: Date.now(), value });
      // a failure isn't an answer to keep: the next asker tries again
      void value.then((v) => v === null && kept === mine && (kept = null), () => kept === mine && (kept = null));
      return value;
    },
    forget() {
      kept = null;
    },
  };
}

const usageRead = shared(async (): Promise<AccountUsage | null> => {
  try {
    const res = await fetch("/api/usage", { credentials: "same-origin" });
    return res.ok ? ((await res.json()) as AccountUsage) : null;
  } catch {
    return null;
  }
});

export const accountUsageApi = {
  async get(): Promise<AccountUsage | null> {
    if (!account.signedIn) return null;
    return usageRead.get();
  },
  /** Asks the server again next time (something counted in the usage changed). */
  forget: () => usageRead.forget(),
};

const listRead = shared(async (): Promise<CloudSummary[] | null> => {
  const res = await call("");
  if (!res) return null;
  await patternsReady();
  // what was deleted here and not yet told stays hidden
  const gone = new Set(pendingDeletes.all());
  const list = ((await res.json()) as CloudSummary[]).filter((c) => !gone.has(c.id));
  if (account.signedIn && Array.isArray(list)) accountList.set(Object.fromEntries(list.map((c) => [c.id, c])));
  return list;
});

/** The account's patterns changed from here: the next reads ask the server. Exported for tests. */
export function changed() {
  listRead.forget();
  usageRead.forget();
}

async function call(path: string, init?: RequestInit): Promise<Response | null> {
  if (!account.signedIn) return null;
  try {
    const res = await fetch(`/api/patterns${path}`, { credentials: "same-origin", ...init });
    if (res.status === 401) account.signedIn = false;
    return res.ok ? res : null;
  } catch {
    // offline: the browser copy carries on
    return null;
  }
}

/** One request at a time per pattern: the next save starts, and reads its base, once the one before has ended. */
const saves = new Map<string, Promise<unknown>>();
function inTurn<T>(id: string, f: () => Promise<T>): Promise<T> {
  const run = (saves.get(id) ?? Promise.resolve()).then(f, f);
  saves.set(id, run);
  const end = () => void (saves.get(id) === run && saves.delete(id));
  run.then(end, end);
  return run;
}

/**
 * The last copy this page tried to save. Met in the account over a newer revision than the page knows, it is this
 * browser's own change, gone up by the catch-up (maybe another tab's) or by a save still on its way: nobody else's work.
 */
let tried: PatternFile | null = null;
/** The same drawing: keys in one order (the database keeps its own), the time spent left out. */
function sameDoc(a: PatternFile, b: PatternFile): boolean {
  const text = (d: PatternFile) => JSON.stringify({ ...d, spent: 0 }, (_k, v: unknown) => (v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([x], [y]) => (x < y ? -1 : x > y ? 1 : 0))) : v));
  return text(a) === text(b);
}

/** The time an answer says, when it says one (ms): a server from before 26 Dec 2026 doesn't (redesign L10). */
const savedAt = (v: unknown): { updatedAt?: number } => (typeof v === "number" && Number.isFinite(v) && v > 0 ? { updatedAt: v } : {});

/** Per pattern, the revision a save was refused over: the catch-up doesn't send it over that one again (always refused). */
const refusedOver = new Map<string, number>();

/** One save, in its turn; `before`: the copy this page tried to save before it. */
async function send(doc: PatternFile, o: SaveOptions, before: PatternFile | null): Promise<AccountSave> {
  if (!account.signedIn) return { ok: false };
  await patternsReady();
  // saved again after a delete not yet told: the save wins (the pattern is back)
  pendingDeletes.drop(doc.id);
  const base = o.base === undefined ? accountRevs.get(doc.id)?.rev ?? null : o.base;
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (base !== null) headers["x-base-rev"] = String(base);
  if (o.window) headers["x-window"] = o.window;
  const body = JSON.stringify(doc);
  if (new Blob([body]).size > MAX_UPLOAD) {
    // kept as changes the account doesn't have: never trimmed from here
    accountRevs.markPending(doc.id);
    return { ok: false, tooBig: true };
  }
  try {
    const res = await fetch(`/api/patterns/${encodeURIComponent(doc.id)}`, { method: "PUT", credentials: "same-origin", headers, body });
    changed();
    if (res.status === 401) account.signedIn = false;
    if (res.ok) {
      const { rev } = (await res.json()) as { rev: number };
      accountRevs.set(doc.id, { rev });
      const had = accountList.get()?.[doc.id];
      accountList.put({ ...had, id: doc.id, name: doc.name, w: doc.w, h: doc.h, updatedAt: Date.now(), hasPreview: had?.hasPreview ?? false, ...(doc.meta?.designer ? { designer: doc.meta.designer } : {}) });
      return { ok: true, rev };
    }
    accountRevs.markPending(doc.id);
    if (res.status === 403) return { ok: false, limit: ((await res.json().catch(() => ({}))) as { max?: number }).max ?? 0 };
    if (res.status !== 409) return { ok: false };
    const theirs = (await res.json()) as AccountCopy & { deleted?: boolean };
    if (!theirs.deleted) {
      // this page's own change before this one: over it (the same as this one: the editor settles it, nothing to send)
      if (before && o.base !== theirs.rev && sameDoc(theirs.doc, before) && !sameDoc(theirs.doc, doc)) return await send(doc, { ...o, base: theirs.rev }, null);
      if (base !== null) refusedOver.set(doc.id, base);
      return { ok: false, conflict: { rev: theirs.rev, doc: theirs.doc, ...savedAt(theirs.updatedAt) } };
    }
    // deleted on another device since this change's revision: the change wins (B69 D2) — saved over the delete
    if (o.base === theirs.rev) return { ok: false };
    const again = await send(doc, { ...o, base: theirs.rev }, null);
    if (again.ok) patternEvents.emit({ type: "revived", id: doc.id, name: doc.name });
    return again;
  } catch {
    // offline: the browser copy carries on, and goes up later
    accountRevs.markPending(doc.id);
    return { ok: false };
  }
}

export const accountPatternApi = {
  async list(): Promise<CloudSummary[] | null> {
    if (!account.signedIn) return null;
    const list = await listRead.get();
    // a copy each: the answer is shared
    return list && list.map((c) => ({ ...c }));
  },
  /** The account's copy and its revision (which this browser now knows). */
  async get(id: string): Promise<AccountCopy | null> {
    const res = await call(`/${encodeURIComponent(id)}`);
    if (!res) return null;
    const doc = (await res.json()) as PatternFile, rev = Number(res.headers.get("x-rev") ?? 0);
    return { doc, rev, ...savedAt(Number(res.headers.get("x-updated-at") ?? 0)) };
  },
  async load(id: string): Promise<PatternFile | null> {
    const got = await this.get(id);
    if (got) accountRevs.set(id, { rev: got.rev });
    return got?.doc ?? null;
  },
  /** Saves over `o.base` (default: the revision this browser last had). Refused with the account's copy when stale. */
  async save(doc: PatternFile, o: SaveOptions = {}): Promise<AccountSave> {
    if (!account.signedIn) return { ok: false };
    return inTurn(doc.id, () => {
      const before = tried?.id === doc.id ? tried : null;
      tried = doc;
      return send(doc, o, before);
    });
  },
  /** The catch-up's save: this browser's copy as it is once its turn comes — nothing when a save before it took it up. */
  async sendWaiting(id: string, load: () => Promise<PatternFile | null>): Promise<void> {
    await inTurn(id, async () => {
      const known = accountRevs.get(id);
      if (known && (!known.pending || (known.rev !== null && refusedOver.get(id) === known.rev))) return;
      const doc = await load();
      if (doc) await send(doc, known ? {} : { base: null }, null);
    });
  },
  /** Deletes in the account; offline or refused, it is kept and sent later (`sendDeletes`). */
  async remove(id: string): Promise<void> {
    if (!account.signedIn) return;
    await patternsReady();
    // gone from the lists at once, whatever the account answers
    pendingDeletes.add(id);
    accountList.remove(id);
    changed();
    await this.sendDeletes();
  },
  /** Sends the deletes the account hasn't heard of; a 404 (already gone) counts as done. */
  async sendDeletes(): Promise<void> {
    if (!account.signedIn) return;
    await patternsReady();
    for (const id of pendingDeletes.all()) {
      try {
        const res = await fetch(`/api/patterns/${encodeURIComponent(id)}`, { method: "DELETE", credentials: "same-origin" });
        if (res.status === 401) {
          account.signedIn = false;
          return;
        }
        if (!res.ok && res.status !== 404) continue;
        accountRevs.set(id, null);
        pendingDeletes.drop(id);
      } catch {
        // offline: kept, tried again on reconnect
        return;
      }
    }
    changed();
  },
  async putPreview(id: string, png: Blob): Promise<boolean> {
    const ok = !!(await call(`/${encodeURIComponent(id)}/preview`, { method: "PUT", headers: { "Content-Type": "image/png" }, body: png }));
    // the list carries each preview's version
    if (ok) changed();
    return ok;
  },
  /**
   * Several pattern files at once (B68 §15.8): `docs` with their revisions; `later` didn't fit in this answer (ask
   * again), `single` are too big for one (ask alone), `missing` aren't in the account. Null: signed out or offline.
   */
  async batch(ids: string[]): Promise<{ docs: { id: string; rev: number; doc: PatternFile }[]; later: string[]; single: string[]; missing: string[] } | null> {
    const res = await call("/batch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids }) });
    return res ? res.json() : null;
  },
  /** A pattern's whole header (its colours' uses — B68 W2); null when it has none yet, or offline. */
  async header(id: string): Promise<PatternHeader | null> {
    try {
      const res = await fetch(`/api/patterns/${encodeURIComponent(id)}/header`, { credentials: "same-origin" });
      return res.ok ? ((await res.json()) as PatternHeader) : null;
    } catch {
      return null;
    }
  },
  previewUrl: (id: string, version?: string) => `/api/patterns/${encodeURIComponent(id)}/preview${version ? `?v=${encodeURIComponent(version)}` : ""}`,
};

if (typeof window !== "undefined") window.addEventListener("online", () => void accountPatternApi.sendDeletes());

/** Signed in, how many of the account's patterns this browser keeps as a cache (besides the open one). */
export const CACHE_SIZE = 10;

/** Browser and server clocks differ a little; a browser copy has to be this much newer to count as newer. */
const CLOCK_SLACK = 5_000;

/** This browser's library, and the account's alongside it while signed in; `pictures` follow each pattern up. */
export function withAccount(local: PatternRepository, pictures?: Pick<PictureSync, "push" | "catchUp">): PatternRepository {
  return {
    async list() {
      // the account's, as this device has it: shown at once, asked again behind (`patternEvents` says when it differs)
      await patternsReady();
      const kept = account.signedIn ? accountList.get() : undefined;
      if (kept) void accountPatternApi.list().catch(() => null);
      const [mine, theirs] = await Promise.all([local.list(), kept ? Object.values(kept) : account.signedIn ? accountPatternApi.list() : null]);
      if (!theirs) return mine;
      const byId = new Map<string, PatternSummary>(mine.map((p) => [p.id, { ...p, where: "browser" }]));
      for (const c of theirs) {
        const here = byId.get(c.id);
        byId.set(c.id, here ? { ...(here.updatedAt >= c.updatedAt ? here : c), where: "both", hasPreview: c.hasPreview, ...(c.previewVersion && { previewVersion: c.previewVersion }), ...(c.details && { details: c.details }), ...(c.header && { header: c.header }) } : { ...c, where: "account" });
      }
      return [...byId.values()].sort((a, b) => b.updatedAt - a.updatedAt);
    },
    async load(id) {
      return (await local.load(id)) ?? (await accountPatternApi.load(id));
    },
    async save(doc, o = {}) {
      const r = await local.save(doc);
      if (!account.signedIn || o.localOnly) return r;
      const up = await accountPatternApi.save(doc, o);
      if (up.ok) pictures?.push(doc.id);
      if (!r.ok) return r;
      return up.ok ? { ...r, account: true, rev: up.rev } : { ...r, account: false, ...(up.conflict && { conflict: up.conflict }), ...(up.limit && { limit: up.limit }), ...(up.tooBig && { tooBig: true }) };
    },
    async remove(id) {
      await local.remove(id);
      await accountPatternApi.remove(id);
    },
    async trimCache({ keep = [], all = false }) {
      // without the account's list nothing is known to be safe there: nothing goes
      const theirs = account.signedIn ? await accountPatternApi.list() : null;
      if (!theirs) return [];
      await patternsReady();
      const there = new Map(theirs.map((c) => [c.id, c.updatedAt]));
      // only copies the account has caught up with: a newer one here is work not uploaded yet
      const safe = (p: PatternSummary) => there.has(p.id) && p.updatedAt <= there.get(p.id)! + CLOCK_SLACK && !accountRevs.get(p.id)?.pending;
      const cached = (await local.list()).filter((p) => safe(p) && !keep.includes(p.id)).sort((a, b) => b.updatedAt - a.updatedAt);
      const gone = cached.slice(all ? 0 : CACHE_SIZE).map((p) => p.id);
      for (const id of gone) await local.remove(id);
      return gone;
    },
    async catchUp() {
      await accountPatternApi.sendDeletes();
      const theirs = account.signedIn ? await accountPatternApi.list() : null;
      if (!theirs) return;
      await patternsReady();
      const there = new Map(theirs.map((c) => [c.id, c.updatedAt]));
      // only patterns already in the account: moving the rest of this browser's library is the user's choice
      for (const p of await local.list()) {
        const at = there.get(p.id), known = accountRevs.get(p.id);
        // not there, but changes made over a revision of it wait: deleted elsewhere meanwhile — they go up (B69 D2)
        if (at === undefined && !(known?.pending && known.rev !== null)) continue;
        // known: over the revision it was made on (refused if the account's changed since — that is settled when
        // the pattern is opened); from before revisions: a clearly newer copy, as before
        if (known ? !known.pending : p.updatedAt <= at! + CLOCK_SLACK) continue;
        await accountPatternApi.sendWaiting(p.id, () => local.load(p.id));
      }
      await pictures?.catchUp();
    },
  };
}
