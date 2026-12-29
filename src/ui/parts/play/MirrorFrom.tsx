"use client";

import type { MirrorFromCentre } from "@/core/transform/wholeChart";
import { MirrorFromView } from "../../dialogs/simple/MirrorFromView";
import { choice, definePlay, flag, Opener } from "./play";

export const MirrorFromPlay = definePlay({
  knobs: {
    dir: choice<MirrorFromCentre>({ leftToRight: 1, rightToLeft: 1, topToBottom: 1, bottomToTop: 1, quad: 1 }, "leftToRight"),
    targetFull: flag(),
  },
  draw: (v, set) => <Opener>{(close) => <MirrorFromView {...v} setDir={(dir) => set({ dir })} mirror={close} onClose={close} />}</Opener>,
});
