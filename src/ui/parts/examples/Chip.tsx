"use client";

import type { ComponentProps } from "react";
import { Chip } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Pressed", "Disabled"] as const;
type State = (typeof STATES)[number];

const row = (name: string, look: ComponentProps<typeof Chip>, label = "квіти"): StateRow<State> => ({
  name,
  draw: (state) => <Chip {...look} disabled={state === "Disabled"}>{label}</Chip>,
});

export function ChipExample() {
  const size = useFormFactor() !== "laptop" ? "lg" : "md";
  return (
    <StateBoard
      states={STATES}
      rows={[
        row("Off", { size }),
        row("On", { size, pressed: true }),
        row("On, one of several", { size, pressed: true, icon: "check" }, "DMC"),
        row("Add", { size, add: true }, "Тег"),
      ]}
    />
  );
}
