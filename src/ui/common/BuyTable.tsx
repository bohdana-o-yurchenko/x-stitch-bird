"use client";

import type { ReactNode } from "react";
import { cx } from "./widgets";
import s from "./buyTable.module.css";

/** One line of a shopping table: the colour (swatch + code), then its figures. */
export interface BuyRow {
  key: string;
  hex: string;
  label: string;
  /** The colour's name, on hover. */
  title?: string;
  /** A bead: a round swatch. */
  round?: boolean;
  cells: ReactNode[];
  /** Under the label, small (for which projects). */
  note?: ReactNode;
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
        {rows.map((r) => (
          <tr key={r.key}>
            <td>
              <span className={s.item} title={r.title || undefined}>
                <span className={cx(s.swatch, r.round && s.round)} style={{ background: r.hex }} aria-hidden />
                <span className={s.label}>
                  {r.label}
                  {r.note && <small>{r.note}</small>}
                </span>
              </span>
            </td>
            {r.cells.map((c, i) => <td key={i}>{c}</td>)}
          </tr>
        ))}
      </tbody>
      {foot && (
        <tfoot>
          <tr>{foot.map((c, i) => <td key={i}>{c}</td>)}</tr>
        </tfoot>
      )}
    </table>
  );
}
