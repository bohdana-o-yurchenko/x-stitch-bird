"use client";

import { Check, Chip, cx, Icon, type IconName } from "../kit";
import s from "./quickFilters.module.css";

/** A filter over the whole list ("Only mine", "In my designs", "To buy"). */
export interface QuickFilter {
  id: string;
  label: string;
  on: boolean;
  set: (on: boolean) => void;
  /** How many it holds; "" none said, "…" not known yet. */
  count: number | string;
  /** Its sign on a chip (a status). */
  icon?: IconName;
}

/**
 * Filters with their counts, under a name: switches on a soft ground in a side panel; `look` chips in a phone's Filters. One
 * that would show nothing can't be turned on, one that is on can always be turned off.
 */
export function QuickFilters({ title, icon = "filter", label, items, look = "switches", size = "md", testId }: {
  /** Over them; none: `label` names them. */
  title?: string;
  icon?: IconName;
  label?: string;
  items: readonly QuickFilter[];
  look?: "switches" | "chips";
  /** lg 48: touch. */
  size?: "md" | "lg";
  testId?: string;
}) {
  const off = (f: QuickFilter) => !f.on && (f.count === 0 || f.count === "…");
  return (
    <div className={cx(look === "switches" && s.ground)} role="group" aria-label={title ?? label} data-testid={testId}>
      {title && <p className={s.title}><Icon name={icon} />{title}</p>}
      {look === "switches"
        ? items.map((f) => <Check key={f.id} kind="switch" size={size} labelTestId={f.id} checked={f.on} disabled={off(f)} onChange={f.set} count={off(f) ? f.count : <b className={s.many}>{f.count}</b>}>{f.label}</Check>)
        : <div className={s.chips}>{items.map((f) => <Chip key={f.id} size={size} icon={f.icon} pressed={f.on} disabled={off(f)} onClick={() => f.set(!f.on)} testId={f.id}>{f.label}{size === "md" && f.count !== "" && ` ${f.count}`}</Chip>)}</div>}
    </div>
  );
}
