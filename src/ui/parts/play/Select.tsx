"use client";

import { Select } from "../../kit";
import { choice, definePlay, flag, number, text, width } from "./play";

export const SelectPlay = definePlay({
  knobs: {
    label: text("Порядок"),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    options: number(4, { min: 1, max: 40 }),
    value: number(1, { min: 1, max: 40 }),
    groups: flag(),
    disabled: flag(),
    error: flag(),
    width: width(200),
  },
  draw: ({ options, value, groups, ...v }, set) => (
    <Select {...v} style={{ width: "100%" }} value={Math.min(value, options)} onChange={(value) => set({ value })}
      options={Array.from({ length: options }, (_, i) => ({ value: i + 1, label: `Сторінка ${i + 1}`, group: groups ? (i * 2 < options ? "Дизайн" : "Ключ") : undefined, disabled: i === 2 }))} />
  ),
});
