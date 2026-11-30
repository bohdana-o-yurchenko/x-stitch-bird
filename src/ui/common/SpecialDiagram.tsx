"use client";

import type { ReactNode, Ref, SVGProps } from "react";
import type { SpecialLine } from "@/core/pattern/types";
import { cx } from "./widgets";
import s from "./specialDiagram.module.css";

/** Cell size and padding for a block of `w` × `h` cells in a square of `room` px; a cell at most `maxCell`. */
export function diagramScale(w: number, h: number, room: number, maxCell = 80, pad = 16) {
  const cell = Math.min(maxCell, Math.floor((room - 2 * pad) / Math.max(w, h)));
  return { cell, pad, W: w * cell + 2 * pad, H: h * cell + 2 * pad };
}

/** A thread's thickness for a cell of `cell` px: grows with the cell, never hair-thin, never a ribbon. */
export const threadWidth = (cell: number) => (cell < 30 ? Math.max(1.8, Math.min(3, cell * 0.09)) : Math.max(3, Math.min(9, cell * 0.085)));

/** An arrowhead to a thread's thickness, its tip at (x2, y2): its points, and where the thread under it should end. */
export function arrowHead(x1: number, y1: number, x2: number, y2: number, width: number) {
  const len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
  const head = Math.min(len * 0.45, width * 2.6), spread = Math.max(width * 1.25, head * 0.5);
  const bx = x2 - ux * head, by = y2 - uy * head;
  const points = [[x2, y2], [bx - uy * spread, by + ux * spread], [bx + uy * spread, by - ux * spread]].map((p) => p.join(",")).join(" ");
  return { points, base: { x: bx, y: by }, end: { x: bx + ux * head * 0.25, y: by + uy * head * 0.25 }, ux, uy, len };
}

/**
 * A special stitch drawn as a sewing chart (SPEC §15.58): its cells (two threads each way), the fabric's holes — the
 * corners and the half points — and each stitch as a thread: thick, round-ended, a sheen along it, in a gradient of the
 * interface's accent by sewing order (the first deep, the last light but always clear), with a dot where the needle
 * comes up, an arrowhead where it goes down and its number. The stitch editor draws on it (`children`, pointer
 * handlers); the Stitches page and lists only show it.
 */
export function SpecialDiagram({ w, h, lines, room, maxCell, numbers = true, lit, svgRef, children, ...svg }: {
  w: number;
  h: number;
  lines: readonly SpecialLine[];
  /** The square it fits in, px. */
  room: number;
  maxCell?: number;
  numbers?: boolean;
  /** Stitches drawn lit (picked in a list, pointed at). */
  lit?: (i: number) => boolean;
  svgRef?: Ref<SVGSVGElement>;
  children?: ReactNode;
} & Omit<SVGProps<SVGSVGElement>, "ref">) {
  const { cell, pad, W, H } = diagramScale(w, h, room, maxCell);
  const X = (v: number) => pad + v * cell, Y = X;
  const halves = (n: number) => Array.from({ length: 2 * n + 1 }, (_, i) => i / 2);
  const small = cell < 30;
  const width = threadWidth(cell);
  const anyLit = !!lit && lines.some((_, i) => lit(i));
  return (
    <svg ref={svgRef} width={W} height={H} className={s.diagram} {...svg}>
      {halves(w).map((v) => <line key={`x${v}`} className={cx(s.rule, Number.isInteger(v) && s.ruleCell)} x1={X(v)} y1={Y(0)} x2={X(v)} y2={Y(h)} />)}
      {halves(h).map((v) => <line key={`y${v}`} className={cx(s.rule, Number.isInteger(v) && s.ruleCell)} x1={X(0)} y1={Y(v)} x2={X(w)} y2={Y(v)} />)}
      {halves(w).flatMap((x) => halves(h).map((y) => <circle key={`p${x},${y}`} className={s.hole} cx={X(x)} cy={Y(y)} r={Number.isInteger(x) && Number.isInteger(y) ? 2.4 : 1.6} />))}
      {lines.map((l, i) => {
        const on = !!lit?.(i);
        // the sewing order as a gradient of the interface's accent: the first deep, each next lighter; the last one is
        // always the same light tint, still clear on the paper however many stitches there are
        const t = lines.length > 1 ? i / (lines.length - 1) : 0;
        const colour = on ? "var(--diagram-lit)" : `color-mix(in oklab, var(--diagram-first) ${Math.round((1 - t) * 100)}%, var(--diagram-last))`;
        const x1 = X(l.x1), y1 = Y(l.y1), x2 = X(l.x2), y2 = Y(l.y2);
        // the arrowhead, in the stitch's colour and to its thickness, its tip in the hole where the needle goes down
        const a = arrowHead(x1, y1, x2, y2, width), { ux, uy, len } = a;
        // its number a little way in from where the needle comes up: Rhodes stitches all cross the middle
        const along = Math.min(0.5, (small ? 13 : 20 + width) / len);
        const mx = x1 + (x2 - x1) * along, my = y1 + (y2 - y1) * along;
        return (
          // drawn stitches never catch the pointer: a new one may start or end on any of their points
          <g key={i} className={cx(s.stitch, on && s.on, small && s.small, anyLit && !on && s.dim)} style={{ color: colour }} data-testid="special-line">
            <line className={s.thread} x1={x1} y1={y1} x2={a.end.x} y2={a.end.y} strokeWidth={width} />
            {/* the thread's sheen */}
            {!small && <line className={s.sheen} x1={x1 + ux * width} y1={y1 + uy * width} x2={a.base.x} y2={a.base.y} strokeWidth={Math.max(1, width * 0.28)} />}
            <polygon className={s.head} points={a.points} />
            <circle className={s.up} cx={x1} cy={y1} r={Math.max(small ? 2.2 : 3.2, width * 0.55)} strokeWidth={Math.max(1.2, width * 0.3)} />
            {numbers && (
              <g className={s.num}>
                <circle cx={mx} cy={my} r={small ? 7 : 9} />
                <text x={mx} y={my} dy="0.35em" textAnchor="middle">{i + 1}</text>
              </g>
            )}
          </g>
        );
      })}
      {children}
    </svg>
  );
}
