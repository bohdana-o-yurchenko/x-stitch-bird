"use client";

import { LiveCheck } from "../examples/CheckList";
import { definePlay, number, width } from "./play";

export const CheckListPlay = definePlay({
  knobs: { size: number(20, { min: 1, max: 40 }), picked: number(3, { max: 40 }), width: width(372) },
  draw: ({ size, picked }) => <LiveCheck key={picked} size={size} picked={picked || null} />,
});
