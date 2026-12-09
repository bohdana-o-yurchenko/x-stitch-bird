import { CHECK_KINDS, MAX_APP_NAME, MAX_NOTE, type CheckRun, type Marks } from "@/core/readerCheck/types";
import { sql } from "./db";
import { changeItems } from "./items";

/** A signed-in user's checks of reader apps (SPEC §15.51) — since B68 016 records of the kind `check`. */

/** Checks one account may keep: one per app and file is plenty. */
export const MAX_CHECKS = 30;
/** Marks in one check: more than any test chart has samples. */
const MAX_MARKS = 200;

const validMarks = (v: unknown): v is Marks =>
  !!v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length <= MAX_MARKS &&
  Object.entries(v).every(([k, m]) => k.length <= 60 && !!m && typeof m === "object" && (m.v === "ok" || m.v === "issue") && (m.note === undefined || (typeof m.note === "string" && m.note.length <= MAX_NOTE)) && Object.keys(m).every((f) => f === "v" || f === "note"));

/** A check as the app writes it (`updated` is the server's); anything else is refused. */
export function validCheck(v: unknown, id: string): v is Omit<CheckRun, "updated"> {
  const c = v as Partial<CheckRun> | null;
  return !!c && c.id === id && /^[a-z0-9-]{1,40}$/i.test(id) && CHECK_KINDS.includes(c.kind!) && typeof c.app === "string" && c.app.length <= MAX_APP_NAME && validMarks(c.marks);
}

export async function listChecks(userId: string): Promise<CheckRun[]> {
  const rows = await sql`select data, updated_at from user_items where user_id = ${userId} and kind = 'check' and deleted_at is null order by updated_at desc, seq desc`;
  return rows.map((r) => {
    const c = (typeof r.data === "string" ? JSON.parse(r.data) : r.data) as CheckRun;
    return { id: c.id, kind: c.kind, app: c.app, marks: c.marks as Marks, updated: new Date(r.updated_at as string).getTime() };
  });
}

/** Saves a check, new or changed; false when the account already has as many as it may keep. */
export async function putCheck(userId: string, c: Omit<CheckRun, "updated">): Promise<boolean> {
  const [{ has, n }] = (await sql`
    select exists (select 1 from user_items where user_id = ${userId} and kind = 'check' and id = ${c.id} and deleted_at is null) as has,
      (select count(*)::int from user_items where user_id = ${userId} and kind = 'check' and deleted_at is null) as n`) as [{ has: boolean; n: number }];
  if (!has && n >= MAX_CHECKS) return false;
  return changeItems(userId, "check", { put: [{ id: c.id, kind: c.kind, app: c.app.trim(), marks: c.marks } as { id: string }], remove: [] });
}

export async function deleteCheck(userId: string, id: string): Promise<void> {
  await changeItems(userId, "check", { put: [], remove: [id] });
}
