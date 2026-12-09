import { cleanPreset, MAX_PRESETS, type UsesPreset } from "@/core/presets/presets";
import { sql } from "./db";
import { changeItems } from "./items";

/** One user's own presets for a new pattern (SPEC §15.64) — since B68 016 records of the kind `preset`. */

/** A preset as sent, cleaned (core/presets cleanPreset) — what is stored; null when it isn't one, or not the path's id. */
export function validPreset(v: unknown, id: string): UsesPreset | null {
  const clean = cleanPreset(v);
  return clean && clean.id === id ? clean : null;
}

export async function listPresets(userId: string): Promise<UsesPreset[]> {
  const rows = await sql`select data from user_items where user_id = ${userId} and kind = 'preset' and deleted_at is null order by updated_at, seq`;
  return rows.flatMap((r) => {
    const p = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as UsesPreset;
    return cleanPreset({ id: p.id, name: p.name, uses: p.uses }) ?? [];
  });
}

/** Saved, or changed in place; false when the account already has as many as it may. */
export async function putPreset(userId: string, p: UsesPreset): Promise<boolean> {
  const [{ n }] = (await sql`select count(*)::int as n from user_items where user_id = ${userId} and kind = 'preset' and deleted_at is null and id <> ${p.id}`) as [{ n: number }];
  if (n >= MAX_PRESETS) return false;
  return changeItems(userId, "preset", { put: [{ id: p.id, name: p.name, uses: p.uses } as { id: string }], remove: [] });
}

export async function deletePreset(userId: string, id: string): Promise<void> {
  await changeItems(userId, "preset", { put: [], remove: [id] });
}
