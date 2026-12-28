"use client";

import { useId, useMemo, type ReactNode } from "react";
import { FieldContext, type FieldIds } from "./control";
import { cx } from "./cx";
import { Icon, type IconName } from "./Icon";
import s from "./choice.module.css";

/**
 * A setting in one line: its name left, its options (`Tabs`, with `group`) or its field right, so several read as a small
 * table. What is inside takes its name from here. `note`: a quiet word about it (how much there is), under the name on touch.
 */
export function Choice({ label, note, icon, group, head, first, size = "md", className, testId, children }: {
  label: ReactNode;
  note?: ReactNode;
  icon?: IconName;
  /** What is inside is `Tabs`, not one field: pressing the name doesn't press it. */
  group?: boolean;
  /** Starts a section: its name is bold. */
  head?: boolean;
  /** With `note`: the first of several, no line over it. */
  first?: boolean;
  size?: "md" | "lg";
  /** Layout only. */
  className?: string;
  testId?: string;
  children: ReactNode;
}) {
  const id = useId();
  const ids = useMemo<FieldIds>(() => (group ? { labelId: `${id}-label` } : { id }), [group, id]);
  const Line = group ? "div" : "label";
  return (
    <Line className={cx(s.choice, !!note && s.noted, first && s.first, (head || !!note) && s.head, size === "lg" && s.lg, className)} htmlFor={group ? undefined : id} data-testid={testId}>
      {icon && <Icon name={icon} />}
      <span className={s.label} id={`${id}-label`}>{label}{note && size === "lg" && <small>{note}</small>}</span>
      {note && size !== "lg" && <small className={s.note}>{note}</small>}
      <FieldContext value={ids}>{children}</FieldContext>
    </Line>
  );
}
