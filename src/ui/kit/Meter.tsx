import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./meter.module.css";

interface MeterProps {
  /** What it is of ("Space", "Progress"): its name for screen readers. */
  label: string;
  /** In any one unit, of `max`: what is there, and what is on its way (hatched). */
  value: number;
  coming?: number;
  /** How much of `value` was there before (the change is what stands out). */
  was?: number;
  /** Checked things: `value` of them fine (green), this many not (red). */
  wrong?: number;
  max?: number;
  /** thin 4: under a line, in a row · md 6 · big 12: the bar a place is about. */
  size?: "thin" | "md" | "big";
  /** How full something may get: amber over 75 %, red when full. */
  limit?: boolean;
  /** Words with it. under: below it, quiet · above: "3 900 of 4 100" and "95 %" · head: its name and the amount · main: a page's own progress, the
   *  percent big. In the last two the number goes in <b>; in main a quiet word in <em>, the "%" in <small>. */
  left?: ReactNode;
  right?: ReactNode;
  words?: "under" | "above" | "head" | "main";
  /** What each part of it means, said when pointed at, and all of them when it has the focus. */
  hints?: { value?: string; coming?: string; missing?: string };
  /** Instead of `value`: what takes the room, each with its name under the bar. */
  split?: readonly { label: string; value: number }[];
  /** Something under way (a download), not an amount. */
  progress?: boolean;
  className?: string;
  testId?: string;
}

/** How much of something there is: a bar. Its box is there whatever the value, so nothing moves as it fills. */
export function Meter({ label, value, coming = 0, was = 0, wrong, max = 100, size = "md", limit, left, right, words = "under", hints, split, progress, className, testId }: MeterProps) {
  const of = (n: number) => (max > 0 ? Math.min(100, Math.max(0, (n / max) * 100)) : 0);
  const total = split ? split.reduce((n, p) => n + p.value, 0) : value;
  const have = of(total), bad = Math.min(of(wrong ?? 0), 100 - have), way = Math.min(of(coming), 100 - have - bad);
  const level = limit ? (have >= 100 ? "full" : have > 75 ? "high" : "ok") : undefined, tone = level === "full" ? s.full : level === "high" ? s.high : undefined;
  const said = hints && [have > 0 && hints.value, way > 0 && hints.coming, have + way < 100 && hints.missing].filter(Boolean).join("; ");
  const zone = (at: number, width: number, hint?: string) => hint && width > 0 && <span className={s.zone} style={{ left: `${at}%`, width: `${width}%` }} title={hint} />;
  const text = (left !== undefined || right !== undefined) && <div className={cx(s.words, s[words])}><span>{left}</span><span>{right}</span></div>;
  return (
    <div className={cx(s.meter, className)} data-level={level} data-testid={testId}>
      {words !== "under" && text}
      <div className={s.box} tabIndex={said ? 0 : undefined} role={progress ? "progressbar" : "meter"} aria-label={label} aria-valuemin={0} aria-valuemax={max} aria-valuenow={Math.min(total + (wrong ?? 0), max)} aria-valuetext={said || undefined} title={said || undefined}>
        <div className={cx(s.bar, size !== "md" && s[size], tone, wrong !== undefined && s.checked)}>
          {split
            ? split.map((p) => <i key={p.label} className={s.part} style={{ width: `${of(p.value)}%` }} />)
            : <>{was > 0 && <i className={s.was} style={{ width: `${of(was)}%` }} />}<i className={s.have} style={{ width: `${have - Math.min(of(was), have)}%` }} />{wrong !== undefined && <i className={s.wrong} style={{ width: `${bad}%` }} />}<i className={s.coming} style={{ width: `${way}%` }} /></>}
        </div>
        {hints && <>{zone(0, have, hints.value)}{zone(have, way, hints.coming)}{zone(have + way, 100 - have - way, hints.missing)}</>}
      </div>
      {words === "under" && text}
      {split && <div className={cx(s.legend, tone)}>{split.map((p) => <span key={p.label}><i className={s.part} />{p.label}</span>)}</div>}
    </div>
  );
}
