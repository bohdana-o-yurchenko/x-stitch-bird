import type { ReactNode, Ref } from "react";
import { cx } from "./cx";
import { Icon } from "./Icon";
import { iconButtonClass, iconsInRowClass } from "./IconButton";
import { Menu, type MenuItem } from "./Menu";
import s from "./table.module.css";

export interface Column {
  /** The head's words (or a control, e.g. a unit switch). */
  label?: ReactNode;
  /** A number column: right-aligned. */
  num?: boolean;
  className?: string;
  /** Sorted by this column (and which way); `onSort` makes the head a button. */
  sort?: "ascending" | "descending" | null;
  onSort?: () => void;
  /** Hidden from screen readers (a decoration column, a bar). */
  decorative?: boolean;
}

/** A cell's class for a number column. */
export const numClass = s.num;
/** A row's class for a line of its own under a row, across the table. */
export const afterRowClass = s.after;

/**
 * A row's ⋯, in the last cell of a row of a `Table actions` (or of any `[data-row]` with a free right strip): shown on
 * hover and focus, at the right edge; a right-click or long press on the row opens the same menu. No items: no button.
 */
export function RowMenu({ title, items, testId }: { title: string; items: MenuItem[]; testId?: string }) {
  if (!items.length) return null;
  return <Menu context className={cx(iconButtonClass({ size: "sm" }), iconsInRowClass, s.rowMore)} title={title} name={title} label={<Icon name="dots" />} items={items} testId={testId} />;
}

/**
 * The one table (B64). `density`: sm — compact lists in a panel or a card (dashed lines, numbers right) · md — a
 * page's table. `edge`: card — edge to edge in a card's body · inset — a framed table of its own (Stats). The rows
 * are the children (<tr>s); `foot`: the total line's cells. `actions`: a strip at the right of every row for `RowMenu`.
 */
export function Table({ columns, children, foot, density = "md", edge, stickyHead, hover, actions, testId, className, bodyRef }: {
  columns: readonly Column[];
  children: ReactNode;
  foot?: readonly ReactNode[];
  density?: "sm" | "md";
  edge?: "card" | "inset";
  stickyHead?: boolean;
  hover?: boolean;
  actions?: boolean;
  testId?: string;
  className?: string;
  bodyRef?: Ref<HTMLTableSectionElement>;
}) {
  const table = (
    <table className={cx(s.table, s[density], edge && s[edge], stickyHead && s.sticky, hover && s.hover, actions && s.actions, className)} data-testid={testId}>
      <thead>
        <tr>
          {columns.map((c, i) => (
            <th key={i} className={cx(c.num && s.num, c.className)} aria-sort={c.sort ?? undefined} aria-hidden={c.decorative || undefined}>
              {c.onSort ? <button type="button" className={s.sort} onClick={c.onSort}>{c.label}</button> : c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody ref={bodyRef}>{children}</tbody>
      {foot && (
        <tfoot>
          <tr>{foot.map((c, i) => <td key={i} className={cx(columns[i]?.num && s.num, columns[i]?.className)}>{c}</td>)}</tr>
        </tfoot>
      )}
    </table>
  );
  return edge === "inset" ? <div className={s.frame}>{table}</div> : table;
}
