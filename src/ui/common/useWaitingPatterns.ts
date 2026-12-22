"use client";

import { useSyncExternalStore } from "react";
import type { SyncStatus as Status } from "@/editor/sync/engine";
import { patternEvents, patternsReady, patternsWaiting } from "@/editor/sync/patternOwner";

const watch = (l: () => void) => {
  const off = patternEvents.subscribe(l);
  // read from this device's books: nothing until they're loaded
  void patternsReady().then(l);
  return off;
};

/** The designs the account hasn't taken: they go up by their own path, not the outbox. */
export const useWaitingPatterns = () => useSyncExternalStore(watch, patternsWaiting, () => 0);

/** What waits, by kind, the designs first. */
export function kindsWaiting(status: Status, patterns: number): [string, number | undefined][] {
  const kinds: [string, number | undefined][] = Object.entries(status.pendingByKind);
  return patterns ? [["pattern", patterns], ...kinds] : kinds;
}
