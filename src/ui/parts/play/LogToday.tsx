"use client";

import { LogToday } from "../../common/LogToday";
import { choice, definePlay, flag, text, width } from "./play";

export const LogTodayPlay = definePlay({
  height: 220,
  knobs: {
    value: text("100"),
    by: choice<"crosses" | "percent">({ crosses: 1, percent: 1 }, "crosses"),
    switchable: flag(true),
    word: choice<"none" | "side" | "top">({ none: 1, side: 1, top: 1 }, "none"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    row: flag(),
    busy: flag(),
    width: width(340),
  },
  draw: ({ value, by, switchable, word, ...v }, set) => {
    // 3900 of 4100 done, as in the example
    const n = Number(value.replace(",", ".")) || 0, adds = by === "percent" ? Math.max(0, Math.round((4100 * n) / 100) - 3900) : n;
    return <LogToday {...v} value={value} onChange={(next) => set({ value: next })} by={by} onBy={switchable ? (next) => set({ by: next, value: "" }) : undefined} adds={adds} word={word === "none" ? undefined : word} onAdd={() => set({ value: "" })} />;
  },
});
