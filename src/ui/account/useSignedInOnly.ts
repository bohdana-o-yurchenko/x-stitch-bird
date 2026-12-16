"use client";

import { useAccountUser } from "./useAccountUser";
import { useSession } from "./useSession";

/**
 * My patterns, Floss, Projects… are for signed-in users only: `allowed` — render the page; until then, nothing of it.
 * Signed out, the pages' frame asks to sign in instead (PageGuard). The person signed in here last counts until the
 * session says otherwise — its check unanswered or unreachable (offline): their records are on this device (B68 W1).
 */
export function useSignedInOnly() {
  const { data: session, isPending } = useSession();
  const user = useAccountUser();
  return { session, isPending: isPending && !user, allowed: !!user };
}
