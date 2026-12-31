import { cx, Icon, Roll, type IconName } from "../kit";
import s from "./figures.module.css";

export interface Figure {
  /** None where they stand in the middle of a dialog. */
  icon?: IconName;
  /** As written: "18 814". */
  value: string;
  label: string;
  testId?: string;
}

/** More signs than this ("1 218 974"): the large one takes a step less, so it stays on its tint in a side panel. */
const LONG = 8;

/**
 * Numbers with their words under them. The first is the one the page is about: large, on the chosen tint. grid: two in a line,
 * on touch · list: one under another, in a side panel · row: side by side in the middle of a dialog · tiles: each on its own
 * ground, in a line on a wide page.
 */
export function Figures({ rows, look = "grid", className, testId }: { rows: readonly Figure[]; look?: "grid" | "list" | "row" | "tiles"; className?: string; testId?: string }) {
  return (
    <ul className={cx(s.figures, s[look], className)} data-testid={testId}>
      {rows.map((r) => (
        <li key={r.label} className={r.value.length > LONG ? s.long : undefined} data-testid={r.testId}>
          {r.icon && look !== "row" && look !== "tiles" && <Icon name={r.icon} />}
          <b><Roll text={r.value} /></b>
          <span>{r.label}</span>
        </li>
      ))}
    </ul>
  );
}
