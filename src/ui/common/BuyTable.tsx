"use client";

import type { ReactNode } from "react";
import { ColourCell } from "./ColourCell";
import { cx } from "./widgets";
import s from "./buyTable.module.css";

/** One line of a shopping table: the colour (swatch + code), then its figures. */
export interface BuyRow {
  key: string;
  hex: string;
  label: string;
  /** The colour's name, on hover. */
  title?: string;
  /** The colour's name, beside the code. */
  name?: string;
  /** A bead: a round swatch. */
  round?: boolean;
  cells: ReactNode[];
  /** Under the label, small (for which projects). */
  note?: ReactNode;
  /** A line of its own under the row, across the table (ordering it). */
  after?: ReactNode;
  className?: string;
}

/**
 * What to buy, as a table (SPEC §15.67, §15.72): the colour, then numbers right-aligned; an optional total line. The
 * Totals section's and the projects' shopping lists are this one table.
 */
export function BuyTable({ head, rows, foot, testId, className }: { head: string[]; rows: BuyRow[]; foot?: ReactNode[]; testId?: string; className?: string }) {
  return (
    <table className={cx(s.table, className)} data-testid={testId}>
      <thead>
        <tr>{head.map((h, i) => <th key={i}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {rows.flatMap((r) => [
          <tr key={r.key} className={r.className}>
            <td>
              <ColourCell hex={r.hex} label={r.label} name={r.name} note={r.note} round={r.round} title={r.title} />
            </td>
            {r.cells.map((c, i) => <td key={i}>{c}</td>)}
          </tr>,
          ...(r.after ? [<tr key={`${r.key}:after`} className={s.after}><td colSpan={r.cells.length + 1}>{r.after}</td></tr>] : []),
        ])}
      </tbody>
      {foot && (
        <tfoot>
          <tr>{foot.map((c, i) => <td key={i}>{c}</td>)}</tr>
        </tfoot>
      )}
    </table>
  );
}
