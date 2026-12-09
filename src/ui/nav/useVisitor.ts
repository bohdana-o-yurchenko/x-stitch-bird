"use client";

import { useMemo } from "react";
import { PAGES, homeOf, type Visitor } from "@/core/nav/pages";
import { useIsAdmin } from "../account/useIsAdmin";
import { useMode, type Mode } from "../account/mode";
import { useAccess } from "../account/useRole";
import { useAccountUser } from "../account/useAccountUser";

/** The person as the pages' list sees them (core/nav); `roles` null until the account's answer has come. */
export function useVisitor(): Visitor {
  // signed in: the session says so — or, unknown or unreachable yet, someone was here last time (B68 W1)
  const signedIn = !!useAccountUser();
  const admin = useIsAdmin();
  const access = useAccess();
  return useMemo(() => ({ signedIn, admin, roles: access?.roles ?? null, features: [] }), [signedIn, admin, access]);
}

/** Someone signed in, for drawing menus: roles not known yet are guessed from the mode this browser kept. */
export const signedInGuess = (who: Visitor, mode: Mode): Visitor => ({ ...who, signedIn: true, roles: who.roles ?? { design: "none", stitch: "none", [mode]: "use" } });

/** The address of the signed-in person's main page. */
export function useHomePath(): string {
  const who = useVisitor(), mode = useMode();
  return PAGES[homeOf(signedInGuess(who, mode), mode)].path;
}
