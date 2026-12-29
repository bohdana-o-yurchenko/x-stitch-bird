"use client";

import { InEditor } from "../InEditor";
import { KeySample } from "../keySample";
import { choice, definePlay, flag, text } from "./play";

export const KeyFormPlay = definePlay({
  height: 560,
  knobs: {
    mode: choice<"single" | "blend">({ single: 1, blend: 1 }, "single"),
    repeats: text(),
    canSave: flag(true),
    editing: flag(),
  },
  draw: ({ mode, repeats, canSave, editing }, set) => (
    <InEditor><div style={{ width: 360 }}><KeySample blend={mode === "blend"} onMode={(m) => set({ mode: m === "blend" ? "blend" : "single" })} repeats={repeats || null} canSave={canSave} editing={editing} /></div></InEditor>
  ),
});
