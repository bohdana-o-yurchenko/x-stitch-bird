import { parsePattern } from "@/core/formats/json/parse";
import type { PatternFile } from "@/core/formats/json/serialize";
import { type PatternDetails, type PatternStats } from "@/core/pattern/stats";
import { listingOf, patternHeader, type PatternHeader, type PatternListing } from "@/core/pattern/header";
import { MAX_SIZE } from "@/core/pattern/createPattern";
import { ALL_SYMBOLS } from "@/core/symbols/symbols";
import { sql } from "./db";
import { PLAN_LIMITS } from "@/core/access/access";
import { canAddPattern } from "@/core/access/room";
import { planOf } from "./access";
import { collectPictures } from "./pictures";
import { assets } from "./storage";
import { createHash } from "node:crypto";
import { isAppId } from "@/core/formats/brand";

/** One user's saved patterns in Postgres (SPEC §15.23). Every query is scoped to the user. */

export interface CloudSummary {
  id: string;
  name: string;
  w: number;
  h: number;
  designer?: string;
  updatedAt: number;
  /** The account's revision of it: a device that has this one (its own save, come back) doesn't fetch it again. */
  rev?: number;
  hasPreview: boolean;
  /** Which preview it has (its content's hash): its link is cached for good under it (B68 §19 W4). */
  previewVersion?: string;
  /** The patterns list's figures (SPEC §15.36). */
  details?: PatternDetails;
  /** Its header, light (B68 §15.10): its colours for "in my patterns"; the uses come on their own (`getHeader`). */
  header?: PatternListing;
}

/** The header of a pattern file (its figures among it); null when it can't be read. */
export function headerOf(doc: unknown): PatternHeader | null {
  try {
    return patternHeader(parsePattern(doc, ALL_SYMBOLS).pattern);
  } catch {
    return null;
  }
}

const MAX_DOC = 20_000_000;

/** The account's patterns, newest first; `ids`: only these (the pull's rows). */
export async function listPatterns(userId: string, ids?: string[]): Promise<CloudSummary[]> {
  const rows = await sql`
    select p.id, p.name, p.w, p.h, p.designer, p.preview_key, p.updated_at, p.rev, p.stats, p.header, octet_length(p.doc::text) as bytes,
      coalesce(jsonb_array_length(p.refs), 0) + (case when p.underlay is null then 0 else 1 end) as photo_count,
      (select coalesce(sum(i.size), 0)::bigint from pictures i join picture_uses w on w.user_id = i.user_id and w.picture_id = i.id
        where i.user_id = p.user_id and w.owner_kind = 'pattern' and w.owner_id = p.id) as photo_bytes,
      (select count(*)::int from pattern_versions v where v.user_id = p.user_id and v.pattern_id = p.id) as versions
    from patterns p where p.user_id = ${userId} and p.deleted_at is null and (${ids ?? null}::text[] is null or p.id = any(${ids ?? null}::text[]))
    order by p.updated_at desc`;
  // (saved before figures and headers were kept: filled in once by backfillHeaders, never here)
  return rows.map((r) => ({
    id: r.id, name: r.name, w: r.w, h: r.h, ...(r.designer ? { designer: r.designer } : {}), updatedAt: new Date(r.updated_at).getTime(), rev: Number(r.rev), hasPreview: !!r.preview_key,
    ...(r.preview_key && { previewVersion: previewVersion(r.preview_key as string) }),
    ...(r.stats && { details: { ...(r.stats as PatternStats), bytes: Number(r.bytes), photos: { count: Number(r.photo_count), bytes: Number(r.photo_bytes) }, versions: r.versions as number } }),
    ...(r.header && (r.header as PatternHeader).uses && { header: listingOf(r.header as PatternHeader) }),
  }));
}

/** The pattern file, its revision (how many saves it has had) and when it was last saved. */
export async function getPattern(userId: string, id: string): Promise<{ doc: PatternFile; rev: number; updatedAt: number } | null> {
  const rows = await sql`select doc, rev, updated_at from patterns where user_id = ${userId} and id = ${id} and deleted_at is null`;
  return rows[0] ? { doc: rows[0].doc as PatternFile, rev: rows[0].rev as number, updatedAt: new Date(rows[0].updated_at as string | Date).getTime() } : null;
}

/** A pattern's whole header (its colours' uses): a project's needs without the document (B68 §19 W2). */
export async function getHeader(userId: string, id: string): Promise<PatternHeader | null> {
  const rows = await sql`select header from patterns where user_id = ${userId} and id = ${id} and deleted_at is null`;
  const h = rows[0]?.header as PatternHeader | null | undefined;
  return h?.uses ? h : null;
}

/** A batch answer holds at most this much (B68 §15.8): well under a function's 4.5 MB. */
export const BATCH_BYTES = 2_000_000;

