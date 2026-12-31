"use client";

import type { ComponentProps, ReactNode } from "react";
import { cx, IconButton, NumberField, Stepper, useDevice } from "../kit";
import { ColourCell } from "./ColourCell";
import s from "./amountRow.module.css";

/**
 * One colour and how much of it, in a form: `field` typed (what a project needs; `onRemove` the bin) · `stepper` − and + (what
 * is left) · with `per` a price ("₴ / skein"). `what`: words in the colour's place.
 */
export function AmountRow({ colour, what, onColour, field, stepper, per, onRemove, moveAs, testId }: {
  colour?: ComponentProps<typeof ColourCell>;
  what?: ReactNode;
  /** The colour is pressed to take another one. */
  onColour?: { label: string; press: () => void };
  field?: ComponentProps<typeof NumberField>;
  stepper?: Omit<ComponentProps<typeof Stepper>, "size" | "wide">;
  per?: string;
  onRemove?: { label: string; press: () => void };
  /** In a list whose rows go to their places (`Moving`): its name there. */
  moveAs?: string;
  testId?: string;
}) {
  const size = useDevice() === "laptop" ? "md" : "lg";
  const cell = colour && <ColourCell {...colour} />;
  return (
    <div className={cx(s.row, !colour && s.bare)} data-testid={testId} data-move={moveAs}>
      <span className={s.what}>{cell && onColour ? <button type="button" className={s.colour} data-testid="amount-colour" onClick={onColour.press} title={onColour.label}>{cell}</button> : (cell ?? what)}</span>
      {field && <NumberField testId="amount-field" {...field} size={size} className={per ? s.price : s.field} />}
      {stepper && <span className={s.stepper}><Stepper testId="amount-step" {...stepper} size={size} wide /></span>}
      {per && <span className={s.per}>{per}</span>}
      {onRemove && <IconButton icon="trash" testId="amount-remove" label={onRemove.label} size={size} onClick={onRemove.press} />}
    </div>
  );
}
