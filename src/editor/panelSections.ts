import { local } from "@/core/storageKey";
/*
 * The side panel's section (SPEC §15.32): the one shown below the key (picked in the bar along its bottom), whether
 * it's unfolded, and its height. Both are per-browser preferences, kept in localStorage; the editor holds the shown list so a
 * command (Pattern ▸ …, a guide, adding a picture behind the chart) can bring one into view.
 */

const SHOWN_KEY = "panelSections";
const OPEN_KEY = "openSection";
const HEIGHT_KEY = "sectionHeight";

/** The unfolded section's height, at first. */
export const SECTION_HEIGHT = 320;

/** The section shown (at most one: SPEC §15.32). */
export function savedSections(): string[] {
  try {
    const v = JSON.parse(local.get(SHOWN_KEY) || "null") as unknown;
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(-1) : ["totals"];
  } catch {
    return ["totals"];
  }
}

export function saveSections(list: string[]) {
  try {
    local.set(SHOWN_KEY, JSON.stringify(list));
  } catch {
    // private mode: not remembered
  }
}

/** The one unfolded section (null: all folded). */
export function savedOpen(): string | null {
  try {
    const v = local.get(OPEN_KEY);
    return v === null ? "totals" : v || null;
  } catch {
    return "totals";
  }
}

export function saveOpen(id: string | null) {
  try {
    local.set(OPEN_KEY, id ?? "");
  } catch {
    // not remembered
  }
}

export function savedHeight(): number {
  try {
    return Number(local.get(HEIGHT_KEY)) || SECTION_HEIGHT;
  } catch {
    return SECTION_HEIGHT;
  }
}

export function saveHeight(h: number) {
  try {
    local.set(HEIGHT_KEY, String(Math.round(h)));
  } catch {
    // not remembered
  }
}
