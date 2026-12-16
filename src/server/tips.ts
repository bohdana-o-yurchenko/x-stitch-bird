import { mergeTipState, validTipState, type TipState } from "@/core/tips/tips";
import { sql } from "./db";
import { changeItems } from "./items";

export { validTipState };

/** A signed-in user's tip of the day state (SPEC §15.60) — since B68 016 one record of the kind `tips`. */

export async function getTips(userId: string): Promise<TipState | null> {
  const rows = await sql`select data from user_items where user_id = ${userId} and kind = 'tips' and id = 'tips' and deleted_at is null`;
  const d = rows[0]?.data as (TipState & { id?: string }) | undefined;
  if (!d) return null;
  const { id: _, ...s } = typeof d === "string" ? (JSON.parse(d) as TipState & { id?: string }) : d;
  void _;
  return validTipState(s) ? s : null;
}

/**
 * Saves a browser's state merged into the account's (another device may have saved since): nothing seen or used
 * there is lost. Returns what the account holds now.
 */
export async function putTips(userId: string, s: TipState): Promise<TipState> {
  const had = await getTips(userId);
  const next = had ? mergeTipState(had, s) : s;
  await changeItems(userId, "tips", { put: [{ ...next, id: "tips" }], remove: [] });
  return next;
}
