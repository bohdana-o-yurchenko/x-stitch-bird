"use client";

import { Logo } from "../../kit";
import { definePlay, number } from "./play";

export const LogoPlay = definePlay({
  height: 220,
  knobs: { size: number(64, { min: 16, max: 160, step: 4 }) },
  draw: (v) => <Logo {...v} />,
});
