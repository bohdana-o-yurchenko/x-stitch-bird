import { sideStyles } from "./sideStyles";
import { cx } from "./widgets";

/** The head of a group of key rows: the kind's name and how many entries it has. */
export function KeyGroupHead({ label, count, className }: { label: string; count: number; className?: string }) {
  return (
    <div className={cx(sideStyles.groupHead, className)}>
      {label}
      <span className={sideStyles.count}>{count}</span>
    </div>
  );
}
