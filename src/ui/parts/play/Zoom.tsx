"use client";

import { Zoom } from "../../common/Zoom";
import { choice, definePlay, flag, number } from "./play";

export const ZoomPlay = definePlay({
  knobs: { percent: number(100, { min: 25, max: 400, step: 25 }), fit: choice<"fit" | "width">({ fit: 1, width: 1 }, "fit"), min: flag(), max: flag(), keys: flag() },
  draw: (v, set) => <Zoom {...v} onOut={() => set({ percent: Math.max(25, v.percent - 25) })} onIn={() => set({ percent: Math.min(400, v.percent + 25) })} onFit={() => set({ percent: 100 })} />,
});
