"use client";

import { Stepper } from "../../kit";
import { choice, definePlay, flag, number, text } from "./play";

export const StepperPlay = definePlay({
  knobs: {
    value: number(2, { min: -1000, max: 1000, step: 0.5 }),
    step: number(0.5, { min: 0.5, max: 10, step: 0.5 }),
    min: number(0, { min: -1000, max: 1000, step: 0.5 }),
    max: number(1000, { min: -1000, max: 1000, step: 0.5 }),
    unit: text("мот."),
    label: text("Скільки купити"),
    size: choice<"sm" | "md" | "lg">({ sm: 1, md: 1, lg: 1 }, "md"),
    typed: flag(true),
    big: flag(),
    wide: flag(),
    centred: flag(),
    onEmpty: flag(),
    disabled: flag(),
    error: flag(),
    width: number(220, { min: 160, max: 600, step: 20 }),
  },
  draw: ({ value, typed, unit, onEmpty, ...v }, set) => (
    <div style={v.big || v.wide ? undefined : { display: "inline-grid" }}>
      <Stepper {...v} value={value} unit={unit || undefined} onStep={(d) => set({ value: value + d })} onValue={typed ? (n) => set({ value: n }) : undefined} onEmpty={onEmpty ? () => set({ value: 2 }) : undefined}
        labels={{ dec: "Менше", inc: "Більше" }} locale="uk" />
    </div>
  ),
});
