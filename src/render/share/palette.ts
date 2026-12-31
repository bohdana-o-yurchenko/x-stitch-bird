/* The picture's colours (SPEC §15.76): always light. */

import { DEFAULT_GROUND } from "@/core/looks";
import type { ShareColours } from "./types";

/** The default look's. */
const PAPER: ShareColours = { paper: DEFAULT_GROUND, ink: "#1f2616", muted: "#535c42", line: "#c4cca7", accent: "#466710" };

/**
 * The look's own colours when it's a light one, else the default light ones. `theme`: the page's `data-theme`, `read`: the value of
 * one of its CSS variables ("" for none).
 */
export function shareColours(theme: string | undefined, read: (name: string) => string): ShareColours {
  if (theme?.endsWith("-dark")) return PAPER;
  const v = (name: string, d: string) => read(name).trim() || d;
  return { paper: v("--bg", PAPER.paper), ink: v("--ink", PAPER.ink), muted: v("--muted", PAPER.muted), line: v("--line", PAPER.line), accent: v("--accent", PAPER.accent) };
}

/** The stork's by its letters: white, the edge, black, red, the theme's accent. The picture is light, so a dark look's are left alone. */
export function storkColours(theme: string | undefined, read: (name: string) => string): Record<string, string> {
  const v = (name: string, d: string) => (theme?.endsWith("-dark") ? d : read(name).trim() || d);
  return { w: v("--stork-white", "#fffdf6"), e: v("--bird-edge", "#1a1a18"), k: v("--bird-black", "#1a1a18"), r: v("--stork-red", "#d02a3b"), g: v("--accent", PAPER.accent) };
}
