import { itemKind, type ItemKindId } from "@/core/items/items";
import { PULL_PAGE, type PullPage, type SyncPattern, type SyncRecord } from "@/core/sync/records";
import type { SyncError } from "@/core/sync/errors";
import { RECENT_CHANGES } from "@/core/sync/schema";
import { listPatterns } from "./patterns";
import { sql } from "./db";
import { listingOf, type PatternHeader } from "@/core/pattern/header";

/*
 * The records engine's server side (B68 §6–§7): a dumb store of closed items. A push is stored only over the base rev
 * it was made on (409 with the server's copy otherwise); the device redoes its change and pushes again. The pull reads
 * every row changed since a cursor, by the user’s counter (migration 011). The server never runs a change.
 */

/** Who's writing (§7.8): the device, the change, the app — kept on the row as the change token. */
export interface Token {
  clientId: string | null;
  changeId: string | null;
  /** Every change the push carries (the last is `changeId`). */
  changeIds?: string[];
  appVersion: string | null;
  /** The app's record schema (`x-schema`); null: an app from before (no check). */
  schema: number | null;
}

/** Tombstones are purged this long after the delete (§7.6). */
export const PURGE_AFTER = "90 days";

type Row = Record<string, unknown>;

export const recordOf = (r: Row): SyncRecord => ({
  kind: r.kind as ItemKindId,
  id: r.id as string,
  v: Number(r.v),
  rev: Number(r.rev),
  seq: Number(r.seq),
  data: r.deleted_at ? null : ((typeof r.data === "string" ? JSON.parse(r.data) : r.data) as { id: string }),
  deleted: !!r.deleted_at,
  parent: (r.parent as string | null) ?? null,
  changedBy: (r.changed_by as string | null) ?? null,
  changeId: (r.change_id as string | null) ?? null,
  appVersion: (r.app_version as string | null) ?? null,
  ...(r.updated_at ? { updatedAt: new Date(r.updated_at as string | Date).getTime() } : {}),
  ...(Array.isArray(r.recent_changes) ? { recent: r.recent_changes as string[] } : {}),
});

async function stored(userId: string, kind: ItemKindId, id: string): Promise<(SyncRecord & { recent: string[] }) | null> {
  const rows = await sql`select kind, id, v, rev, seq, data, parent, deleted_at, changed_by, change_id, app_version, recent_changes, updated_at from user_items where user_id = ${userId} and kind = ${kind} and id = ${id}`;
  return rows[0] ? { ...recordOf(rows[0]), recent: (rows[0].recent_changes as string[] | null) ?? [] } : null;
}

export type PushResult = { ok: true; record: SyncRecord } | { ok: false; error: SyncError; record?: SyncRecord };

/**
 * Stores an item (cleaned already, `data`) or its tombstone (`data` null) over `baseRev` — 0 for "there's none".
 * - the same change sent again (its answer was lost): "already saved", with the row, applied once (A6, I4);
 * - the stored item is from a newer app (`v` above this app's schema): update_app, nothing written (§7.5);
 * - changed since the base rev: conflict, with the server's copy (a tombstone, when it was deleted);
 * - a new item over the kind's cap: too_many.
 */
