import { sql } from "./db";

/** Better Auth may keep several roles, comma-separated. */
export const hasRole = (role: unknown, name: string): boolean =>
  typeof role === "string" && role.split(",").map((r) => r.trim()).includes(name);

/**
 * Roles (SPEC §15.55): the sign-in service's own `role` column on its user table — "admin" there (set by hand in the
 * database) opens the admin pages. Read from the database each time, so it holds even when a session is old.
 */
export async function isAdmin(userId: string): Promise<boolean> {
  const rows = await sql`select role from neon_auth."user" where id = ${userId}`;
  return hasRole(rows[0]?.role, "admin");
}
