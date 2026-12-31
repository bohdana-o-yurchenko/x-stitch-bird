"use client";

import type { ReactNode, Ref, SVGProps } from "react";
import type { SpecialLine } from "@/core/pattern/types";
import { cx } from "./widgets";
import s from "./specialDiagram.module.css";

/** By size: the square it fits in and the largest cell, px. A tile's has no numbers. */
const SIZES = { sm: { room: 156, maxCell: 56 }, lg: { room: 272, maxCell: 120 }, xl: { room: 400, maxCell: 184 } } as const;
type DiagramSize = keyof typeof SIZES;

/** Where things are in it: the cell's size, the edge round the block, its width and height, px. */
export function diagramScale(w: number, h: number, size: DiagramSize) {
  const { room, maxCell } = SIZES[size], pad = 16;
  const cell = Math.min(maxCell, Math.floor((room - 2 * pad) / Math.max(w, h)));
  return { cell, pad, W: w * cell + 2 * pad, H: h * cell + 2 * pad };
}

const round = (v: number) => Math.round(v * 1000) / 1000;

/**
 * A special stitch as a sewing chart (SPEC §15.58), in the theme's colours: its cells (two threads each way), the fabric's
 * holes (the corners and the half points), and each stitch as a thread — a ring where the needle comes up, an arrowhead
 * where it goes down, the first the deepest, each next lighter. `size`: sm a tile · lg a card, its stitches numbered · xl the
 * stitch editor, which draws on it (pointer handlers, `draft` the stitch being drawn, `children`). `lit`: in ink.
 */
export function SpecialDiagram({ w, h, lines, size = "sm", lit, draft, svgRef, children, ...svg }: {
  w: number;
  h: number;
  lines: readonly SpecialLine[];
  size?: DiagramSize;
  /** Stitches picked in a list or pointed at. */
  lit?: (i: number) => boolean;
  /** The stitch being drawn: from its first point to the pointer. */
  draft?: SpecialLine | null;
  svgRef?: Ref<SVGSVGElement>;
  children?: ReactNode;
} & Omit<SVGProps<SVGSVGElement>, "ref">) {
  const { cell, pad, W, H } = diagramScale(w, h, size);
  const at = (v: number) => pad + v * cell;
  const halves = (n: number) => Array.from({ length: 2 * n + 1 }, (_, i) => i / 2);
  const width = Math.min(9, Math.max(2.16, 0.085 * cell)), head = 2.6 * width, small = cell < 40;
  return (
    <svg ref={svgRef} width={W} height={H} viewBox={`0 0 ${W} ${H}`} className={s.diagram} {...svg}>
      {halves(w).map((v) => <line key={`x${v}`} className={cx(s.rule, !Number.isInteger(v) && s.half)} x1={at(v)} y1={at(0)} x2={at(v)} y2={at(h)} />)}
      {halves(h).map((v) => <line key={`y${v}`} className={cx(s.rule, !Number.isInteger(v) && s.half)} x1={at(0)} y1={at(v)} x2={at(w)} y2={at(v)} />)}
      {halves(w).flatMap((x) => halves(h).map((y) => <circle key={`p${x},${y}`} className={s.hole} cx={at(x)} cy={at(y)} r={Number.isInteger(x) && Number.isInteger(y) ? 2.4 : 1.6} />))}
      {lines.map((l, i) => {
        const x1 = at(l.x1), y1 = at(l.y1), x2 = at(l.x2), y2 = at(l.y2), len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
        const long = Math.min(head, len * 0.45), bx = x2 - ux * long, by = y2 - uy * long, side = long / 2;
        const tip = [[x2, y2], [bx - uy * side, by + ux * side], [bx + uy * side, by - ux * side]].map((p) => p.map(round).join(",")).join(" ");
        // its number a little way in from where the needle comes up: Rhodes stitches all cross the middle
        const along = Math.min(small ? 18 : 29, len / 2), nx = round(x1 + ux * along), ny = round(y1 + uy * along);
        const deep = lines.length > 1 ? Math.round(100 - (100 * i) / (lines.length - 1)) : 100;
        return (
          // drawn stitches never catch the pointer: a new one may start or end on any of their points
          <g key={i} className={s.stitch} style={{ color: lit?.(i) ? "var(--ink)" : `color-mix(in oklab, var(--diagram-first) ${deep}%, var(--diagram-last))` }} data-lit={lit?.(i) || undefined} data-testid="special-line">
            <line className={s.thread} x1={x1} y1={y1} x2={round(x2 - ux * long * 0.75)} y2={round(y2 - uy * long * 0.75)} strokeWidth={width} />
            <polygon className={s.head} points={tip} />
            <circle className={s.up} cx={x1} cy={y1} r={Math.max(cell < 32 ? 2.2 : 3.2, 0.55 * width)} strokeWidth={Math.max(1.2, 0.3 * width)} />
            {size !== "sm" && (
              <g className={cx(s.num, small && s.small)}>
                <circle cx={nx} cy={ny} r={small ? 7 : 10} />
                <text x={nx} y={ny} dy="0.35em" textAnchor="middle">{i + 1}</text>
              </g>
            )}
          </g>
        );
      })}
      {draft && (
        <g className={s.draft} data-testid="special-pending">
          <line x1={at(draft.x1)} y1={at(draft.y1)} x2={at(draft.x2)} y2={at(draft.y2)} strokeWidth={width} strokeDasharray={`${width / 4} ${width * 1.35}`} />
          <circle cx={at(draft.x1)} cy={at(draft.y1)} r={7} strokeWidth={3} />
        </g>
      )}
      {children}
    </svg>
  );
}
