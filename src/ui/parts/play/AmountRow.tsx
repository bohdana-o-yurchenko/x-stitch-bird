"use client";

import { AmountRow } from "../../common/AmountRow";
import { choice, definePlay, flag, text, width } from "./play";

export const AmountRowPlay = definePlay({
  knobs: {
    control: choice<"field" | "stepper" | "none">({ field: 1, stepper: 1, none: 1 }, "field"),
    colour: flag(true),
    code: text("DMC 321"),
    name: text("Red"),
    hex: text("#C72B3B"),
    round: flag(),
    what: text("DMC"),
    value: text("2"),
    unit: text("м"),
    per: text(),
    bin: flag(true),
    press: flag(),
    width: width(420),
  },
  draw: ({ control, colour, code, name, hex, round, what, value, unit, per, bin, press }, set) => (
    <AmountRow colour={colour ? { hex, round, label: code, name } : undefined} what={colour ? undefined : what} per={per || undefined}
      onColour={press ? { label: "Замінити", press: () => {} } : undefined}
      field={control === "field" ? { value, onChange: (next: string) => set({ value: next }), unit: unit || undefined, label: `Скільки ${code}` } : undefined}
      stepper={control === "stepper" ? { value: Number(value.replace(",", ".")) || 0, onStep: (d: number) => set({ value: String((Number(value.replace(",", ".")) || 0) + d) }), unit: unit || undefined, label: `Скільки ${code}`, labels: { dec: "Менше", inc: "Більше" } } : undefined}
      onRemove={bin ? { label: `Прибрати ${code}`, press: () => {} } : undefined} />
  ),
});
