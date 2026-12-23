/* The picture's colours (SPEC §15.76): always light. */

import type { ShareColours } from "./types";

const PAPER: ShareColours = { paper: "#f4efe6", ink: "#2b2620", muted: "#7a7064", line: "#e2d9ca", accent: "#b5452f" };

/**
 * The theme's own colours when it's a light one, else the default light ones. `theme`: the page's, `read`: the value of
 * one of its CSS variables ("" for none).
 */
export function shareColours(theme: string | undefined, read: (name: string) => string): ShareColours {
  if (theme === "dark" || theme === "black") return PAPER;
  const v = (name: string, d: string) => read(name).trim() || d;
  return { paper: v("--bg", PAPER.paper), ink: v("--ink", PAPER.ink), muted: v("--muted", PAPER.muted), line: v("--line", PAPER.line), accent: v("--accent", PAPER.accent) };
}
