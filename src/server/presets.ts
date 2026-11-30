import { cleanPreset, MAX_PRESETS, type UsesPreset } from "@/core/presets/presets";
import { sql } from "./db";

/** One user's own presets for a new pattern in Postgres (SPEC §15.64). Every query is scoped to the user. */

/** A preset as sent, cleaned (core/presets cleanPreset) — what is stored; null when it isn't one, or not the path's id. */
export function validPreset(v: unknown, id: string): UsesPreset | null {
  const clean = cleanPreset(v);
  return clean && clean.id === id ? clean : null;
}

export async function listPresets(userId: string): Promise<UsesPreset[]> {
  const rows = await sql`select id, name, uses from user_presets where user_id = ${userId} order by updated_at, id`;
  return rows.flatMap((r) => cleanPreset({ id: r.id, name: r.name, uses: r.uses }) ?? []);
}

/** Saved, or changed in place; false when the account already has as many as it may. */
export async function putPreset(userId: string, p: UsesPreset): Promise<boolean> {
  const [{ n }] = (await sql`select count(*)::int as n from user_presets where user_id = ${userId} and id <> ${p.id}`) as [{ n: number }];
  if (n >= MAX_PRESETS) return false;
  await sql`
    insert into user_presets (user_id, id, name, uses, updated_at)
    values (${userId}, ${p.id}, ${p.name}, ${JSON.stringify(p.uses)}::jsonb, now())
    on conflict (user_id, id) do update set name = excluded.name, uses = excluded.uses, updated_at = now()`;
  return true;
}

export async function deletePreset(userId: string, id: string): Promise<void> {
  await sql`delete from user_presets where user_id = ${userId} and id = ${id}`;
}
