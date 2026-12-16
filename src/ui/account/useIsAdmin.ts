"use client";

import { useSession } from "./useSession";

/**
 * The signed-in user has the admin role (SPEC §15.55): the sign-in service's `role`, carried in the session. It only
 * shows the admin pages' tabs — the server checks the role itself before answering them.
 */
export function useIsAdmin(): boolean {
  // offline, the role of the person signed in here last (useSession)
  const { data } = useSession();
  const role = (data?.user as { role?: unknown } | undefined)?.role;
  return typeof role === "string" && role.split(",").map((r) => r.trim()).includes("admin");
}
