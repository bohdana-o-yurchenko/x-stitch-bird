/* The charts on a picture to share (SPEC §15.76): crosses over the days, crosses by month. */

import type { Sheet } from "./sheet";
import type { Block } from "./types";

export function createCharts({ g, P, story, n, tx, card, font }: Sheet) {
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
  /** Crosses done over the days: a line from the first day to the last, the area under it tinted. */
  const growth = (pts: { day: string; total: number }[], target: number | null, x: number, width: number, plotH: number): Block => {
    const t0 = Date.parse(pts[0]!.day), t1 = Math.max(t0 + 1, Date.parse(pts[pts.length - 1]!.day));
    const top = Math.max(target ?? 0, ...pts.map((p) => p.total), 1);
    const labPx = story ? 22 : 18, valPx = story ? 30 : 24;
    // the values on the left: none, half, all (the goal, when there is one)
    const levels = [0, top / 2, top].map((v) => ({ v, text: n(Math.round(v)) }));
    g.font = font(labPx);
    const gutter = Math.max(...levels.map((l) => g.measureText(l.text).width)) + 16;
    // the dates under it: first, last and evenly between (as many as there are days to tell apart)
    const span = Math.round((t1 - t0) / 86_400_000);
    const k = Math.min(story ? 5 : 4, span + 1);
    const years = pts[0]!.day.slice(0, 4) !== pts[pts.length - 1]!.day.slice(0, 4);
    const dates = Array.from({ length: k }, (_, i) => (k === 1 ? 0 : i / (k - 1)));
    const headroom = valPx + 18;
    return {
      h: headroom + plotH + 14 + labPx * 1.2 + 10,
      draw: (y) => {
        const px = x + gutter, pw = width - gutter, py = y + headroom, ph = plotH;
        const at = (p: { day: string; total: number }) => [px + ((Date.parse(p.day) - t0) / (t1 - t0)) * pw, py + ph - (p.total / top) * ph] as const;
        g.font = font(labPx);
        g.textAlign = "right";
        for (const l of levels) {
          const ly = py + ph - (l.v / top) * ph;
          g.save();
          g.strokeStyle = P.line;
          g.lineWidth = 2;
          if (l.v && target) g.setLineDash(l.v === top ? [8, 8] : [2, 8]);
          else if (l.v) g.setLineDash([2, 8]);
          g.beginPath();
          g.moveTo(px, ly);
          g.lineTo(px + pw, ly);
          g.stroke();
          g.restore();
          g.fillStyle = P.muted;
          g.fillText(l.text, px - 16, ly + labPx * 0.35);
        }
        // the dates, a small tick over each
        dates.forEach((f, i) => {
          const dx = px + f * pw, day = new Date(t0 + f * (t1 - t0)).toISOString().slice(0, 10);
          g.strokeStyle = P.line;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(dx, py + ph);
          g.lineTo(dx, py + ph + 8);
          g.stroke();
          g.fillStyle = P.muted;
          g.textAlign = i === 0 ? "left" : i === dates.length - 1 ? "right" : "center";
          g.fillText(tx.day(day, years && (i === 0 || i === dates.length - 1)), dx, py + ph + 14 + labPx * 0.92);
        });
        g.textAlign = "left";
        const line = new Path2D();
        pts.forEach((p, i) => {
          const [xx, yy] = at(p);
          if (i) line.lineTo(xx, yy);
          else line.moveTo(xx, yy);
        });
        const area = new Path2D(line);
        area.lineTo(at(pts[pts.length - 1]!)[0], py + ph);
        area.lineTo(at(pts[0]!)[0], py + ph);
        area.closePath();
        g.save();
        g.globalAlpha = 0.14;
        g.fillStyle = P.accent;
        g.fill(area);
        g.restore();
        g.strokeStyle = P.accent;
        g.lineWidth = story ? 6 : 5;
        g.lineJoin = g.lineCap = "round";
        g.stroke(line);
        // where it is now: a ringed dot, its number over it
        const last = pts[pts.length - 1]!, [ex, ey] = at(last);
        g.fillStyle = P.paper;
        g.beginPath();
        g.arc(ex, ey, story ? 11 : 9, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.font = font(valPx, { weight: 600 });
        g.fillStyle = P.ink;
        const label = n(last.total), lw = g.measureText(label).width;
        g.textAlign = ex + lw / 2 > px + pw ? "right" : ex - lw / 2 < px ? "left" : "center";
        g.fillText(label, g.textAlign === "right" ? Math.min(ex + 11, x + width) : ex, ey - (story ? 24 : 20));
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

  return { growth, monthBars };
}
