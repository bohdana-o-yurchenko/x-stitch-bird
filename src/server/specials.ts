import type { SpecialDef } from "@/core/pattern/types";
import { cleanSpecialDef, sameStitch } from "@/core/specials/specials";
import { sql } from "./db";

/** One user's own special stitches in Postgres (SPEC §15.62). Every query is scoped to the user. */

/** At most this many of one's own: plenty for anyone, and a bound on what one account keeps. */
export const MAX_SPECIALS = 200;

/** A special stitch as the app writes it — already clean (core/specials cleanSpecialDef), its id the path's. */
export function validSpecial(v: unknown, id: string): v is SpecialDef {
  const d = v as SpecialDef | null, clean = cleanSpecialDef(v);
  return !!d && !!clean && d.id === id && clean.name === d.name && sameStitch(clean, d);
}

export async function listSpecials(userId: string): Promise<SpecialDef[]> {
  const rows = await sql`select id, name, w, h, lines from user_specials where user_id = ${userId} order by updated_at, id`;
  return rows.flatMap((r) => cleanSpecialDef({ id: r.id, name: r.name, w: r.w, h: r.h, lines: r.lines }) ?? []);
}

/** Saved, or changed in place; false when the account already has as many as it may. */
export async function putSpecial(userId: string, d: SpecialDef): Promise<boolean> {
  const [{ n }] = (await sql`select count(*)::int as n from user_specials where user_id = ${userId} and id <> ${d.id}`) as [{ n: number }];
  if (n >= MAX_SPECIALS) return false;
  await sql`
    insert into user_specials (user_id, id, name, w, h, lines, updated_at)
    values (${userId}, ${d.id}, ${d.name}, ${d.w}, ${d.h}, ${JSON.stringify(d.lines)}::jsonb, now())
    on conflict (user_id, id) do update set name = excluded.name, w = excluded.w, h = excluded.h, lines = excluded.lines, updated_at = now()`;
  return true;
}

export async function deleteSpecial(userId: string, id: string): Promise<void> {
  await sql`delete from user_specials where user_id = ${userId} and id = ${id}`;
}
