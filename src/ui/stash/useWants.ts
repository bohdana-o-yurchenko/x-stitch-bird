"use client";

import { useEffect, useSyncExternalStore } from "react";
import { wantsStore, type WantsState } from "@/editor/wants";
import { useRole } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";

const NONE: WantsState = { items: null, failed: false };

/** The shopping list by hand (BACKLOG B61), stitching's: read once per account. */
export function useWants(): WantsState {
  const level = useRole("stitch");
  // the person signed in — or, before the session is known or offline, the one here last time (W1)
  const account = useAccountUser();
  const user = level === "none" ? null : account;
  useEffect(() => wantsStore.load(user), [user]);
  const s = useSyncExternalStore(wantsStore.subscribe, wantsStore.get, () => NONE);
  return user ? s : NONE;
}
