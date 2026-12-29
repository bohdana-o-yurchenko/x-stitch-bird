import { COUNT, type Flock } from "./flock";
import { clamp, hash, inOut, lerp, smooth } from "./maths";
import type { View } from "./painter";
import type { Scenes } from "./scenes";

/** Draws one cross: its floss, `own` symbol, middle, two sides, how sewn, its symbol, its plain square, its strength. */
type Draw = (c: number, own: number, x: number, y: number, ux: number, uy: number, vx: number, vy: number, sewn: number, symbol: number, plain: number, alpha: number) => void;

/** When each cross leaves, 0 to 1: who stands closer to where they go leaves first; the flock keeps together. */
function delays(s: Scenes, a: Flock, b: Flock, scene: number): Float32Array {
  const out = new Float32Array(COUNT), middle = COUNT >> 1, one = !!s.places, way = b.x[middle]! > a.x[middle]! ? 1 : -1;
  let low = Infinity, high = -Infinity;
  for (let i = 0; i < COUNT; i++) {
    const x = a.x[i]!, y = a.y[i]!;
    const v = scene === 0 ? (one ? x * 0.3 - y : x) : one && scene === 7 ? -b.y[i]! : -(x * way + y * 0.35);
    out[i] = v;
    low = Math.min(low, v);
    high = Math.max(high, v);
  }
  return out.map((v, i) => ((v - low) / (high - low || 1)) * 0.95 + hash(i) * 0.05);
}
/** The crosses on their way from `a` to `b`, `p` of it done. */
export function fly(s: Scenes, a: Flock, b: Flock, p: number, scene: number, view: View, draw: Draw) {
  const delay = (s.delays[scene] ??= delays(s, a, b, scene));
  const one = !!s.places, first = scene === 0, last = scene === 7;
  const spread = one && last ? 0.6 : 0.46;
  // over which point they fly, and how much it draws them; in one column they come down into the empty place under the picture
  const cx = first && !one ? s.dx + 470 : one && last ? s.pw * 0.96 : s.pw / 2, far = first && !one ? 0.7 : one && last ? 0.8 : 0.3;
  const cy = one ? s.middle : s.vh / 2, up = one || scene % 2 ? 1 : -1;
  const sway = one ? Math.max(s.middle * 0.3, (s.vh * 0.56 - s.middle) * 3.2) : s.vh * 0.2, pull = one && (first || last) ? 0.2 : 0.62;
  for (let i = 0; i < COUNT; i++) {
    const t = clamp((p - delay[i]! * spread) / (1 - spread));
    if ((t <= 0 && !a.shown[i]) || (t >= 1 && !b.shown[i])) continue;
    const e = inOut(t), air = Math.sin(Math.PI * e), h = hash(i + 7) - 0.5, u = 1 - e;
    const ax = a.x[i]!, ay = a.y[i]!, bx = b.x[i]!, by = b.y[i]!;
    const x = u * u * ax + 2 * u * e * lerp((ax + bx) / 2, cx, far) + e * e * bx + h * 16 * air;
    const y = u * u * ay + 2 * u * e * lerp((ay + by) / 2, cy + up * sway, pull) + e * e * by + (hash(i + 31) - 0.5) * 20 * air;
    if (x < view.x - 30 || x > view.x + view.w + 30 || y < view.y - 30 || y > view.y + view.h + 30) continue;
    // it turns a little in the air
    const turn = air * h * 1.1, k = 1 - air * 0.18, c = Math.cos(turn) * k, d = Math.sin(turn) * k;
    const ux = lerp(a.ux[i]!, b.ux[i]!, e), uy = lerp(a.uy[i]!, b.uy[i]!, e), vx = lerp(a.vx[i]!, b.vx[i]!, e), vy = lerp(a.vy[i]!, b.vy[i]!, e);
    const x1 = ux * c - uy * d, y1 = ux * d + uy * c, x2 = vx * c - vy * d, y2 = vx * d + vy * c;
    const sewn = lerp(a.sewn[i]!, b.sewn[i]!, e), symbol = lerp(a.symbol[i]!, b.symbol[i]!, e), own = e < 0.5 ? a.own[i]! : b.own[i]!;
    const plain = lerp(a.plain[i]!, b.plain[i]!, smooth(e * 1.6 - (b.plain[i]! > a.plain[i]! ? 0.6 : 0)));
    // a cross keeps its thread until it becomes a symbol; it changes colour only when it is sewn at both ends
    const from = a.sewn[i]! > 0.02 ? a.floss[i]! : b.floss[i]!, to = b.sewn[i]! > 0.02 ? b.floss[i]! : from, w = to === from ? 0 : smooth(e * 1.6 - 0.3);
    if (symbol > 0.02 && sewn < 1) draw(a.symbol[i]! > 0.02 ? a.floss[i]! : b.floss[i]!, own, x, y, x1, y1, x2, y2, 0, symbol, 0, 1);
    if (w < 0.98) draw(from, own, x, y, x1, y1, x2, y2, sewn, 0, plain, 1);
    if (w > 0.02) draw(to, own, x, y, x1, y1, x2, y2, sewn, 0, plain, w);
  }
}
