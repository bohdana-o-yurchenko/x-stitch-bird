import type { ReactNode } from "react";
import { StatusDot, type DotKind } from "../kit";
import s from "./state.module.css";

export interface StateLine {
  key: string;
  dot: DotKind;
  text: ReactNode;
}

/** A material's state: status lines (dot and words) with a grey line under them on the left, actions on the right. */
export function StateCell({ lines, sub, actions, testId }: { lines: readonly StateLine[]; sub?: ReactNode; actions?: ReactNode; testId?: string }) {
  return (
    <div className={s.cell} data-testid={testId}>
      <div className={s.status}>
        {lines.length > 0 && (
          <div className={s.lines}>
            {lines.map((l) => <span key={l.key} className={s.line}><StatusDot kind={l.dot} />{l.text}</span>)}
          </div>
        )}
        {sub && <div className={s.sub}>{sub}</div>}
      </div>
      {actions && <div className={s.actions}>{actions}</div>}
    </div>
  );
}
