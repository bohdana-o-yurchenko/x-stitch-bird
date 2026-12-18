import { account, accountList, accountPatternApi, accountRevs, createPersistence, localPatterns, patternEvents, patternOwnerNow, patternsReady, type Persistence } from "@/persistence";
import type { PatternFile } from "@/core/formats/json/serialize";
import type { SyncPattern } from "@/core/sync/records";
import { accountNewer } from "./accountNewer";

/*
 * The pull's pattern rows on this device (B69 H3). Patterns keep their own protocol — whole documents, revisions, the
 * conflict dialog — and are only told here what changed: the account's list kept up to date (M9), and a delete made
 * elsewhere applied. A copy with changes the account hasn't had is never removed: they win, and it comes back (D2).
 */

/** The same drawing (the time spent grows on its own). */
const same = (a: PatternFile, b: PatternFile) => JSON.stringify({ ...a, spent: 0 }) === JSON.stringify({ ...b, spent: 0 });

/**
 * The patterns this device has taken from the account (it knows their revision) that the account no longer lists: its
 * tombstone for them was purged while this device was away (90 days), so no delete ever came. Pure.
 */
export function goneFromAccount(known: Record<string, { rev: number | null }>, live: ReadonlySet<string>): { id: string; rev: number }[] {
  return Object.entries(known).filter(([id, k]) => k.rev !== null && !live.has(id)).map(([id, k]) => ({ id, rev: k.rev! }));
}

let persistence: Persistence | null = null;

/** True when some pattern here is now older than the account's. Throws when it can't be done now: asked again. */
export async function applyPatternRows(user: string, rows: readonly SyncPattern[]): Promise<boolean> {
  await patternsReady();
  // the pattern stores still on someone else (the session just changed): not into theirs
  if (patternOwnerNow() !== user) throw new Error("patterns: not this account's database yet");
  const p = (persistence ??= createPersistence());
  const here = new Map((await localPatterns.list()).map((x) => [x.id, x.updatedAt]));
  let stale = false;
  for (const row of rows) {
    if (!row.deleted) {
      const entry = row.summary as Parameters<typeof accountList.put>[0] | undefined;
      if (!entry) continue;
      accountList.put(entry);
      if (accountNewer(here.get(row.id), accountRevs.get(row.id), { rev: row.rev, updatedAt: entry.updatedAt })) stale = true;
      continue;
    }
    accountList.remove(row.id);
    const known = accountRevs.get(row.id);
    // a copy the account never had from here, or one saved since the delete (brought back)
    if (!known || known.rev === null || known.rev > row.rev) continue;
    const kept = await localPatterns.load(row.id);
    const draft = await p.draft.load().catch(() => null);
    // drawn on since the library's copy was written (the tab closed mid-save): changes the account hasn't had
    const drawn = draft?.id === row.id && (!kept || !same(draft, kept)) ? draft : null;
    const doc = drawn ?? kept;
    if (!doc) {
      accountRevs.set(row.id, null);
      continue;
    }
    if (known.pending || drawn) {
      accountRevs.set(row.id, { rev: known.rev, pending: true });
      account.signedIn = true;
      // refused as made before the delete, then saved over it (`revived`); unreachable: goes up on the next catch-up
      await accountPatternApi.save(doc);
      continue;
    }
    await localPatterns.remove(row.id);
    // its photo windows here too (only those the account surely had)
    await p.pictures?.forget([row.id]).catch(() => {});
    if (draft?.id === row.id) await p.draft.clear?.();
    accountRevs.set(row.id, null);
    patternEvents.emit({ type: "gone", id: row.id, name: doc.name });
  }
  return stale;
}

/**
 * A whole read of the account's patterns: the ones it no longer has are dropped here as a delete from another device
 * would — a copy with changes the account hasn't had is kept and goes up again (the conflict flow, B69 D2).
 */
export async function applyPatternsLive(user: string, live: readonly string[]): Promise<void> {
  await patternsReady();
  const gone = goneFromAccount(accountRevs.all(), new Set(live));
  if (!gone.length) return;
  if (patternOwnerNow() !== user) throw new Error("patterns: not this account's database yet");
  await applyPatternRows(user, gone.map((g) => ({ id: g.id, rev: g.rev, seq: 0, deleted: true, header: null })));
}
