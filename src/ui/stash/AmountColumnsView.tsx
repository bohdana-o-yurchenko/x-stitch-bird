import type { CSSProperties } from "react";
import { cx, useHeldGround, useReach } from "../kit";
import { COLUMN, type SlideBox } from "./slideAim";
import type { ColumnCell, ColumnsSide } from "./useAmountColumns";
import s from "./amountColumns.module.css";

const Cell = ({ label, look, style }: ColumnCell & { style?: CSSProperties }) => <span data-cell data-chosen={look === "hit" || undefined} className={cx(s.cell, look && s[look])} style={style}>{label}</span>;

function Further({ side, left, high, cells }: { side: ColumnsSide["side"] } & NonNullable<ColumnsSide["further"]>) {
  return <div ref={useReach(side)} className={s.further} style={{ left, "--high": `${high}px` } as CSSProperties}>{cells.map((c, i) => <Cell key={i} {...c} />)}</div>;
}

/**
 * More and less round a held button: a line of first steps over it and one under it, slid to one of them its further steps.
 * `over`: the button's middle from the left edge; without `box` it stands in its place, looked at only.
 */
export function AmountColumnsView({ box, width, over, sides, hex, ink }: { box: SlideBox | null; width: number; over: number; sides: readonly ColumnsSide[]; hex?: string; ink?: string }) {
  const ground = useHeldGround();
  return (
    <div ref={box ? ground : undefined} aria-hidden data-testid={box ? "amount-lanes" : undefined} className={cx(s.columns, !box && s.posed)}
      style={{ width, "--over": `${over}px`, "--column": `${COLUMN}px`, "--c": hex, "--on": ink, ...(box && { left: box.left, top: box.middle }) } as CSSProperties}>
      {sides.map((x) => (
        <div key={x.side} className={cx(s.side, s[x.side], x.off && s.off)} style={{ [x.side === "up" ? "bottom" : "top"]: x.start }}>
          <div className={s.line}><span className={s.sign}>{x.side === "up" ? "+" : "−"}</span>{x.cells.map((c, i) => <Cell key={i} {...c} />)}</div>
          {x.further && <Further side={x.side} {...x.further} />}
        </div>
      ))}
    </div>
  );
}