/**
 * Several pattern files at once, for a first pull (B68 §15.3 P2/P3): as many as fit in BATCH_BYTES, in the order asked;
 * the rest are `later` (asked again), and one bigger than a batch on its own is `single` (fetched by itself).
 */
export async function getPatterns(userId: string, ids: string[]): Promise<{ docs: { id: string; rev: number; doc: PatternFile }[]; later: string[]; single: string[]; missing: string[] }> {
  const sizes = await sql`select id, octet_length(doc::text) as bytes from patterns where user_id = ${userId} and id = any(${ids}::text[]) and deleted_at is null`;
  const size = new Map(sizes.map((r) => [r.id as string, Number(r.bytes)]));
  const take: string[] = [], later: string[] = [], single: string[] = [], missing: string[] = [];
  let used = 0;
  for (const id of ids) {
    const b = size.get(id);
    if (b === undefined) missing.push(id);
    else if (b > BATCH_BYTES) single.push(id);
    else if (used + b > BATCH_BYTES) later.push(id);
    else {
      take.push(id);
      used += b;
    }
  }
  const rows = take.length ? await sql`select id, rev, doc from patterns where user_id = ${userId} and id = any(${take}::text[]) and deleted_at is null` : [];
  const byId = new Map(rows.map((r) => [r.id as string, r]));
  return { docs: take.flatMap((id) => (byId.has(id) ? [{ id, rev: Number(byId.get(id)!.rev), doc: byId.get(id)!.doc as PatternFile }] : [])), later, single, missing };
}

/** A pattern file as the app writes it; anything else is refused. */
export function validPattern(v: unknown, id: string): v is PatternFile {
  const d = v as Partial<PatternFile> | null;
  return !!d && isAppId(d.app) && d.id === id && typeof d.name === "string" && Number.isInteger(d.w) && Number.isInteger(d.h) && d.w! <= MAX_SIZE && d.h! <= MAX_SIZE && JSON.stringify(d).length < MAX_DOC;
}

export type PutResult =
  | { ok: true; updatedAt: number; rev: number }
  | { ok: false; current: { doc: PatternFile; rev: number; updatedAt?: number } }
  | { ok: false; limit: number }
  /** Deleted since the revision the change was made over: `rev` is the delete's — a save over it brings it back. */
  | { ok: false; deleted: { rev: number } };

/**
 * Saves the pattern over revision `base` (SPEC §15.34): refused, with the account's copy, when it has had another save
 * since — a change made elsewhere is never replaced unseen. Without `base` (older app versions) it always saves.
 * `windowId`: the window saving keeps (or takes) the editing.
 */
export async function putPattern(userId: string, doc: PatternFile, base?: number, windowId?: string): Promise<PutResult> {
  // a new pattern only while the account has room (SPEC §15.35); changes to the ones it has always go
  const room = await sql`
    select exists (select 1 from patterns where user_id = ${userId} and id = ${doc.id} and deleted_at is null) as has,
      (select count(*)::int from patterns where user_id = ${userId} and deleted_at is null) as n`;
  if (!room[0]!.has) {
    const max = PLAN_LIMITS[await planOf(userId)].patterns;
    if (!canAddPattern({ patterns: room[0]!.n as number, maxPatterns: max }).ok) return { ok: false, limit: max };
  }
  const header = headerOf(doc), stats = header?.stats ?? null;
  const rows = await sql`
    insert into patterns (user_id, id, name, w, h, designer, doc, updated_at, rev, editor, editor_at, stats, header)
    values (${userId}, ${doc.id}, ${doc.name}, ${doc.w}, ${doc.h}, ${doc.meta?.designer ?? null}, ${JSON.stringify(doc)}::jsonb, now(), 1, ${windowId ?? null}, ${windowId ? new Date() : null}, ${stats ? JSON.stringify(stats) : null}::jsonb, ${header ? JSON.stringify(header) : null}::jsonb)
    on conflict (user_id, id) do update set name = excluded.name, w = excluded.w, h = excluded.h, designer = excluded.designer, doc = excluded.doc, stats = excluded.stats, header = excluded.header,
      updated_at = now(), rev = patterns.rev + 1, deleted_at = null,
      editor = coalesce(excluded.editor, patterns.editor), editor_at = coalesce(excluded.editor_at, patterns.editor_at)
    where ${base ?? null}::integer is null or patterns.rev = ${base ?? null}::integer
    returning updated_at, rev`;
  if (rows[0]) return { ok: true, updatedAt: new Date(rows[0].updated_at).getTime(), rev: rows[0].rev as number };
  const current = await getPattern(userId, doc.id);
  if (current) return { ok: false, current };
  const gone = await sql`select rev from patterns where user_id = ${userId} and id = ${doc.id} and deleted_at is not null`;
  // (purged in between: saved as new)
  return gone[0] ? { ok: false, deleted: { rev: gone[0].rev as number } } : putPattern(userId, doc, undefined, windowId);
}

