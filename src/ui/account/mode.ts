"use client";

import { useSyncExternalStore } from "react";
import { MODE_KEY } from "./modeBoot";

/**
 * Design or stitch (SPEC §15.79): what the app is for right now, switched on the pages' bar and kept in this browser.
 * Design — My patterns, the editor's tools, which patterns use a colour; stitch — Projects and the stash. Floss, Beads
 * and Fabrics are in both, each showing its side. Without the projects feature it's always design.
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
