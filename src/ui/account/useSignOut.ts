"use client";

import { useState } from "react";
import { forgetAccountKeys } from "@/core/storageKey";
import { sharedLibrary } from "@/editor/library";
import { accountSync } from "@/editor/sync/account";
import { patternsWaiting } from "@/editor/sync/patternOwner";
import { useRouter } from "@/i18n/navigation";
import { forgetUsage } from "../common/usage";
import { authClient } from "./authClient";

/** What the account hasn't had yet: the records' changes and the designs. Asked about before signing out. */
const waitingForAccount = () => (accountSync.get().engine?.pending() ?? 0) + patternsWaiting();

/** The session ends; nothing else (an account just deleted needs no more). */
export const endSession = () => authClient.signOut();

/**
 * Signing out, from wherever it's asked: changes not in the account yet are asked about first (`waiting` > 0 — the
 * screen asks, with *Wait for sync* and *Sign out anyway*), then `before` (the account's patterns leave this browser),
 * the session ends, its cached keys go and its records engine closes (its database stays, for the next sign-in),
 * then `after`, and on to the landing page (decided 23 Dec 2026) — but not when the session couldn't be ended (offline):
 * the landing would lead a session still there straight back. A page needs neither; the editor passes its own.
 */
export function useSignOut({ before, after }: { before?: () => Promise<unknown>; after?: () => void } = {}) {
  const router = useRouter();
  const [waiting, setWaiting] = useState(0);
  const signOut = async () => {
    await (before ? before() : sharedLibrary().forgetAccountHere());
    const ended = await endSession();
    forgetUsage();
    forgetAccountKeys();
    void accountSync.use(null);
    after?.();
    if (ended.error) router.refresh();
    else router.push("/");
  };
  return {
    waiting,
    /** Sign out — or ask about what is waiting first. */
    ask: () => {
      const n = waitingForAccount();
      if (n) setWaiting(n);
      else void signOut();
    },
    signOut,
    cancel: () => setWaiting(0),
    waitForSync: () => accountSync.get().engine?.wake(),
  };
}
