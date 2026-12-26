import { cx, Icon, type IconName } from "../kit";
import s from "./figures.module.css";

export interface Figure {
  /** None where they stand in the middle of a dialog. */
  icon?: IconName;
  /** As written: "18 814". */
  value: string;
  label: string;
  testId?: string;
}

/**
 * Numbers with their words under them. The first is the one the page is about: large, on the chosen tint. grid: two in a line,
 * on touch · list: one under another, in a side panel · row: side by side in the middle of a dialog.
 */
export function Figures({ rows, look = "grid", className, testId }: { rows: readonly Figure[]; look?: "grid" | "list" | "row"; className?: string; testId?: string }) {
  return (
    <ul className={cx(s.figures, s[look], className)} data-testid={testId}>
      {rows.map((r) => (
        <li key={r.label} data-testid={r.testId}>
          {r.icon && look !== "row" && <Icon name={r.icon} />}
          <b>{r.value}</b>
          <span>{r.label}</span>
        </li>
      ))}
    </ul>
  );
}
