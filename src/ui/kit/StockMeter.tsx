import type { ReactNode } from "react";
import { cx } from "./cx";
import s from "./stock.module.css";

/** The bar's parts, in any one unit: in hand (solid), on its way (hatched), still missing (empty). */
export interface MeterParts {
  have: number;
  coming: number;
  missing: number;
}

export function MeterBar({ parts, className }: { parts: MeterParts; className?: string }) {
  return (
    <span className={cx(s.bar, className)} aria-hidden>
      {parts.have > 0 && <i className={s.have} style={{ flexGrow: parts.have }} />}
      {parts.coming > 0 && <i className={s.coming} style={{ flexGrow: parts.coming }} />}
      {parts.missing > 0 && <i className={s.missing} style={{ flexGrow: parts.missing }} />}
    </span>
  );
}

/** A stock meter: the bar (none when nothing is needed) and two lines of words beside it. */
export function StockMeter({ parts, line1, line2, className, testId }: { parts?: MeterParts | null; line1: ReactNode; line2?: ReactNode; className?: string; testId?: string }) {
  return (
    <span className={cx(s.meter, !parts && s.noBar, className)} data-testid={testId}>
      {parts && <MeterBar parts={parts} />}
      <span className={s.words}>
        <b>{line1}</b>
        {line2 && <small>{line2}</small>}
      </span>
    </span>
  );
}
