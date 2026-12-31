"use client";

import { createContext, useContext, type MouseEvent } from "react";
import { cx } from "./cx";
import s from "./field.module.css";

/** sm 30: a dense place, laptop only · md 34 · lg 48: phones and tablets (a touch target; text of 16 px, so a focused field isn't zoomed). */
export type ControlSize = "sm" | "md" | "lg";

/** The longest a typed name may be when a field says nothing else: core/text/limits NAME (B68 §12; a test keeps them equal). */
export const TEXT_MAX = 50;

/** The one frame of every field: on the control itself, or round it when a sign or a unit stands in it. */
export function frameClass(size: ControlSize = "md") {
  return cx(s.frame, size !== "md" && s[size]);
}

/** A press on the frame beside the control (its sign, its unit) goes to the control. */
export function pressFrame(e: MouseEvent<HTMLElement>) {
  if ((e.target as Element).closest("input, button")) return;
  e.preventDefault();
  e.currentTarget.querySelector("input")?.focus();
}

/** What a `Field` tells the control in it: whose label and message it has. */
export interface FieldIds {
  id?: string;
  /** The label of several (a group): it names `Tabs`. */
  labelId?: string;
  describedBy?: string;
  invalid?: boolean;
  required?: boolean;
}
export const FieldContext = createContext<FieldIds | null>(null);

/** The control's attributes from the `Field` round it; what the control is given itself wins. */
export function useFieldIds({ id, error }: { id?: string; error?: boolean }) {
  const field = useContext(FieldContext);
  return {
    id: id ?? field?.id,
    "aria-describedby": field?.describedBy,
    "aria-invalid": error || field?.invalid || undefined,
    "aria-required": field?.required,
  };
}
