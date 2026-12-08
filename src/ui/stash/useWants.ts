"use client";

import { useEffect, useSyncExternalStore } from "react";
import { wantsStore, type WantsState } from "@/editor/wants";
import { useRole } from "../account/useRole";
import { useSession } from "../account/useSession";

const NONE: WantsState = { items: null, failed: false };

/** The shopping list by hand (BACKLOG B61), stitching's: read once per account. */
export function useWants(): WantsState {
  const level = useRole("stitch");
  const { data } = useSession();
  const user = level === "none" ? null : (data?.user?.id ?? null);
  useEffect(() => wantsStore.load(user), [user]);
  const s = useSyncExternalStore(wantsStore.subscribe, wantsStore.get, () => NONE);
  return user ? s : NONE;
}
