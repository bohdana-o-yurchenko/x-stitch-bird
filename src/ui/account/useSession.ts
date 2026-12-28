"use client";

import { useEffect, useMemo } from "react";
import { lastAccount, rememberSignedIn, type LastAccount } from "./accountHint";
import { authClient } from "./authClient";
import { unsent } from "@/editor/sync/unsent";
import { sessionExpired, setSessionExpired } from "./sessionExpired";

/** Set once the browser has had its first answer about the session. */
let known = false;

type Session = ReturnType<typeof authClient.useSession>;
type SessionData = NonNullable<Session["data"]>;

/** The session as the app shows it while the real one can't be reached: the person signed in here last. */
function standIn(a: LastAccount): SessionData {
  return { user: { id: a.id, email: a.email, name: a.name ?? "", ...(a.role ? { role: a.role } : {}) }, session: { userId: a.id } } as unknown as SessionData;
}

/**
 * The session, with `isPending` only until the first answer. Better Auth checks the session again whenever the tab
 * comes back into view, and signed out it reports that check as pending too. Taken at its word, the account button
 * would disappear for a moment, and the sign-in dialog with it (the email typed and the code step lost while the
 * code was being fetched from another tab). Each answer is remembered for the next visit's first paint (accountHint).
 *
 * When the check can't be reached (offline, B68 §14 / §19 W1) the person signed in here last is the session: their
 * account, tabs and records stay as they were. A real answer — signed in or out — always wins.
 */
export function useSession(): Session {
  const s = authClient.useSession();
  const answered = !s.isPending;
  const settled = answered && !s.error;
  const user = s.data?.user as (SessionData["user"] & { role?: string | null }) | undefined;
  const signedIn = !!user, userId = user?.id, email = user?.email, name = user?.name, role = user?.role ?? undefined;
  // the session ended while changes still wait here for the account: the person stays on their data, asked to sign in
  // again (mobile 1.10) — not turned into a guest
  const waiting = unsent.get(), kept = lastAccount();
  // (asked about again, as when the tab is looked at, it stays ended: not a guest's page for that moment)
  const expired = !signedIn && !!waiting && waiting === kept?.id && (settled || (s.isPending && sessionExpired()));
  useEffect(() => {
    if (answered) known = true;
    setSessionExpired(expired);
    if (expired) return;
    if (settled) rememberSignedIn(signedIn, userId, userId && email ? { id: userId, email, ...(name ? { name } : {}), ...(role ? { role } : {}) } : undefined);
  }, [answered, settled, signedIn, userId, email, name, role, expired]);
  const unreachable = !!s.error && !s.data;
  const last = unreachable || expired ? kept : null;
  const offline = useMemo(() => (last ? standIn(last) : null), [last]);
  if (offline) return { ...s, data: offline, isPending: false };
  return known && s.isPending ? { ...s, isPending: false } : s;
}
