"use client";

import { useState } from "react";
import { forgetAccountKeys } from "@/core/storageKey";
import { createLibrary } from "@/editor/library";
import { accountSync } from "@/editor/sync/account";
import { useRouter } from "@/i18n/navigation";
import { forgetUsage } from "../common/usage";
import { authClient } from "./authClient";

/**
 * Signing out of a page without the editor (mobile plan 3.4): changes not in the account yet are asked about first
 * (`waiting` > 0 — the screen asks, with *Wait for sync* and *Sign out anyway*), then the account's patterns leave this
 * browser, the session ends, its cached keys go and its records engine closes (its database stays, for the next sign-in).
 */
export function useSignOut() {
  const router = useRouter();
  const [waiting, setWaiting] = useState(0);
  const signOut = async () => {
    await createLibrary().forgetAccountHere();
    await authClient.signOut();
    forgetUsage();
    forgetAccountKeys();
    void accountSync.use(null);
    router.refresh();
  };
  return {
    waiting,
    /** Sign out — or ask about what is waiting first. */
    ask: () => {
      const n = accountSync.get().engine?.pending() ?? 0;
      if (n) setWaiting(n);
      else void signOut();
    },
    signOut,
    cancel: () => setWaiting(0),
    waitForSync: () => accountSync.get().engine?.wake(),
  };
}
