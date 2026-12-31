"use client";

import { StockMeter } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

export const StockMeterPlay = definePlay({
  knobs: {
    label: text("Муліне DMC 321"),
    need: flag(true),
    have: number(3),
    coming: number(1),
    missing: number(2),
    look: choice<"line" | "bar" | "words">({ line: 1, bar: 1, words: 1 }, "bar"),
    left: text("є 3 з 6"),
    right: text("бракує 2"),
    hints: flag(true),
    width: width(280),
  },
  draw: ({ label, need, have, coming, missing, look, left, right, hints }) => (
    <StockMeter label={label} look={look} parts={need ? { have, coming, missing } : null} left={left || undefined} right={right || undefined} hints={hints ? { value: "Є", coming: "У дорозі", missing: "Бракує" } : undefined} />
  ),
});