/**
 * Fills in the figures and header of patterns saved before they were kept (B68 step A: a one-off, run by an admin
 * after the deploy through /api/admin/backfill until nothing is left; it used to run inside every listing). At most
 * `limit` patterns a call; how many it filled and how many are left. Safe to run again: done ones aren't touched.
 */
export async function backfillHeaders(limit = 50): Promise<{ filled: number; left: number }> {
  const rows = await sql`select user_id, id, doc from patterns where deleted_at is null and (stats is null or header is null) order by updated_at limit ${limit}`;
  let filled = 0;
  for (const r of rows) {
    const header = headerOf(r.doc);
    // a document that can't be read gets an empty header, so it isn't tried again and again
    await sql`update patterns set stats = coalesce(${header ? JSON.stringify(header.stats) : null}::jsonb, stats, '{}'::jsonb), header = ${JSON.stringify(header ?? {})}::jsonb
      where user_id = ${r.user_id} and id = ${r.id}`;
    filled++;
  }
  const [{ left }] = (await sql`select count(*)::int as left from patterns where deleted_at is null and (stats is null or header is null)`) as [{ left: number }];
  return { filled, left };
}

/** What the account holds against its limits (SPEC §15.35). */
export async function usage(userId: string): Promise<{ patterns: number; maxPatterns: number }> {
  const [rows, plan] = await Promise.all([sql`select count(*)::int as n from patterns where user_id = ${userId} and deleted_at is null`, planOf(userId)]);
  return { patterns: rows[0]!.n as number, maxPatterns: PLAN_LIMITS[plan].patterns };
}

export async function deletePattern(userId: string, id: string): Promise<void> {
  // a tombstone (B68 §6.1): the row stays, empty, so other devices learn of the delete by pulling; its versions and
  // windows go now, the row itself with the 90-day purge
  const rows = await sql`
    with before as (select preview_key from patterns where user_id = ${userId} and id = ${id} and deleted_at is null)
    update patterns set deleted_at = now(), updated_at = now(), rev = rev + 1, doc = '{}'::jsonb, refs = null, underlay = null, stats = null, preview_key = null,
      editor = null, editor_at = null, handoff_from = null
    where user_id = ${userId} and id = ${id} and deleted_at is null
    returning (select preview_key from before) as preview_key`;
  await sql`delete from pattern_versions where user_id = ${userId} and pattern_id = ${id}`;
  await sql`delete from pattern_windows where user_id = ${userId} and pattern_id = ${id}`;
  const key = rows[0]?.preview_key as string | undefined;
  if (key) await assets.delete(key).catch(() => {});
  // its photos and marks, unless another pattern uses them too
  await collectPictures(userId).catch(() => {});
}

const previewKey = (userId: string, id: string) => `users/${userId}/previews/${encodeURIComponent(id)}.png`;

/**
 * The preview picture: stored in the bucket under a key with its content's hash (B68 §19 W4: a picture never changes
 * under its key, so its link is cached for good), the key on the row; the one it replaces goes. False when there is no
 * such pattern.
 */
export async function putPreview(userId: string, id: string, png: Uint8Array): Promise<boolean> {
  const exists = await sql`select preview_key from patterns where user_id = ${userId} and id = ${id} and deleted_at is null`;
  if (!exists.length) return false;
  const hash = createHash("sha256").update(png).digest("hex").slice(0, 12);
  const key = previewKey(userId, id).replace(/\.png$/, `.${hash}.png`), old = exists[0]!.preview_key as string | null;
  await assets.upload(key, png, { contentType: "image/png" });
  await sql`update patterns set preview_key = ${key} where user_id = ${userId} and id = ${id}`;
  if (old && old !== key) await assets.delete(old).catch(() => {});
  return true;
}

/** Which preview a key holds: its content's hash ("0": one stored before previews were named so). */
export const previewVersion = (key: string) => /\.([0-9a-f]{12})\.png$/.exec(key)?.[1] ?? "0";

/** The preview picture's key and version, or null. */
export async function previewOf(userId: string, id: string): Promise<{ key: string; version: string } | null> {
  const rows = await sql`select preview_key from patterns where user_id = ${userId} and id = ${id} and deleted_at is null`;
  const key = rows[0]?.preview_key as string | undefined;
  return key ? { key, version: previewVersion(key) } : null;
}

/** A short-lived link to the preview picture, or null. */
export async function previewUrl(userId: string, id: string): Promise<string | null> {
  const p = await previewOf(userId, id);
  return p ? assets.url(p.key, { expiresIn: 600 }) : null;
}
