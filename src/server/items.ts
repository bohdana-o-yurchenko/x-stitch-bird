import { itemKind, MAX_CHANGES, type ItemChanges, type ItemKindId } from "@/core/items/items";
import { sql, transaction } from "./db";
import { PRICES_ID, splitPrices, type Prices } from "@/core/stash/prices";

/* One user's own things (SPEC §15.69–15.71), a list per kind, in `user_items`. Every query is scoped to the user. */

export async function listItems(userId: string, kind: ItemKindId, parent?: string): Promise<{ id: string }[]> {
  const rows = parent
    ? await sql`select data from user_items where user_id = ${userId} and kind = ${kind} and parent = ${parent} and deleted_at is null order by id`
    : await sql`select data from user_items where user_id = ${userId} and kind = ${kind} and deleted_at is null order by updated_at, id`;
  const clean = itemKind(kind).clean;
  return rows.flatMap((r) => clean(typeof r.data === "string" ? JSON.parse(r.data) : r.data) ?? []);
}

/** The ids of the documents a change puts (as sent, not cleaned yet). */
export function putIds(v: unknown): string[] {
  const put = (v as Partial<ItemChanges> | null)?.put;
  return Array.isArray(put) ? put.flatMap((x) => (x && typeof (x as { id?: unknown }).id === "string" ? [(x as { id: string }).id] : [])).slice(0, MAX_CHANGES) : [];
}

/** The stored documents of these ids, as they are — a write is cleaned over them (B68 §12: an old text kept as it is). */
export async function storedItems(userId: string, kind: ItemKindId, ids: string[]): Promise<Map<string, Record<string, unknown>>> {
  if (!ids.length) return new Map();
  const rows = await sql`select id, data from user_items where user_id = ${userId} and kind = ${kind} and id = any(${ids}::text[]) and deleted_at is null`;
  return new Map(rows.map((r) => [r.id as string, (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as Record<string, unknown>]));
}

/**
 * Documents as sent, cleaned as new writes over what's stored (`prev`); null when any isn't one or there are too many
 * changes at once.
 */
export function cleanChanges(kind: ItemKindId, v: unknown, prev: ReadonlyMap<string, Record<string, unknown>> = new Map()): ItemChanges<{ id: string }> | null {
  const c = v as Partial<ItemChanges> | null;
  if (!c || !Array.isArray(c.put ?? []) || !Array.isArray(c.remove ?? [])) return null;
  const clean = itemKind(kind).clean;
  const put = (c.put ?? []).map((x) => clean(x, { prev: prev.get((x as { id?: string } | null)?.id ?? "") ?? null })), remove = c.remove ?? [];
  if (put.length + remove.length > MAX_CHANGES || put.some((x) => !x) || remove.some((x) => typeof x !== "string")) return null;
  return { put: put as { id: string }[], remove: remove as string[] };
}

/**
 * Prices written as the one record of before (an app from before B68 017): split into their keys here, the keys it no
 * longer has removed — so an old tab's change lands where the new app reads it.
 */
async function splitOldPrices(userId: string, c: ItemChanges<{ id: string }>): Promise<ItemChanges<{ id: string }>> {
  const old = c.put.find((x) => x.id === PRICES_ID) as Prices | undefined;
  if (!old) return c;
  const split = splitPrices(old), ids = new Set(split.map((r) => r.id));
  const had = await sql`select id from user_items where user_id = ${userId} and kind = 'price' and deleted_at is null and id like 'price:%'`;
  return {
    put: [...c.put.filter((x) => x.id !== PRICES_ID), ...split],
    remove: [...c.remove, PRICES_ID, ...had.map((r) => r.id as string).filter((id) => !ids.has(id))],
  };
}

/** Saves (new or changed) and removes in one go; false — nothing changed — when the account would hold too many. */
export async function changeItems(userId: string, kind: ItemKindId, given: ItemChanges<{ id: string }>): Promise<boolean> {
  const c = kind === "price" ? await splitOldPrices(userId, given) : given;
  const ids = c.put.map((x) => x.id);
  const [{ n }] = (await sql`
    select count(*)::int as n from user_items
    where user_id = ${userId} and kind = ${kind} and deleted_at is null and not (id = any(${ids}::text[])) and not (id = any(${c.remove}::text[]))`) as [{ n: number }];
  if (n + new Set(ids).size > itemKind(kind).max) return false;
  const k = itemKind(kind);
  const statements = [
    // a removal is a tombstone (B68 §7.6): other devices learn of it by pulling; tombstones are purged after 90 days
    ...(c.remove.length ? [sql`update user_items set deleted_at = now(), updated_at = now() where user_id = ${userId} and kind = ${kind} and id = any(${c.remove}::text[]) and deleted_at is null`] : []),
    // what belonged to the removed ones goes with them (a project's progress), each with its own seq
    ...(c.remove.length && k.children?.length ? [sql`update user_items set deleted_at = now(), updated_at = now() where user_id = ${userId} and kind = any(${[...k.children]}::text[]) and parent = any(${c.remove}::text[]) and deleted_at is null`] : []),
    ...c.put.map((x) => sql`
      insert into user_items (user_id, kind, id, parent, data, updated_at) values (${userId}, ${kind}, ${x.id}, ${k.parentOf?.(x) ?? null}, ${JSON.stringify(x)}::jsonb, now())
      on conflict (user_id, kind, id) do update set parent = excluded.parent, data = excluded.data, updated_at = now(), deleted_at = null`),
  ];
  if (statements.length) await transaction(statements);
  return true;
}
