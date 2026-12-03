"use client";

import { useSession } from "./useSession";

/**
 * My patterns, Floss, Projects… are for signed-in users only: `allowed` — render the page; until then, nothing of it.
 * Signed out, the pages' frame asks to sign in instead (PageGuard).
 */
export function useSignedInOnly() {
  const { data: session, isPending } = useSession();
  return { session, isPending, allowed: !isPending && !!session?.user };
}
