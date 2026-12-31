"use client";

import { LOOKS, type Look } from "@/core/looks";
import { ThemePick } from "../../theme/ThemePick";
import { choice, definePlay } from "./play";

export const ThemePickPlay = definePlay({
  height: 320,
  knobs: {
    look: choice<Look>(Object.fromEntries(LOOKS.map((x) => [x, 1])) as Record<Look, 1>, "937-light"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
  },
  // with `onPick` the choice stays here: nothing is stored
  draw: ({ look, size }, set) => (
    <div style={{ padding: 16, background: "var(--float)", borderRadius: "var(--radius-float)" }}><ThemePick look={look} size={size} onPick={(next) => set({ look: next })} /></div>
  ),
});
