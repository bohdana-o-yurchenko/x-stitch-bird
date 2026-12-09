"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Level, RoleId } from "@/core/access/access";
import { accessStore, levelOf } from "@/editor/access";
import { useAccountUser } from "./useAccountUser";

/**
 * The account's answer (SPEC §15.68): asked once per account, kept for the page's life — for the person signed in, or,
 * before the session is known or while it can't be reached, the one here last time (its answer kept here, B68 W1).
 */
export function useAccess() {
  const user = useAccountUser();
  useEffect(() => accessStore.load(user), [user]);
  return useSyncExternalStore(accessStore.subscribe, () => accessStore.get(user), () => null);
}

/**
 * A role's level for the signed-in user (SPEC §15.79): `use`, `read` (looking and removing only —
 * stitching without Pro) or `none`. Only hides and shows — the server checks every request itself. `none` until the answer came.
 */
export function useRole(r: RoleId): Level {
  return levelOf(useAccess(), r);
}

/** As `useRole`, but null until the account's answer has come (to tell "not given" from "not known yet"). */
export function useRoleKnown(r: RoleId): Level | null {
  const access = useAccess();
  return access ? levelOf(access, r) : null;
}
