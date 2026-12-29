"use client";

import { Chip } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text } from "./play";

export const ChipPlay = definePlay({
  knobs: {
    label: text("квіти"),
    pressed: choice<"none" | "true" | "false">({ none: 1, true: 1, false: 1 }, "false"),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    icon: optionalIcon(),
    add: flag(),
    disabled: flag(),
  },
  draw: ({ label, pressed, icon, ...v }, set) => (
    <Chip {...v} icon={some(icon)} pressed={pressed === "none" ? undefined : pressed === "true"} onClick={pressed === "none" ? undefined : () => set({ pressed: pressed === "true" ? "false" : "true" })}>{label}</Chip>
  ),
});