export async function pushItem(userId: string, kind: ItemKindId, id: string, data: { id: string } | null, baseRev: number, token: Token): Promise<PushResult> {
  const now = await stored(userId, kind, id);
  if (now && token.changeId && now.recent.includes(token.changeId)) return { ok: true, record: strip(now) };
  if (now && token.schema !== null && now.v > token.schema) return { ok: false, error: "update_app", record: strip(now) };
  if ((now?.rev ?? 0) !== baseRev) return { ok: false, error: "conflict", ...(now ? { record: strip(now) } : {}) };
  const k = itemKind(kind), v = token.schema ?? now?.v ?? 0;
  if (data === null) {
    if (!now || now.deleted) return now ? { ok: true, record: strip(now) } : { ok: false, error: "gone" };
    const rows = await sql`
      update user_items set deleted_at = now(), updated_at = now(), v = ${v}, changed_by = ${token.clientId}, change_id = ${token.changeId}, app_version = ${token.appVersion},
        recent_changes = ${recentOf(now.recent, token)}::text[]
      where user_id = ${userId} and kind = ${kind} and id = ${id} and rev = ${baseRev}
      returning kind, id, v, rev, seq, data, parent, deleted_at, changed_by, change_id, app_version, recent_changes, updated_at`;
    if (!rows[0]) return conflict(userId, kind, id);
    // what belonged to it goes with it (a project's progress days), each with its own seq
    if (k.children?.length)
      await sql`update user_items set deleted_at = now(), updated_at = now(), changed_by = ${token.clientId} where user_id = ${userId} and kind = any(${[...k.children]}::text[]) and parent = ${id} and deleted_at is null`;
    return { ok: true, record: recordOf(rows[0]) };
  }
  if (!now || now.deleted) {
    const [{ n }] = (await sql`select count(*)::int as n from user_items where user_id = ${userId} and kind = ${kind} and deleted_at is null`) as [{ n: number }];
    if (n + 1 > k.max) return { ok: false, error: "too_many" };
  }
  const parent = k.parentOf?.(data) ?? null, json = JSON.stringify(data);
  const rows = now
    ? await sql`
        update user_items set data = ${json}::jsonb, parent = ${parent}, deleted_at = null, updated_at = now(), v = ${v},
          changed_by = ${token.clientId}, change_id = ${token.changeId}, app_version = ${token.appVersion}, recent_changes = ${recentOf(now.recent, token)}::text[]
        where user_id = ${userId} and kind = ${kind} and id = ${id} and rev = ${baseRev}
        returning kind, id, v, rev, seq, data, parent, deleted_at, changed_by, change_id, app_version, recent_changes, updated_at`
    : await sql`
        insert into user_items (user_id, kind, id, parent, data, updated_at, v, changed_by, change_id, app_version, recent_changes)
        values (${userId}, ${kind}, ${id}, ${parent}, ${json}::jsonb, now(), ${v}, ${token.clientId}, ${token.changeId}, ${token.appVersion}, ${recentOf([], token)}::text[])
        on conflict (user_id, kind, id) do nothing
        returning kind, id, v, rev, seq, data, parent, deleted_at, changed_by, change_id, app_version, recent_changes, updated_at`;
  return rows[0] ? { ok: true, record: recordOf(rows[0]) } : conflict(userId, kind, id);
}

/** Someone else wrote between the read and the write: their copy, as a conflict. */
async function conflict(userId: string, kind: ItemKindId, id: string): Promise<PushResult> {
  const now = await stored(userId, kind, id);
  return { ok: false, error: "conflict", ...(now ? { record: strip(now) } : {}) };
}

/** The row's last change ids with these in front (newest first), at most RECENT_CHANGES. */
const recentOf = (recent: string[], token: Pick<Token, "changeId" | "changeIds">) => {
  const ids = [...new Set([...(token.changeIds ?? []), ...(token.changeId ? [token.changeId] : [])])].reverse();
  return [...ids, ...recent.filter((c) => !ids.includes(c))].slice(0, RECENT_CHANGES);
};
const strip = (r: SyncRecord & { recent: string[] }): SyncRecord => r;

/** Tombstones past the horizon go; the newest one purged is remembered, so a pull from before it reads all again. */
export async function purgeTombstones(userId: string): Promise<void> {
  const rows = await sql`
    with gone as (
      delete from user_items where user_id = ${userId} and deleted_at < now() - ${PURGE_AFTER}::interval returning seq
    ), gonePatterns as (
      delete from patterns where user_id = ${userId} and deleted_at < now() - ${PURGE_AFTER}::interval returning seq
    )
    select max(seq) as top from (select seq from gone union all select seq from gonePatterns) s`;
  const top = rows[0]?.top;
  if (top !== null && top !== undefined) await sql`update user_sync set purged_seq = greatest(purged_seq, ${Number(top)}) where user_id = ${userId}`;
}

/** The device that pulls, as it names itself (§7.8): its label and what it had not sent, for notices and Devices. */
export async function seenDevice(userId: string, clientId: string, label: string, pending: number): Promise<void> {
  await sql`
    insert into user_devices (user_id, client_id, label, last_pull_at, pending) values (${userId}, ${clientId}, ${label}, now(), ${pending})
    on conflict (user_id, client_id) do update set label = excluded.label, last_pull_at = now(), pending = excluded.pending`;
}

/**
 * Every row of the user changed since `since` — records and pattern headers, tombstones too — in seq order, a page at a
 * time (§7.7, §7.10). `{ reset: true }` when the cursor is below the purge horizon (§7.6).
 */
