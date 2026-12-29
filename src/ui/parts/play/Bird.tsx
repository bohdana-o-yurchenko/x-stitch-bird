"use client";

import { Bird, type BirdKind } from "../../kit";
import { choice, definePlay, number } from "./play";

export const BirdPlay = definePlay({
  height: 320,
  knobs: { kind: choice<BirdKind>({ twig: 1, key: 1, look: 1, torn: 1, sleep: 1, gift: 1 }, "twig"), size: number(120, { min: 32, max: 260, step: 4 }) },
  draw: (v) => <Bird {...v} />,
});
