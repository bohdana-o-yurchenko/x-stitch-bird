import type { CustomColor } from "@/core/pattern/types";
import { CUSTOM_SERIES } from "@/core/catalog/catalog";
import { itemKind } from "@/core/items/items";
import { sql } from "./db";
import { changeItems } from "./items";

/**
 * One user's own threads and beads (SPEC §15.28) — since B68 016 records of the kinds `floss` and `bead`; the route
 * answers as it did when they had a table (`threads`). Every query is scoped to the user.
 */

const TEXT = 120;
const ok = (v: unknown, max = TEXT) => typeof v === "string" && v.trim().length > 0 && v.length <= max;

/** A thread as the app writes it (a pattern's custom colour); anything else is refused. */
export function validThread(v: unknown, id: string): v is CustomColor {
  const c = v as Partial<CustomColor> | null;
  return !!c && c.id === id && id.startsWith("custom:") && (c.kind === "thread" || c.kind === "bead") && ok(c.brand) && ok(c.code, 40) && typeof c.name === "string" && c.name.length <= TEXT && (c.series === undefined || c.series === null || (typeof c.series === "string" && c.series.length <= TEXT)) && /^#[0-9A-Fa-f]{6}$/.test(c.hex ?? "");
}

const kindOf = (k: CustomColor["kind"]) => (k === "thread" ? "floss" : "bead");

export async function listThreads(userId: string): Promise<CustomColor[]> {
  const rows = await sql`
    select data from user_items where user_id = ${userId} and kind in ('floss', 'bead') and deleted_at is null
    order by data ->> 'brand', data ->> 'code'`;
  return rows.map((r) => {
    const c = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as CustomColor;
    return { id: c.id, kind: c.kind, brand: c.brand, code: c.code, name: c.name, hex: c.hex, ...(c.series ? { series: c.series } : c.kind === "bead" ? { series: CUSTOM_SERIES } : {}) };
  });
}

export async function putThread(userId: string, c: CustomColor): Promise<void> {
  const kind = kindOf(c.kind), other = kind === "floss" ? "bead" : "floss";
  const clean = itemKind(kind).clean({ ...c, ...(c.series === null ? { series: undefined } : {}) }, { prev: null });
  if (!clean) return;
  // a colour that changed kind (floss ⇄ bead) is one record, of its kind now
  await changeItems(userId, other, { put: [], remove: [c.id] });
  await changeItems(userId, kind, { put: [clean], remove: [] });
}

export async function deleteThread(userId: string, id: string): Promise<void> {
  for (const kind of ["floss", "bead"] as const) await changeItems(userId, kind, { put: [], remove: [id] });
}
