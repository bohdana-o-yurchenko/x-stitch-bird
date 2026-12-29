"use client";

import { Choice, Tabs } from "../../kit";
import { choice, definePlay, flag, optionalIcon, some, text, width } from "./play";

export const ChoicePlay = definePlay({
  knobs: {
    label: text("Хрестики"),
    note: text(),
    icon: optionalIcon(),
    group: flag(true),
    head: flag(),
    first: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    value: choice<"bw" | "contrast" | "colour">({ bw: 1, contrast: 1, colour: 1 }, "colour"),
    width: width(440),
  },
  draw: ({ label, note, icon, value, ...v }, set) => (
    <Choice {...v} label={label} note={note || undefined} icon={some(icon)}>
      <Tabs size={v.size === "lg" ? "lg" : "sm"} value={value} onChange={(next) => set({ value: next })} options={[{ value: "bw", label: "Ч/б" }, { value: "contrast", label: "Контраст" }, { value: "colour", label: "Кольори" }]} />
    </Choice>
  ),
});
