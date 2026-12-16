import { cx } from "./cx";
import s from "./meter.module.css";

/**
 * How close one colour is to another, in a few pixels (B64): three rising bars, as many filled as it is close
 * (3 very close · 2 close · 1 rough), or a tick when a conversion chart says they're the same. The words go in
 * `label` (its name and tooltip), so a card keeps its room for the colour in every language.
 */
export function MatchMeter({ level, label, className, testId }: { level: 1 | 2 | 3 | "chart"; label: string; className?: string; testId?: string }) {
  return (
    <span className={cx(s.meter, className)} role="img" aria-label={label} title={label} data-testid={testId} data-level={level}>
      {level === "chart" ? (
        <svg className={s.tick} viewBox="0 0 12 12" aria-hidden><path d="M2.5 6.5l2.5 2.5 4.5-5.5" /></svg>
      ) : (
        [1, 2, 3].map((n) => <span key={n} className={cx(s.bar, n <= level && s.on)} />)
      )}
    </span>
  );
}
