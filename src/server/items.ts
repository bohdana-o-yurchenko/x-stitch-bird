import { itemKind, MAX_CHANGES, type ItemChanges, type ItemKindId } from "@/core/items/items";
import { sql, transaction } from "./db";

/* One user's own things (SPEC §15.69–15.71), a list per kind, in `user_items`. Every query is scoped to the user. */

export async function listItems(userId: string, kind: ItemKindId, parent?: string): Promise<{ id: string }[]> {
  const rows = parent
    ? await sql`select data from user_items where user_id = ${userId} and kind = ${kind} and parent = ${parent} order by id`
    : await sql`select data from user_items where user_id = ${userId} and kind = ${kind} order by updated_at, id`;
  const clean = itemKind(kind).clean;
  return rows.flatMap((r) => clean(typeof r.data === "string" ? JSON.parse(r.data) : r.data) ?? []);
}

/** Documents as sent, cleaned; null when any isn't one or there are too many changes at once. */
export function cleanChanges(kind: ItemKindId, v: unknown): ItemChanges<{ id: string }> | null {
  const c = v as Partial<ItemChanges> | null;
  if (!c || !Array.isArray(c.put ?? []) || !Array.isArray(c.remove ?? [])) return null;
  const put = (c.put ?? []).map(itemKind(kind).clean), remove = c.remove ?? [];
  if (put.length + remove.length > MAX_CHANGES || put.some((x) => !x) || remove.some((x) => typeof x !== "string")) return null;
  return { put: put as { id: string }[], remove: remove as string[] };
}

/** Saves (new or changed) and removes in one go; false — nothing changed — when the account would hold too many. */
export async function changeItems(userId: string, kind: ItemKindId, c: ItemChanges<{ id: string }>): Promise<boolean> {
  const ids = c.put.map((x) => x.id);
  const [{ n }] = (await sql`
    select count(*)::int as n from user_items
    where user_id = ${userId} and kind = ${kind} and not (id = any(${ids}::text[])) and not (id = any(${c.remove}::text[]))`) as [{ n: number }];
  if (n + new Set(ids).size > itemKind(kind).max) return false;
  const k = itemKind(kind);
  const statements = [
    ...(c.remove.length ? [sql`delete from user_items where user_id = ${userId} and kind = ${kind} and id = any(${c.remove}::text[])`] : []),
    // what belonged to the removed ones goes with them (a project's progress)
    ...(c.remove.length && k.children?.length ? [sql`delete from user_items where user_id = ${userId} and kind = any(${[...k.children]}::text[]) and parent = any(${c.remove}::text[])`] : []),
    ...c.put.map((x) => sql`
      insert into user_items (user_id, kind, id, parent, data, updated_at) values (${userId}, ${kind}, ${x.id}, ${k.parentOf?.(x) ?? null}, ${JSON.stringify(x)}::jsonb, now())
      on conflict (user_id, kind, id) do update set parent = excluded.parent, data = excluded.data, updated_at = now()`),
  ];
  if (statements.length) await transaction(statements);
  return true;
}