export async function pull(userId: string, since: number, limit = PULL_PAGE): Promise<PullPage> {
  const sync = await sql`select purged_seq from user_sync where user_id = ${userId}`;
  if (since > 0 && Number(sync[0]?.purged_seq ?? 0) > since) return { records: [], patterns: [], next: 0, more: true, reset: true };
  const rows = await sql`
    (select 'item' as t, kind, id, v, rev, seq, data, parent, deleted_at, changed_by, change_id, app_version, recent_changes, updated_at, null::jsonb as header
      from user_items where user_id = ${userId} and seq > ${since} order by seq limit ${limit + 1})
    union all
    (select 'pattern' as t, null, id, 0, rev, seq, null, null, deleted_at, changed_by, change_id, app_version, null::text[], updated_at, header
      from patterns where user_id = ${userId} and seq > ${since} order by seq limit ${limit + 1})
    order by seq limit ${limit + 1}`;
  const more = rows.length > limit, page = rows.slice(0, limit);
  // a full read: its size, for the device's progress
  const total = since === 0
    ? Number((await sql`select (select count(*) from user_items where user_id = ${userId}) + (select count(*) from patterns where user_id = ${userId}) as n`)[0]?.n ?? 0)
    : undefined;
  const devices = await sql`select client_id, label, last_pull_at, pending from user_devices where user_id = ${userId} and label <> ''`;
  const changed = page.filter((r) => r.t === "pattern" && !r.deleted_at).map((r) => r.id as string);
  const listed = new Map(changed.length ? (await listPatterns(userId, changed)).map((s) => [s.id, s]) : []);
  return {
    devices: Object.fromEntries(devices.map((d) => [d.client_id as string, d.label as string])),
    seen: Object.fromEntries(devices.map((d) => [d.client_id as string, { at: new Date(d.last_pull_at as string | Date).getTime(), pending: Number(d.pending) }])),
    records: page.filter((r) => r.t === "item").map(recordOf),
    patterns: page.filter((r) => r.t === "pattern").map((r): SyncPattern => ({ id: r.id as string, rev: Number(r.rev), seq: Number(r.seq), deleted: !!r.deleted_at, header: r.deleted_at || !(r.header as PatternHeader | null)?.uses ? null : (listingOf(r.header as PatternHeader) as unknown as Record<string, unknown>), ...(listed.has(r.id as string) ? { summary: listed.get(r.id as string) as unknown as SyncPattern["summary"] } : {}) })),
    next: page.length ? Number(page[page.length - 1]!.seq) : since,
    more,
    ...(total !== undefined ? { total } : {}),
  };
}

/**
 * What a first pull will bring (§15.3, §15.8): counts and bytes by phase, for the progress; the patterns of projects in
 * progress and the last opened ones, so P2 is known at once.
 */
export async function manifest(userId: string): Promise<{
  seq: number;
  records: { n: number; bytes: number };
  patterns: { n: number; bytes: number };
  pictures: { n: number; bytes: number };
  inProgress: string[];
  recent: string[];
}> {
  const [counts] = await sql`
    select
      (select seq from user_sync where user_id = ${userId}) as seq,
      (select count(*)::int from user_items where user_id = ${userId} and deleted_at is null) as records,
      (select coalesce(sum(octet_length(data::text)), 0)::bigint from user_items where user_id = ${userId} and deleted_at is null) as record_bytes,
      (select count(*)::int from patterns where user_id = ${userId} and deleted_at is null) as patterns,
      (select coalesce(sum(octet_length(doc::text)), 0)::bigint from patterns where user_id = ${userId} and deleted_at is null) as pattern_bytes,
      (select count(*)::int from pictures where user_id = ${userId}) as pictures,
      (select coalesce(sum(size), 0)::bigint from pictures where user_id = ${userId}) as picture_bytes`;
  const inProgress = await sql`
    select distinct data ->> 'patternId' as id from user_items
    where user_id = ${userId} and kind = 'project' and deleted_at is null and data ->> 'status' in ('active', 'paused', 'planned') and data ->> 'patternId' is not null`;
  const recent = await sql`select id from patterns where user_id = ${userId} and deleted_at is null order by updated_at desc limit 10`;
  return {
    seq: Number(counts!.seq ?? 0),
    records: { n: Number(counts!.records), bytes: Number(counts!.record_bytes) },
    patterns: { n: Number(counts!.patterns), bytes: Number(counts!.pattern_bytes) },
    pictures: { n: Number(counts!.pictures), bytes: Number(counts!.picture_bytes) },
    inProgress: inProgress.map((r) => r.id as string),
    recent: recent.map((r) => r.id as string),
  };
}
