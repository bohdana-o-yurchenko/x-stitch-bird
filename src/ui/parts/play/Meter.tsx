"use client";

import { Meter } from "../../kit";
import { choice, definePlay, flag, number, some, text, width } from "./play";

export const MeterPlay = definePlay({
  height: 160,
  knobs: {
    label: text("Прогрес"),
    value: number(45, { max: 200 }),
    coming: number(0, { max: 200 }),
    was: number(0, { max: 200 }),
    wrong: number(0, { max: 200 }),
    max: number(100, { min: 1, max: 200 }),
    size: choice<"md" | "big" | "thin">({ md: 1, big: 1, thin: 1 }, "md"),
    words: choice<"none" | "under" | "above" | "head" | "main">({ none: 1, under: 1, above: 1, head: 1, main: 1 }, "none"),
    left: text("45 %"),
    right: text("≈ 24 дні"),
    limit: flag(),
    progress: flag(),
    hints: flag(),
    split: flag(),
    width: width(320),
  },
  draw: ({ coming, was, wrong, words, left, right, hints, split, ...v }) => (
    <Meter {...v} coming={coming || undefined} was={was || undefined} wrong={wrong || undefined} words={some(words)} left={left || undefined} right={right || undefined}
      hints={hints ? { value: "Є", coming: "У дорозі", missing: "Бракує" } : undefined} split={split ? [{ label: "Хрестики", value: 30 }, { label: "Бекстіч", value: 15 }] : undefined} />
  ),
});
