import type { AccessChange, AccountAccess } from "@/core/access/admin";
import { isPlan, isRoleId } from "@/core/access/access";
import { sql } from "./db";
import { hasRole } from "./roles";

export { cleanAccessChange } from "@/core/access/admin";

/* The admin page's reads and writes of plans and roles (SPEC §15.68, §15.79). Admins only — the route checks. */

const LIST = 50;
/** The end of a stitching role an admin took away: its row stays, so `whoIs` doesn't give it again; the list has no such role. */
const TAKEN = "1970-01-01T00:00:00.000Z";
const iso = (v: unknown): string | null => (v ? new Date(v as string).toISOString() : null);

/** Accounts whose email contains `query` (any case), at most 50, by email. */
export async function listAccess(query: string): Promise<AccountAccess[]> {
  const like = `%${query.trim().toLowerCase().replace(/[\\%_]/g, (c) => "\\" + c)}%`;
  const rows = await sql`
    select u.id, u.email, u.role, p.plan, p.until, p.note,
      coalesce((select json_agg(json_build_object('feature', g.feature, 'until', g.until, 'note', g.note) order by g.feature) from feature_grants g where g.user_id = u.id and g.until is distinct from ${TAKEN}::timestamptz), '[]') as grants
    from neon_auth."user" u left join account_plans p on p.user_id = u.id
    where lower(u.email) like ${like}
    order by u.email limit ${LIST}`;
  return rows.map((r) => ({
    id: r.id as string,
    email: (r.email as string) ?? "",
    admin: hasRole(r.role, "admin"),
    plan: isPlan(r.plan) ? r.plan : "free",
    planUntil: iso(r.until),
    note: (r.note as string | null) ?? "",
    grants: (typeof r.grants === "string" ? JSON.parse(r.grants) : (r.grants as { feature: string; until: string | null; note: string }[]))
      .filter((g: { feature: string }) => isRoleId(g.feature))
      .map((g: { feature: string; until: string | null; note: string }) => ({ role: g.feature, until: iso(g.until), note: g.note ?? "" })),
  })) as AccountAccess[];
}

/** Sets one account's plan and replaces its roles (anything else given before goes too; stitching stays as taken away). False when there's no such account. */
export async function setAccess(userId: string, c: AccessChange): Promise<boolean> {
  const exists = await sql`select 1 from neon_auth."user" where id = ${userId}`;
  if (!exists.length) return false;
  if (c.plan === "free" && !c.until && !c.note) await sql`delete from account_plans where user_id = ${userId}`;
  else
    await sql`
      insert into account_plans (user_id, plan, until, note, updated_at) values (${userId}, ${c.plan}, ${c.until ?? null}, ${c.note ?? ""}, now())
      on conflict (user_id) do update set plan = excluded.plan, until = excluded.until, note = excluded.note, updated_at = now()`;
  const roles = c.grants.map((g) => g.role);
  await sql`delete from feature_grants where user_id = ${userId} and feature <> 'stitch' and not (feature = any(${roles}::text[]))`;
  if (!roles.includes("stitch")) await sql`update feature_grants set until = ${TAKEN}, note = '' where user_id = ${userId} and feature = 'stitch'`;
  for (const g of c.grants)
    await sql`
      insert into feature_grants (user_id, feature, until, note) values (${userId}, ${g.role}, ${g.until ?? null}, ${g.note ?? ""})
      on conflict (user_id, feature) do update set until = excluded.until, note = excluded.note`;
  return true;
}
