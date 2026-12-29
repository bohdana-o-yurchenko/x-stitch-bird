"use client";

import { SourceChip } from "../../kit";
import { choice, definePlay, flag, text } from "./play";

const FROM = ["зі скрині", "з набору", "купити"];

export const SourceChipPlay = definePlay({
  knobs: { label: text(FROM[0]), title: text("Звідки"), size: choice<"sm" | "lg">({ sm: 1, lg: 1 }, "sm"), items: flag(true) },
  draw: ({ label, title, size, items }, set) => (
    <SourceChip label={label} title={title || undefined} size={size} items={items ? FROM.map((from) => ({ label: from, checked: from === label, onClick: () => set({ label: from }) })) : []} />
  ),
});
