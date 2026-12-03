"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Level } from "@/core/access/access";
import { stashStore, type StashState } from "@/editor/stash";
import { useRole } from "../account/useRole";
import { useSession } from "../account/useSession";

const NONE: StashState = { items: null, failed: false };

/**
 * My stash for the signed-in user (SPEC §15.70), stitching's (§15.79): `use` — change it; `read` (no Pro) — see and
 * remove what's there; `none` — not shown at all.
 */
export function useStash(): StashState & { level: Level } {
  const level = useRole("stitch");
  const { data } = useSession();
  const user = level === "none" ? null : (data?.user?.id ?? null);
  useEffect(() => stashStore.load(user), [user]);
  const s = useSyncExternalStore(stashStore.subscribe, stashStore.get, () => NONE);
  return { ...(user ? s : NONE), level };
}
