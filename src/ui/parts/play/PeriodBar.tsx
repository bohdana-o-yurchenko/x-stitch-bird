"use client";

import { PeriodBar } from "../../projects/PeriodBar";
import { choice, definePlay, flag, number, width } from "./play";

export const PeriodBarPlay = definePlay({
  knobs: {
    shown: choice<"month" | "year" | "all">({ month: 1, year: 1, all: 1 }, "month"),
    year: number(2026, { min: 2024, max: 2026 }),
    month: number(12, { min: 1, max: 12 }),
    prev: flag(true),
    next: flag(),
    width: width(240),
  },
  draw: ({ shown, year, month, prev, next }) => {
    const at = (m: number) => `${year}-${String(Math.min(12, Math.max(1, m))).padStart(2, "0")}`;
    return <PeriodBar month={shown === "month" ? at(month) : null} year={shown === "all" ? null : year} now="2026-12-23" years={[2026, 2025, 2024]} prev={prev ? at(month - 1) : null} next={next ? at(month + 1) : null} />;
  },
});
