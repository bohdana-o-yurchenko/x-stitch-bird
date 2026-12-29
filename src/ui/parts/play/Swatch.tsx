"use client";

import { Swatch, type SwatchSize } from "../../kit";
import { choice, definePlay, flag, text } from "./play";

export const SwatchPlay = definePlay({
  knobs: {
    hex: text("#C72B3B"),
    size: choice<SwatchSize>({ sm: 1, md: 1, lg: 1, row: 1 }, "lg"),
    round: flag(),
    cloth: flag(),
    unknown: flag(),
    label: text("DMC 321"),
    inside: text(),
  },
  draw: ({ hex, label, inside, ...v }) => <Swatch {...v} hex={hex} label={label || undefined}>{inside || undefined}</Swatch>,
});
