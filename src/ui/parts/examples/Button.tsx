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

/** The board Button-states, and beside it: with a sign, with a caret, on, and a long name. */
export function ButtonExample() {
  const touch = useFormFactor() !== "laptop";
  const size = touch ? "lg" : "md";
  return (
    <StateBoard
      states={STATES}
      rows={[
        row("Primary", { size, variant: "primary" }),
        row("Soft", { size }),
        row("Danger", { size, variant: "danger" }, "Видалити"),
        row("Danger, soft", { size, variant: "dangerText" }, "Видалити"),
        row("Small", { size: "sm" }),
        row("With a sign", { size, icon: "share" }, "Поділитися…"),
        row("A menu", { size, caret: true }, "Експорт"),
        row("A dropdown’s frame, for a tree", { size, caret: true, variant: "field" }, "DMC · Étoile"),
        row("On", { size, pressed: true }, "Лише символи"),
        row("Google", { size, icon: "google" }, "Google"),
        row("Good", { size, variant: "good", icon: "check", pressed: false }, "Так"),
        row("Good, chosen", { size, variant: "good", icon: "check", pressed: true }, "Так"),
        row("Bad", { size, variant: "bad", icon: "alert", pressed: false }, "Ні"),
        row("Bad, chosen", { size, variant: "bad", icon: "alert", pressed: true }, "Ні"),
      ]}
    />
  );
}
