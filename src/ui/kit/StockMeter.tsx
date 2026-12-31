import type { ReactNode } from "react";
import { cx } from "./cx";
import { Meter } from "./Meter";
import s from "./stock.module.css";

/** The bar's parts, in any one unit: in hand, on its way (hatched), still missing (empty). */
export interface StockParts {
  have: number;
  coming: number;
  missing: number;
}

/**
 * What the open projects need of one thing, and how much of that there is. The whole bar is the need; no need: no bar, only the
 * words. bar: what each part means is said when pointed at (`hints`) · words: under it, where nothing can be pointed at or the
 * words are the point · line: one word beside a small bar, a row on touch.
 */
export function StockMeter({ label, parts, look = "bar", hints, left, right, className, testId }: {
  label: string;
  parts?: StockParts | null;
  look?: "bar" | "words" | "line";
  hints?: { value?: string; coming?: string; missing?: string };
  left?: ReactNode;
  right?: ReactNode;
  className?: string;
  testId?: string;
}) {
  const need = parts ? parts.have + parts.coming + parts.missing : 0;
  const bar = parts && need > 0 && <Meter size={look === "line" ? "md" : "big"} label={label} value={parts.have} coming={parts.coming} max={need} hints={look === "bar" ? hints : undefined} />;
  if (look === "bar") return bar ? <div className={className} data-testid={testId}>{bar}</div> : null;
  return (
    <div className={cx(s.meter, s[look], className)} data-testid={testId}>
      {bar}
      <span className={s.said}>{look === "words" && left && <span>{left}</span>}{right && <span>{right}</span>}</span>
    </div>
  );
}
