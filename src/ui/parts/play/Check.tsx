"use client";

import { Check, Swatch } from "../../kit";
import { choice, definePlay, flag, text, width } from "./play";

export const CheckPlay = definePlay({
  knobs: {
    kind: choice<"check" | "radio" | "switch">({ check: 1, radio: 1, switch: 1 }, "check"),
    label: text("Лише мої"),
    checked: flag(),
    hint: text(),
    count: text(),
    picture: flag(),
    tile: flag(),
    error: flag(),
    disabled: flag(),
    size: choice<"md" | "lg">({ md: 1, lg: 1 }, "md"),
    width: width(300),
  },
  draw: ({ label, hint, count, picture, ...v }, set) => (
    <Check {...v} hint={hint || undefined} count={count || undefined} picture={picture ? <Swatch hex="#C72B3B" /> : undefined} onChange={(checked) => set({ checked })} aria-label={label ? undefined : "Вибір"}>{label || undefined}</Check>
  ),
});
