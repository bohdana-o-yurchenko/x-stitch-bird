"use client";

import { useEffect, useSyncExternalStore } from "react";
import { accountUsage, type AccountUsage } from "@/editor/library";

/*
 * What the account holds against its limits (SPEC §15.35, §15.40), read once for every part that shows it: the
 * storage meter on My designs and Projects, the account menu. The last reading stays, so a page opened again shows
 * it at once (no meter coming in late, B65).
 */

let last: AccountUsage | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

/** Read it again (after a change that fills or frees space); `signedIn`: the session is known to be. */
export function readUsage(signedIn = false) {
  void accountUsage(signedIn).then((u) => {
    if (!u) return;
    last = u;
    emit();
  });
}

/** The account's usage while `signedIn` (read on arrival); null until known, and signed out. */
export function useAccountUsage(signedIn: boolean): AccountUsage | null {
  const usage = useSyncExternalStore(subscribe, () => last, () => null);
  useEffect(() => {
    if (signedIn) readUsage(true);
  }, [signedIn]);
  return signedIn ? usage : null;
}

/** Signed out: the next account starts with nothing known. */
export function forgetUsage() {
  last = null;
  emit();
}
