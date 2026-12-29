"use client";

import { HuePicker } from "../../common/HuePicker";
import type { Family } from "@/core/catalog/colourInfo";
import { choice, definePlay, flag } from "./play";

export const HuePickerPlay = definePlay({
  knobs: {
    value: choice<Family | "none">({ none: 1, red: 1, orange: 1, yellow: 1, green: 1, teal: 1, blue: 1, purple: 1, pink: 1, brown: 1, neutral: 1 }, "blue"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    disabled: flag(),
  },
  draw: ({ value, ...v }, set) => <HuePicker {...v} value={value === "none" ? null : value} onPick={(f) => set({ value: f ?? "none" })} />,
});
