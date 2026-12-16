"use client";

import { cx } from "../common/widgets";
import s from "./stashControls.module.css";

export interface CapsuleOption {
  id: string;
  label: string;
  /** Said whole: "Take from 310: 1 m". */
  title: string;
  disabled?: boolean;
  onClick: () => void;
}

/**
 * What can be taken (−) or added (+): the sign once, the amounts beside it, in line. `hidden`: its place
 * stays, so nothing moves when there's something to take.
 */
export function Capsule({ sign, options, hidden }: { sign: "−" | "+"; options: CapsuleOption[]; hidden?: boolean }) {
  return (
    <span className={cx(s.capsule, sign === "+" ? s.add : s.take, hidden && s.hidden)} role="group">
      <span className={s.sign} aria-hidden>{sign}</span>
      {options.map((o) => (
        <button key={o.id} type="button" className={s.option} disabled={o.disabled || hidden} title={o.title} aria-label={o.title} onClick={o.onClick} data-testid={`${sign === "+" ? "add" : "take"}-${o.id}`}>{o.label}</button>
      ))}
    </span>
  );
}
