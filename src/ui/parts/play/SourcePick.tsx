"use client";

import { SourcePick } from "../../common/SourcePick";
import { choice, definePlay, flag, text } from "./play";

export const SourcePickPlay = definePlay({
  knobs: {
    what: text("Муліне"),
    value: choice<"kit" | "stash" | "own">({ kit: 1, stash: 1, own: 1 }, "kit"),
    own: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    disabled: flag(),
  },
  draw: (v, set) => <SourcePick {...v} testId="pg-source" onChange={(value) => set({ value })} />,
});
