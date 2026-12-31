"use client";

import { Spinner, Waiting } from "../../kit";
import { choice, definePlay, flag, number, some, text } from "./play";

export const SpinnerPlay = definePlay({
  height: 280,
  knobs: { size: choice<"none" | "sm" | "lg">({ none: 1, sm: 1, lg: 1 }, "none"), label: text("Завантаження"), waiting: flag(), placeHeight: number(200, { min: 40, max: 320, step: 20 }) },
  draw: ({ size, label, waiting, placeHeight }) => (waiting
    ? <Waiting key={placeHeight} size={some(size)} label={label} height={placeHeight} />
    : <Spinner size={some(size)} label={label} />),
});
