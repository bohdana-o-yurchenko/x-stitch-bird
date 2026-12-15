"use client";

import type { ReactNode } from "react";
import { Icon } from "../common/Icon";
import { ui } from "../common/widgets";
import s from "./projects.module.css";

/** Nothing left to buy: a green line with what it means, and what to do next. */
export function AllSetView({ title, hint, action, testId }: { title: string; hint: string; action?: ReactNode; testId?: string }) {
  return (
    <div className={s.allSet} data-testid={testId}>
      <span className={s.allSetMark}><Icon name="check" size={14} /></span>
      <div>
        <h3>{title}</h3>
        <p className={ui.hint}>{hint}</p>
      </div>
      {action}
    </div>
  );
}
