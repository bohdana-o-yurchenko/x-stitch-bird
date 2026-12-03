"use client";

import { useSyncExternalStore } from "react";
import { MODES_KEY, MODE_KEY } from "./modeBoot";
import { useRoleKnown } from "./useRole";

/**
 * Design or stitch (SPEC §15.79): what the app is for right now. Design — My patterns, the editor's tools, which
 * patterns use a colour; stitch — Projects and the stash. Floss, Beads and Fabrics are in both, each showing its side.
 * The account's roles decide: one role — that mode, no switch; both (and admins) — the switch on the pages' bar, the
 * choice kept in this browser; none — design.
 */
export type Mode = "design" | "stitch";
const KEY = MODE_KEY;

const read = (): Mode => {
  try {
    return localStorage.getItem(KEY) === "stitch" ? "stitch" : "design";
  } catch {
    return "design";
  }
};
let mode: Mode | null = null;
const listeners = new Set<() => void>();

export function setMode(next: Mode) {
  mode = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  if (next === "stitch") document.documentElement.dataset.mode = "stitch";
  else delete document.documentElement.dataset.mode;
  listeners.forEach((l) => l());
}

/** The account's roles: which modes it has (null until the account's answer has come). */
export function useRoles(): { design: boolean; stitch: boolean } | null {
  const design = useRoleKnown("design"), stitch = useRoleKnown("stitch");
  if (!design || !stitch) return null;
  // a role only to look with (stitching without Pro) is still that role
  const d = design !== "none", st = stitch !== "none";
  // signed out (no role at all): the app as it always was — designing
  return d || st ? { design: d, stitch: st } : { design: true, stitch: false };
}

/**
 * Stitching only (SPEC §15.80): patterns aren't edited — said plainly where one would. Null until known; this
 * browser's guess (`guess`) meanwhile: the mode it kept is stitching and there was no switch.
 */
export function useStitchOnly(): boolean | null {
  const roles = useRoles();
  return roles ? roles.stitch && !roles.design : null;
}
export function guessStitchOnly(): boolean {
  try {
    return localStorage.getItem(KEY) === "stitch" && localStorage.getItem(MODES_KEY) !== "both";
  } catch {
    return false;
  }
}

/** Both roles (the switch), kept for the next first paint. */
export function rememberBoth(both: boolean) {
  try {
    if (both) localStorage.setItem(MODES_KEY, "both");
    else localStorage.removeItem(MODES_KEY);
  } catch {}
  if (both) document.documentElement.dataset.modes = "both";
  else delete document.documentElement.dataset.modes;
}

/** Sets the marks from what's remembered (MarksSync). */
export function restoreModeMarks() {
  try {
    const d = document.documentElement;
    if (localStorage.getItem(KEY) === "stitch") d.dataset.mode = "stitch";
    if (localStorage.getItem(MODES_KEY) === "both") d.dataset.modes = "both";
  } catch {}
}

/** The mode now (on the server, and in a page drawn there: design — the bar hides what isn't by the html's mark). */
export function useMode(): Mode {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => (mode ??= read()),
    () => "design",
  );
}

/** Where each mode starts: its own main page. */
export const homeOf = (m: Mode) => (m === "stitch" ? "/projects" : "/patterns");
