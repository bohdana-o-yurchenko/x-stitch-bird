import { sql } from "./db";
import { limitsOf } from "./access";
import { MAX_PICTURE } from "./limits";
import { assets } from "./storage";

/*
 * A pattern's pictures in the account (SPEC §15.33): photos, their marks and the image behind the chart, in the
 * "assets" bucket as they came (never scaled down); the records that use them on the pattern's row. The browser
 * uploads straight to the bucket through a signed form, so photo size isn't limited by the app's own server.
 */

/** Largest picture taken: all the room an account has for photos (SPEC §15.35). */
export { MAX_PICTURE };
/** Pictures nothing uses are removed only after this long: their record may be on its way. */
const GRACE = "1 day";
const MAX_RECORDS = 1_000_000;
const MAX_WINDOWS = 100;

const ID = /^img:[0-9a-f]{32}$/;
export const isPictureId = (v: unknown): v is string => typeof v === "string" && ID.test(v);
export const isPictureType = (v: unknown): v is string => typeof v === "string" && /^(image\/[a-z0-9.+-]+|application\/pdf|application\/octet-stream)$/.test(v);

const pictureKey = (userId: string, id: string) => `users/${userId}/pictures/${id.slice(4)}`;

export interface PatternPictures {
  refs: unknown[];
  underlay: unknown;
  rev: number;
}

/**
 * Every picture id the records use that the account must have: window photos and marks, the underlay and its
 * straighten source — for a PDF, the PDF and its pages' marks (the page shown is drawn from it, SPEC §15.41).
 */
export function pictureIds(refs: unknown[], underlay: unknown): string[] {
  const ids = new Set<string>();
  type Pdf = { source?: unknown; marks?: Record<string, unknown> };
  for (const r of refs as { image?: unknown; marks?: unknown; pdf?: Pdf }[]) {
    if (r?.pdf) {
      if (isPictureId(r.pdf.source)) ids.add(r.pdf.source);
      Object.values(r.pdf.marks ?? {}).forEach((m) => isPictureId(m) && ids.add(m));
    } else if (isPictureId(r?.image)) ids.add(r.image);
    if (isPictureId(r?.marks)) ids.add(r.marks);
  }
  const u = underlay as { image?: unknown; straighten?: { source?: unknown }; pdf?: Pdf } | null;
  if (u?.pdf) {
    if (isPictureId(u.pdf.source)) ids.add(u.pdf.source);
  } else {
    if (isPictureId(u?.image)) ids.add(u.image);
    if (isPictureId(u?.straighten?.source)) ids.add(u.straighten.source);
  }
  return [...ids];
}

/** Records as the app writes them: windows each with a stored photo, an underlay with its picture, or none. */
export function validPictures(refs: unknown, underlay: unknown): refs is unknown[] {
  if (!Array.isArray(refs) || refs.length > MAX_WINDOWS) return false;
  // a PDF's page shown is drawn from the PDF (SPEC §15.41): the PDF is what must be a stored picture
  type Rec = { image?: unknown; marks?: unknown; pdf?: { source?: unknown } };
  const ok = refs.every((r) => r && typeof r === "object" && (isPictureId((r as Rec).image) || isPictureId((r as Rec).pdf?.source)) && ((r as Rec).marks == null || isPictureId((r as Rec).marks)));
  const u = underlay as { image?: unknown; straighten?: { source?: unknown }; pdf?: { source?: unknown } } | null;
  const okUnderlay = u === null || (typeof u === "object" && (u.pdf ? isPictureId(u.pdf.source) : isPictureId(u.image) && (u.straighten == null || isPictureId(u.straighten.source))));
  return ok && okUnderlay && JSON.stringify([refs, underlay]).length < MAX_RECORDS;
}

/** Of these pictures, the ones the account doesn't have. */
export async function missingPictures(userId: string, ids: string[]): Promise<string[]> {
  if (!ids.length) return [];
  const rows = await sql`select id from pictures where user_id = ${userId} and id = any(${ids})`;
  const have = new Set(rows.map((r) => r.id as string));
  return ids.filter((id) => !have.has(id));
}

/**
 * Bytes of photos the account holds for its patterns (SPEC §15.35): pictures a pattern uses, each once, and ones
 * uploaded within the last hour that no record uses yet (on their way). Old marks and removed photos don't count.
 */
export async function photoUsage(userId: string, except?: string): Promise<number> {
  const rows = await sql`
    select coalesce(sum(i.size), 0)::bigint as used from pictures i
    where i.user_id = ${userId} and i.id <> ${except ?? ""} and (
      i.created_at > now() - interval '1 hour'
      or exists (select 1 from patterns p where p.user_id = ${userId} and (coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) like '%' || i.id || '%')
      or exists (select 1 from user_items u where u.user_id = ${userId} and u.kind = 'project' and u.deleted_at is null and (u.data ->> 'image' = i.id or u.data -> 'file' ->> 'id' = i.id))
    )`;
  return Number(rows[0]!.used);
}

/**
 * The same space, split (BACKLOG B62): what patterns use (references; and uploads on their way) and what only projects
 * use (their photos and pattern files). A picture both use counts once, as the patterns'.
 */
