import type { SpecialDef } from "@/core/pattern/types";
import { cleanSpecialDef, sameStitch } from "@/core/specials/specials";
import { sql } from "./db";
import { changeItems } from "./items";

/** One user's own special stitches (SPEC §15.62) — since B68 016 records of the kind `special`. Scoped to the user. */

/** At most this many of one's own: plenty for anyone, and a bound on what one account keeps. */
export const MAX_SPECIALS = 200;

/** A special stitch as the app writes it — already clean (core/specials cleanSpecialDef), its id the path's. */
export function validSpecial(v: unknown, id: string): v is SpecialDef {
  const d = v as SpecialDef | null, clean = cleanSpecialDef(v);
  return !!d && !!clean && d.id === id && clean.name === d.name && sameStitch(clean, d);
}

export async function listSpecials(userId: string): Promise<SpecialDef[]> {
  const rows = await sql`select data from user_items where user_id = ${userId} and kind = 'special' and deleted_at is null order by updated_at, seq`;
  return rows.flatMap((r) => {
    const d = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as SpecialDef;
    return cleanSpecialDef({ id: d.id, name: d.name, w: d.w, h: d.h, lines: d.lines }) ?? [];
  });
}

/** Saved, or changed in place; false when the account already has as many as it may. */
export async function putSpecial(userId: string, d: SpecialDef): Promise<boolean> {
  const [{ n }] = (await sql`select count(*)::int as n from user_items where user_id = ${userId} and kind = 'special' and deleted_at is null and id <> ${d.id}`) as [{ n: number }];
  if (n >= MAX_SPECIALS) return false;
  return changeItems(userId, "special", { put: [{ id: d.id, name: d.name, w: d.w, h: d.h, lines: d.lines } as { id: string }], remove: [] });
}

export async function deleteSpecial(userId: string, id: string): Promise<void> {
  await changeItems(userId, "special", { put: [], remove: [id] });
}
