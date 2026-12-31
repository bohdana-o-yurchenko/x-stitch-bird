import { LAKE_H, LAKE_W } from "./flock";
import { clamp, lerp, onQuad, type Point, type Quad } from "./maths";

/* Printed paper: its grid, its numbers, and the frame by which a photo is straightened. */

type G = CanvasRenderingContext2D;
/** From the page's tokens. */
export interface Inks { bg: string; accent: string; muted: string; font: string }
/** What one draws with: the canvas, its pixels to one of the page, the page's colours. */
export interface Brush { g: G; px: number; inks: Inks }
export interface Area { x: number; y: number; w: number; h: number }

export const SHEET = "#fffdf6", CHART = "#f8f5ec";
export const line = (alpha: number) => `rgba(48,42,28,${alpha})`;
export const shadow = (alpha: number) => `rgba(40,48,20,${alpha})`;
const trace = (g: G, q: Quad) => {
  g.beginPath();
  q.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])));
  g.closePath();
};
export const segment = (g: G, a: Point, b: Point) => {
  g.moveTo(a[0], a[1]);
  g.lineTo(b[0], b[1]);
};
export function stroke({ g }: Brush, colour: string, width: number) {
  g.strokeStyle = colour;
  g.lineWidth = width;
  g.stroke();
}
export function write({ g, inks }: Brush, size: number, colour: string, align: CanvasTextAlign, baseline: CanvasTextBaseline) {
  Object.assign(g, { font: `500 ${size}px ${inks.font}`, fillStyle: colour, textAlign: align, textBaseline: baseline });
}

/** Printed paper with its grid: every ten cells a darker line. */
export function paper(b: Brush, q: Quad, alpha: number, o: { clip?: Area | null; lift?: number; shade?: number; fill?: string }) {
  if (alpha <= 0) return;
  const { g, px } = b, at = onQuad(q), z = Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) / LAKE_W;
  g.save();
  g.globalAlpha = alpha;
  if (o.clip) {
    g.beginPath();
    g.rect(o.clip.x, o.clip.y, o.clip.w, o.clip.h);
    g.clip();
  }
  if (o.lift) {
    g.save();
    g.shadowColor = shadow(0.3 * o.lift);
    g.shadowBlur = 50 * px;
    g.shadowOffsetY = 26 * px;
    g.fillStyle = SHEET;
    trace(g, q);
    g.fill();
    g.restore();
  }
  g.fillStyle = o.fill ?? SHEET;
  trace(g, q);
  g.fill();
  for (const [step, a, width] of [[1, clamp((z - 3.4) / 3) * 0.2, 0.7], [10, lerp(0.3, 0.55, clamp((z - 4) / 8)), z > 9 ? 1.4 : 0.9]] as const) {
    if (a < 0.02) continue;
    g.beginPath();
    for (let i = 0; i <= LAKE_W; i += step) if (step > 1 || i % 10) segment(g, at(i / LAKE_W, 0), at(i / LAKE_W, 1));
    for (let i = 0; i <= LAKE_H; i += step) if (step > 1 || i % 10) segment(g, at(0, i / LAKE_H), at(1, i / LAKE_H));
    stroke(b, line(a), width);
  }
  if (o.shade) {
    const fall = g.createLinearGradient(q[0][0], q[0][1], q[2][0], q[2][1]);
    fall.addColorStop(0, "rgba(60,50,20,0)");
    fall.addColorStop(0.55, `rgba(60,50,20,${0.05 * o.shade})`);
    fall.addColorStop(1, `rgba(50,42,20,${0.2 * o.shade})`);
    g.fillStyle = fall;
    trace(g, q);
    g.fill();
  }
  g.restore();
}
/** Where the photo has to lie. */
export function target(b: Brush, q: Quad, alpha: number) {
  if (alpha <= 0) return;
  const { g } = b;
  g.save();
  g.globalAlpha = alpha;
  g.setLineDash([6, 6]);
  trace(g, q);
  stroke(b, b.inks.accent, 1.5);
  g.restore();
}
export function corners(b: Brush, q: Quad, alpha: number, r: number) {
  if (alpha <= 0) return;
  const { g } = b;
  g.save();
  g.globalAlpha = alpha;
  trace(g, q);
  stroke(b, b.inks.accent, 2);
  for (const p of q) {
    g.beginPath();
    g.arc(p[0], p[1], r, 0, 7);
    g.fillStyle = b.inks.bg;
    g.fill();
    stroke(b, b.inks.accent, 3);
  }
  g.restore();
}
/** The numbers along the chart, as in the editor. */
export function rulers(b: Brush, q: Quad, alpha: number, k: number) {
  if (alpha <= 0) return;
  const { g } = b, z = (q[1][0] - q[0][0]) / LAKE_W;
  g.save();
  g.globalAlpha = alpha;
  write(b, 10.5 * k, b.inks.muted, "center", "alphabetic");
  for (let i = 0; i <= LAKE_W; i += 10) g.fillText(String(i), q[0][0] + i * z, q[0][1] - 7 * k);
  g.textAlign = "right";
  g.textBaseline = "middle";
  for (let i = 0; i <= LAKE_H; i += 10) g.fillText(String(i), q[0][0] - 8 * k, q[0][1] + i * z);
  g.restore();
}
