import { roleLevel, type Level, type RoleId } from "@/core/access/access";
import { whoIs } from "./access";
import { currentUserId } from "./auth";
import { isAdmin } from "./roles";

/**
 * The gate of a role's API routes (SPEC §15.79): the signed-in user's id when they may `need` it (`use`, or `read`
 * their own data), else the answer to send — 401 signed out, 403 without the role.
 */
export async function gate(r: RoleId, need: Exclude<Level, "none">): Promise<{ user: string } | Response> {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const level = roleLevel(r, await whoIs(user));
  if (level === "use" || (need === "read" && level === "read")) return { user };
  return Response.json({ error: "role", role: r }, { status: 403 });
}

/** The gate of the admin pages' routes: the admin's id, else 401 / 403. */
export async function adminGate(): Promise<{ user: string } | Response> {
  const user = await currentUserId();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  return (await isAdmin(user)) ? { user } : Response.json({ error: "Admins only" }, { status: 403 });
}
