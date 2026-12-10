import { cx } from "./cx";
import s from "./progress.module.css";

/**
 * How far something long has come (a download): a thin bar, determinate — `value` of `max`. `size`: sm under an icon
 * in a bar (2 px), md in a panel (6 px). Its box is there whatever the value, so nothing moves as it fills.
 */
export function Progress({ value, max, label, size = "md", className, testId }: { value: number; max: number; label: string; size?: "sm" | "md"; className?: string; testId?: string }) {
  const share = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  return (
    <span role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(value, max)} className={cx(s.track, s[size], className)} data-testid={testId}>
      <span className={s.fill} style={{ transform: `scaleX(${share})` }} />
    </span>
  );
}
