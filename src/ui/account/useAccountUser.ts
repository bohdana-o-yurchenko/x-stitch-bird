"use client";

import { useEffect, useState } from "react";
import { accountSync } from "@/editor/sync/account";
import { lastUser } from "./accountHint";
import { useSessionExpired } from "./sessionExpired";
import { useSession } from "./useSession";

/**
 * Whose records to show (B68 §19 W1): the session's person — and, until the session is known, the one signed in
 * here last time, so their records paint from this device at once; the session check runs behind. If it says someone
 * else (or no one), that's who it is; when it can't be reached (offline), the last one stays. Opens (and closes) their
 * records engine.
 */
export function useAccountUser(): string | null {
  const { data, isPending, error } = useSession();
  const [hint] = useState(lastUser);
  // not known yet, or not reachable (offline): the person here last time — a session that answered is the word
  const user = isPending || (error && !data) ? hint : (data?.user?.id ?? null);
  // signed in again, the same person: said to the engine too, which goes on
  const expired = useSessionExpired();
  useEffect(() => void accountSync.use(user), [user, expired]);
  return user;
}
