/* The charts on a picture to share (SPEC §15.76): crosses by month. */

import type { Sheet } from "./sheet";
import type { Block } from "./types";

export function createCharts({ g, P, story, tx, card, font }: Sheet) {
  /** A white card with a chart in it and a row of small words under the chart. */
  const chartCard = (x: number, width: number, plotH: number, plot: (x: number, y: number, w: number, h: number) => void, ticks: { at: number; text: string; align?: CanvasTextAlign }[]): Block => {
    const pad = story ? 32 : 24, tickPx = story ? 22 : 18;
    const h = pad * 2 + plotH + 12 + tickPx * 1.2;
    return {
      h,
      draw: (y) => {
        card(x, y, width, h, story ? 28 : 22);
        const px0 = x + pad, pw = width - 2 * pad;
        plot(px0, y + pad, pw, plotH);
        g.font = font(tickPx);
        g.fillStyle = P.muted;
        for (const tk of ticks) {
          g.textAlign = tk.align ?? "center";
          g.fillText(tk.text, px0 + tk.at * pw, y + pad + plotH + 12 + tickPx * 0.92);
        }
        g.textAlign = "left";
      },
    };
  };
  /** Crosses by month: a bar each, the best one in the accent, the others lighter. */
  const monthBars = (rows: { month: string; n: number }[], x: number, width: number, plotH: number): Block => {
    const top = Math.max(1, ...rows.map((r) => r.n));
    const step = 1 / rows.length;
    const every = rows.length > 16 ? 3 : rows.length > 12 ? 2 : 1;
    return chartCard(x, width, plotH, (px, py, pw, ph) => {
      const slot = pw / rows.length, bw = slot * 0.62;
      g.strokeStyle = P.line;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(px, py + ph);
      g.lineTo(px + pw, py + ph);
      g.stroke();
      rows.forEach((r, i) => {
        if (!r.n) return;
        const h = Math.max(6, (r.n / top) * ph);
        g.fillStyle = P.accent;
        g.globalAlpha = r.n === top ? 1 : 0.45;
        g.beginPath();
        g.roundRect(px + i * slot + (slot - bw) / 2, py + ph - h, bw, h, [Math.min(8, bw / 2), Math.min(8, bw / 2), 0, 0]);
        g.fill();
        g.globalAlpha = 1;
      });
    }, rows.flatMap((r, i) => (i % every ? [] : [{ at: (i + 0.5) * step, text: tx.month(r.month) }])));
  };

  return { monthBars };
}
