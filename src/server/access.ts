import { isPlan, isRoleId, PLAN_LIMITS, roleLevels, type Level, type Limits, type Plan, type RoleId, type Who } from "@/core/access/access";
import { sql } from "./db";
import { hasRole } from "./roles";

/*
 * Who may use what (SPEC §15.68), as the database says: the sign-in service's role (admin), the account's plan, the
 * roles given by hand (§15.79; kept in `feature_grants`) — ended plans and grants don't count, nor anything that is no
 * role (the features My stash and Projects once were). The rules themselves are core/access.
 */

/** Everything the rules look at about a signed-in user, in one query. */
export async function whoIs(userId: string): Promise<Who> {
  const rows = await sql`
    select u.role,
      (select p.plan from account_plans p where p.user_id = u.id and (p.until is null or p.until > now())) as plan,
      coalesce((select array_agg(g.feature) from feature_grants g where g.user_id = u.id and (g.until is null or g.until > now())), '{}') as grants,
      exists (select 1 from feature_grants g where g.user_id = u.id and g.feature = 'stitch') as stitching
    from neon_auth."user" u where u.id = ${userId}`;
  const r = rows[0];
  let grants = ((r?.grants as unknown[] | undefined) ?? []).filter(isRoleId);
  // an account with no role (new, or every one taken away or ended) is given designing — as a row, as 012 gave
  // everyone before it
  if (r && !grants.length) {
    await sql`
      insert into feature_grants (user_id, feature) values (${userId}, 'design')
      on conflict (user_id, feature) do update set until = null`;
    grants = ["design"];
  }
  // everyone stitches too: given once, to an account nothing was ever said about it for. Taken away or ended, its row is
  // still there (`setAccess`), so it isn't given back
  if (r && !r.stitching) {
    await sql`insert into feature_grants (user_id, feature) values (${userId}, 'stitch') on conflict (user_id, feature) do nothing`;
    grants = [...grants, "stitch"];
  }
  return { signedIn: true, admin: hasRole(r?.role, "admin"), plan: isPlan(r?.plan) ? r.plan : "free", grants };
}

export const planOf = async (userId: string): Promise<Plan> => (await whoIs(userId)).plan;
export const limitsOf = async (userId: string): Promise<Limits> => PLAN_LIMITS[await planOf(userId)];

/** What the browser is told: the plan and every role's level. */
export async function accessOf(userId: string): Promise<{ plan: Plan; admin: boolean; roles: Record<RoleId, Level> }> {
  const who = await whoIs(userId);
  return { plan: who.plan, admin: who.admin, roles: roleLevels(who) };
}

