"use client";

import type { ComponentPropsWithoutRef, ReactNode } from "react";
import type { PaletteSlot } from "@/core/pattern/palette";
import { KeyIcon } from "./KeyIcon";
import { sideStyles } from "./sideStyles";
import { cx } from "./widgets";

/**
 * A key entry as a row, as in the key: its icon, title and subtitle, and how much of it there is (`amount`). `on` marks
 * the chosen one; anything else is the row's own (its role, keys, clicks).
 */
export function KeyRow({ slot, title, sub, on, amount, actions, tooltip, textTestId, className, ...rest }: Omit<ComponentPropsWithoutRef<"div">, "slot" | "title"> & {
  slot?: PaletteSlot;
  title: ReactNode;
  sub: ReactNode;
  on: boolean;
  amount?: ReactNode;
  /** What can be done to the entry, after its amount. */
  actions?: ReactNode;
  textTestId?: string;
  /** The row's own `title`. */
  tooltip?: string;
}) {
  return (
    <div className={cx(sideStyles.row, className, on && sideStyles.on)} title={tooltip} {...rest}>
      {slot && <KeyIcon slot={slot} />}
      <div className={sideStyles.text} data-testid={textTestId}>
        <div className={sideStyles.title}>{title}</div>
        <div className={sideStyles.sub}>{sub}</div>
      </div>
      {amount !== undefined && <div className={sideStyles.num}>{amount}</div>}
      {actions}
    </div>
  );
}
