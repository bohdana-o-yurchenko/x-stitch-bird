import { cx } from "./cx";
import { Icon } from "./Icon";
import s from "./match.module.css";

/**
 * How close one colour is to another, in a few pixels: three rising bars, as many filled as it is close (3 very close ·
 * 2 close · 1 rough), or a tick when a conversion chart says they are the same. The words are its hint (`label`), so a row
 * keeps its room for the colour in every language.
 */
export function MatchMeter({ level, label, className, testId }: { level: 1 | 2 | 3 | "chart"; label: string; className?: string; testId?: string }) {
  return (
    <span className={cx(s.meter, className)} role="img" aria-label={label} title={label} data-testid={testId} data-level={level}>
      {level === "chart" ? <Icon name="check" /> : [1, 2, 3].map((n) => <i key={n} className={cx(n <= level && s.on)} />)}
    </span>
  );
}
