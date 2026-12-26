"use client";

import type { ComponentProps } from "react";
import { IconButton, iconsInRowClass } from "../../kit";
import { useFormFactor } from "../../hooks/useFormFactor";
import { SampleBoard, StateBoard, type StateRow } from "../StateBoard";

const STATES = ["Normal", "Hover", "Focus", "Pressed", "Disabled", "Busy"] as const;
type State = (typeof STATES)[number];

const row = (name: string, look: ComponentProps<typeof IconButton>): StateRow<State> => ({
  name,
  draw: (state) => <IconButton {...look} disabled={state === "Disabled"} busy={state === "Busy"} />,
});

/** The board IconButton-states, and beside it: a toggle that is on, a quiet sign, one on a soft ground. */
export function IconButtonExample() {
  const touch = useFormFactor() !== "laptop";
  const size = touch ? "lg" : "md";
  return (
    <>
      <StateBoard
        states={STATES}
        rows={[
          row("Icon", { icon: "dots", label: "Ще", size }),
          row("On", { icon: "pencil", label: "Малювання", pressed: true, size }),
          row("In focus", { icon: "star", label: "У фокусі", variant: "accent", pressed: true, size }),
          row("Quiet", { icon: "x", label: "Згорнути", variant: "quiet", size }),
          row("Filled", { icon: "plus", label: "Новий проєкт", variant: "filled", size }),
          row("Soft", { icon: "needle", label: "Додати сьогоднішні хрестики", variant: "soft", size }),
          row("Danger", { icon: "trash", label: "Видалити", variant: "danger", size }),
          row("Small", { icon: "x", label: "Закрити", size: "sm" }),
        ]}
      />
      <SampleBoard items={[{
        name: "In a row: no ground of their own", draw: (
          <div className={iconsInRowClass}>
            <IconButton icon="star" label="У фокус" size={size} />
            <IconButton icon="dots" label="Ще" size={size} />
          </div>
        ),
      }]} />
    </>
  );
}
