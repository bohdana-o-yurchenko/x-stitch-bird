import type { ReactNode } from "react";
import { cx, Icon, type IconName } from "../kit";
import s from "./facts.module.css";

export interface Fact {
  /** The same sign for the same fact, everywhere. */
  icon: IconName;
  label: string;
  /** Its numbers in <b> (`boldNumbers`); what is changed here: `InlineText`, `InlineOpen`. */
  value: ReactNode;
  /** A quiet word after it. */
  note?: ReactNode;
  testId?: string;
}

/** A text with its numbers bold: "**6** colours, **4 100** stitches". */
export function boldNumbers(text: string): ReactNode {
  return text.split(/(\d[\d\s.,]*\d|\d)/).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

/** What is known about a thing, a name and its value in a line. `sum`: what it costs, as figures side by side on a soft ground. */
export function Facts({ rows, sum, className, testId }: { rows: readonly (Fact | false | null | undefined)[]; sum?: boolean; className?: string; testId?: string }) {
  const facts = rows.filter((r): r is Fact => !!r);
  if (!facts.length) return null;
  const name = (r: Fact) => <dt><Icon name={r.icon} size={sum ? "sm" : "md"} /><span>{r.label}{sum && r.note ? <small>{r.note}</small> : null}</span></dt>;
  return (
    <dl className={cx(sum ? s.sum : s.facts, className)} data-testid={testId}>
      {facts.map((r) => sum
        ? <div key={r.label} data-testid={r.testId}>{name(r)}<dd>{r.value}</dd></div>
        : <div key={r.label} className={s.row} data-testid={r.testId}>{name(r)}<dd>{r.value}{r.note ? <span className={s.note}> {r.note}</span> : null}</dd></div>)}
    </dl>
  );
}