export async function spaceParts(userId: string): Promise<{ references: number; projects: number }> {
  const rows = await sql`
    select
      coalesce(sum(x.size) filter (where x.in_patterns or not x.in_projects), 0)::bigint as refs,
      coalesce(sum(x.size) filter (where x.in_projects and not x.in_patterns), 0)::bigint as projects
    from (
      select i.size, i.created_at > now() - interval '1 hour' as recent,
        exists (select 1 from patterns p where p.user_id = ${userId} and (coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) like '%' || i.id || '%') as in_patterns,
        exists (select 1 from user_items u where u.user_id = ${userId} and u.kind = 'project' and u.deleted_at is null and (u.data ->> 'image' = i.id or u.data -> 'file' ->> 'id' = i.id)) as in_projects
      from pictures i where i.user_id = ${userId}
    ) x
    where x.recent or x.in_patterns or x.in_projects`;
  return { references: Number(rows[0]!.refs), projects: Number(rows[0]!.projects) };
}

export type Room = { ok: true } | { ok: false; used: number; max: number };

/** Whether a picture of `size` bytes still fits in the account's room for photos. */
export async function photoRoom(userId: string, size: number, except?: string): Promise<Room> {
  const [used, max] = await Promise.all([photoUsage(userId, except), limitsOf(userId).then((l) => l.photos)]);
  return used + size <= max ? { ok: true } : { ok: false, used, max };
}

/** Where the browser sends a picture: a signed form, valid for a while, that takes at most MAX_PICTURE bytes. */
export function pictureUploadTarget(userId: string, id: string, type: string) {
  return assets.signedUploadUrl(pictureKey(userId, id), { expiresIn: 3600, maxSize: MAX_PICTURE, contentType: type });
}

/**
 * After an upload: the picture counts as in the account only once the bucket really has it — and only if it fits;
 * one that doesn't is taken out again (the browser keeps it).
 */
export async function confirmPicture(userId: string, id: string): Promise<true | false | Room> {
  const info = await assets.head(pictureKey(userId, id)).catch(() => null);
  if (!info || !info.size) return false;
  const known = await sql`select 1 from pictures where user_id = ${userId} and id = ${id}`;
  if (!known.length) {
    const room = await photoRoom(userId, info.size, id);
    if (!room.ok) {
      await assets.delete(pictureKey(userId, id)).catch(() => {});
      return room;
    }
  }
  await sql`insert into pictures (user_id, id, size, type) values (${userId}, ${id}, ${info.size}, ${info.contentType}) on conflict do nothing`;
  return true;
}

/** A short-lived link to download a picture, or null when the account doesn't have it. */
export async function pictureUrl(userId: string, id: string): Promise<string | null> {
  const rows = await sql`select 1 from pictures where user_id = ${userId} and id = ${id}`;
  return rows.length ? assets.url(pictureKey(userId, id), { expiresIn: 3600 }) : null;
}

/** The pattern's windows and underlay as the account has them; null when the account doesn't have the pattern. */
export async function getPatternPictures(userId: string, patternId: string): Promise<PatternPictures | null> {
  const rows = await sql`select refs, underlay, pictures_rev from patterns where user_id = ${userId} and id = ${patternId} and deleted_at is null`;
  const r = rows[0];
  return r ? { refs: (r.refs as unknown[] | null) ?? [], underlay: r.underlay ?? null, rev: r.pictures_rev as number } : null;
}

export type PutPicturesResult =
  | { ok: true; rev: number }
  | { ok: false; reason: "notFound" }
  | { ok: false; reason: "conflict"; current: PatternPictures }
  | { ok: false; reason: "missing"; missing: string[] };

/**
 * Stores the records over revision `base`. Refused when someone else changed them since (the caller gets theirs to
 * merge), or when a picture they use isn't in the account yet (the caller uploads it first) — so the account never
 * points at a picture it doesn't have.
 */
export async function putPatternPictures(userId: string, patternId: string, refs: unknown[], underlay: unknown, base: number): Promise<PutPicturesResult> {
  const current = await getPatternPictures(userId, patternId);
  if (!current) return { ok: false, reason: "notFound" };
  if (current.rev !== base) return { ok: false, reason: "conflict", current };
  const missing = await missingPictures(userId, pictureIds(refs, underlay));
  if (missing.length) return { ok: false, reason: "missing", missing };
  const rows = await sql`
    update patterns set refs = ${JSON.stringify(refs)}::jsonb, underlay = ${underlay === null ? null : JSON.stringify(underlay)}::jsonb, pictures_rev = pictures_rev + 1
    where user_id = ${userId} and id = ${patternId} and pictures_rev = ${base}
    returning pictures_rev`;
  if (!rows.length) {
    const now = await getPatternPictures(userId, patternId);
    return now ? { ok: false, reason: "conflict", current: now } : { ok: false, reason: "notFound" };
  }
  return { ok: true, rev: rows[0]!.pictures_rev as number };
}

/** Removes the user's pictures no pattern uses any more (old marks, replaced photos, deleted patterns). */
export async function collectPictures(userId: string): Promise<void> {
  const rows = await sql`
    select i.id from pictures i
    where i.user_id = ${userId} and i.created_at < now() - ${GRACE}::interval
      and not exists (
        select 1 from patterns p
        where p.user_id = ${userId} and (coalesce(p.refs::text, '') || coalesce(p.underlay::text, '')) like '%' || i.id || '%'
      )
      -- a project's photo (SPEC §15.71), and its pattern file (§15.88)
      and not exists (select 1 from user_items u where u.user_id = ${userId} and u.kind = 'project' and u.deleted_at is null and (u.data ->> 'image' = i.id or u.data -> 'file' ->> 'id' = i.id))`;
  for (const r of rows) {
    const id = r.id as string;
    await assets.delete(pictureKey(userId, id)).catch(() => {});
    await sql`delete from pictures where user_id = ${userId} and id = ${id}`;
  }
}
