import type { CSSProperties } from "react";
import { cx } from "../kit";
import type { Lane, LaneVM } from "./useAmountLanes";
import s from "./amountKnob.module.css";

/** Touch: the exact amounts round a held button, the wholes over it and what is loose under it. */
export function AmountLanesView({ fixed, lanes, boxOf, hex, ink }: { fixed: boolean; lanes: readonly LaneVM[]; boxOf: (l: Lane) => (el: HTMLDivElement | null) => void; hex?: string; ink?: string }) {
  return (
    <div aria-hidden className={fixed ? undefined : s.shown} data-testid={fixed ? "amount-lanes" : undefined}>
      {lanes.map((l) => (
        <div key={l.lane} ref={boxOf(l.lane)} className={cx(s.lane, s[l.lane])} style={l.style}>
          <span className={s.unit}>{l.word}</span>
          {l.cells.map((c, i) => <span key={i} data-cell className={cx(s.cell, c.look && s[c.look])} style={{ "--c": hex, "--on": ink } as CSSProperties}>{c.label}</span>)}
        </div>
      ))}
    </div>
  );
}
