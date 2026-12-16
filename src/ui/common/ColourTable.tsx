"use client";

import type { ReactNode } from "react";
import { afterRowClass, Table } from "../kit";
import { ColourCell } from "./ColourCell";

/** One line of a colour table: the colour (swatch + code), then its figures. */
export interface ColourRow {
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
 * A table of colours (SPEC §15.67, §15.72): the colour, then numbers right-aligned; an optional total line. The Totals
 * section's and the projects' shopping lists, and what was left of a finished project, are this one table (the kit
 * Table, sm). `edge="card"`: edge to edge in a card.
 */
export function ColourTable({ head, rows, foot, edge, actions, testId, className }: { head: string[]; rows: ColourRow[]; foot?: ReactNode[]; edge?: "card"; /** A strip at the right for each row's `RowMenu`. */ actions?: boolean; testId?: string; className?: string }) {
  return (
    <Table density="sm" edge={edge} actions={actions} className={className} testId={testId} foot={foot} columns={head.map((label) => ({ label }))}>
      {rows.flatMap((r) => [
        <tr key={r.key} className={r.className}>
          <td>
            <ColourCell hex={r.hex} label={r.label} name={r.name} note={r.note} round={r.round} title={r.title} />
          </td>
          {r.cells.map((c, i) => <td key={i}>{c}</td>)}
        </tr>,
        ...(r.after ? [<tr key={`${r.key}:after`} className={afterRowClass}><td colSpan={r.cells.length + 1}>{r.after}</td></tr>] : []),
      ])}
    </Table>
  );
}
