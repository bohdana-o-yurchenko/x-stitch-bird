"use client";

import { useEffect } from "react";
import { rememberSignedIn } from "./accountHint";
import { authClient } from "./authClient";

/** Set once the browser has had its first answer about the session. */
let known = false;

/**
 * The session, with `isPending` only until the first answer. Better Auth checks the session again whenever the tab
 * comes back into view, and signed out it reports that check as pending too. Taken at its word, the account button
 * would disappear for a moment, and the sign-in dialog with it (the email typed and the code step lost while the
 * code was being fetched from another tab). Each answer is remembered for the next visit's first paint (accountHint).
 */
export function useSession() {
  const s = authClient.useSession();
  const answered = !s.isPending;
  const settled = answered && !s.error;
  const signedIn = !!s.data?.user, userId = s.data?.user?.id;
  useEffect(() => {
    if (answered) known = true;
    if (settled) rememberSignedIn(signedIn, userId);
  }, [answered, settled, signedIn, userId]);
  return known && s.isPending ? { ...s, isPending: false } : s;
}
