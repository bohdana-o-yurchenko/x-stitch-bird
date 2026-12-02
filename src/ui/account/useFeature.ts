"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { FeatureId, Level } from "@/core/access/access";
import { accessStore, levelOf } from "@/editor/access";
import { useSession } from "./useSession";

/**
 * A feature's level for the signed-in user (SPEC §15.68): `use`, `read` (their own data only) or `none`. Only hides
 * and shows — the server checks every request itself. `none` until the account's answer has come.
 */
export function useFeature(f: FeatureId): Level {
  const { data } = useSession();
  const user = data?.user?.id ?? null;
  useEffect(() => accessStore.load(user), [user]);
  const access = useSyncExternalStore(accessStore.subscribe, () => accessStore.get(user), () => null);
  return levelOf(access, f);
}

/** As `useFeature`, but null until the account's answer has come (to tell "not granted" from "not known yet"). */
export function useFeatureKnown(f: FeatureId): Level | null {
  const { data } = useSession();
  const user = data?.user?.id ?? null;
  useEffect(() => accessStore.load(user), [user]);
  const access = useSyncExternalStore(accessStore.subscribe, () => accessStore.get(user), () => null);
  return access ? levelOf(access, f) : null;
}
