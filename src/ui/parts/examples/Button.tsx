"use client";

import type { ComponentProps } from "react";
import { Button } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Pressed", "Disabled", "Busy"] as const;
type State = (typeof STATES)[number];

const row = (name: string, look: ComponentProps<typeof Button>, label = "Зберегти"): StateRow<State> => ({
  name,
  draw: (state) => <Button {...look} disabled={state === "Disabled"} busy={state === "Busy"}>{label}</Button>,
});

/** Today's button, before step 3.4a: its six looks and three sizes. */
export function ButtonExample() {
  const touch = useFormFactor() !== "laptop";
  const size = touch ? "lg" : "md";
  return (
    <StateBoard
      states={STATES}
      rows={[
        row("Default", { size }),
        row("Primary", { size, variant: "primary" }),
        row("Soft", { size, variant: "soft" }),
        row("Ghost", { size, variant: "ghost" }),
        row("Danger", { size, variant: "danger" }, "Видалити"),
        row("Danger, words", { size, variant: "dangerText" }, "Видалити"),
        row("Pressed in", { size, pressed: true }),
        ...(touch ? [] : [row("Small", { size: "sm" })]),
      ]}
    />
  );
}
