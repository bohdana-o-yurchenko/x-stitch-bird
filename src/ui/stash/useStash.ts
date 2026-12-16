"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Level } from "@/core/access/access";
import { stashStore, type StashState } from "@/editor/stash";
import { useRole } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";

const NONE: StashState = { items: null, failed: false };

/**
 * My stash for the signed-in user (SPEC §15.70), stitching's (§15.79): `use` — change it; `read` (no Pro) — see and
 * remove what's there; `none` — not shown at all.
 */
export function useStash(): StashState & { level: Level } {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known, the one here last time: their stash paints at once (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
  useEffect(() => void (user && stashStore.load(user)), [user]);
  const s = useSyncExternalStore(stashStore.subscribe, stashStore.get, () => NONE);
  return { ...(user ? s : NONE), level };
}
