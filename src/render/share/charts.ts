/* The charts on a picture to share (SPEC §15.76): crosses by month. */

import { ease, FILL, type Sheet } from "./sheet";
import type { Block } from "./types";

/** Crosses by month: a bar each with the month's letter under it, growing from the bottom one after another (an empty one takes no turn). */
export function monthBars({ g, P, font, elapsed }: Sheet, rows: { letter: string; n: number }[], x: number, width: number): Block {
  const h = 64, plot = h - 16;
  const most = Math.max(1, ...rows.map((r) => r.n));
  const slot = width / rows.length, bw = slot * 0.64;
  const turn = rows.map((r, i) => rows.slice(0, i).filter((x) => x.n).length);
  const every = rows.length > 12 ? 2 : 1;
  return {
    h,
    draw: (y) => {
      g.font = font(10);
      g.textAlign = "center";
      rows.forEach((r, i) => {
        if (i % every === 0) {
          g.fillStyle = P.muted;
          g.fillText(r.letter, x + (i + 0.5) * slot, y + h - 1);
        }
        const bar = r.n ? Math.max(2, (r.n / most) * plot) * ease((elapsed - turn[i]! * FILL.monthStep) / FILL.month) : 0;
        if (bar <= 0) return;
        const c = Math.min(2, bar);
        g.fillStyle = P.accent;
        g.beginPath();
        g.roundRect(x + i * slot + (slot - bw) / 2, y + plot - bar, bw, bar, [c, c, 0, 0]);
        g.fill();
      });
      g.textAlign = "left";
    },
  };
}
