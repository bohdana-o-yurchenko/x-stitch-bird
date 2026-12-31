/* The landing's small sums. */

export type Point = readonly [x: number, y: number];
/** Four corners, clockwise from the top left. */
export type Quad = readonly [Point, Point, Point, Point];

export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (t: number) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
export const inOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

const known: number[] = [];
/** The same number between 0 and 1 for the same place, every time. */
export function hash(n: number): number {
  const i = Math.round(n);
  if (known[i] !== undefined) return known[i];
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return (known[i] = v - Math.floor(v));
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
export const mix = (a: string, b: string, k: number) => {
  const to = rgb(b);
  return `rgb(${rgb(a).map((v, i) => Math.round(v + (to[i]! - v) * k)).join()})`;
};

export const box = (x: number, y: number, w: number, h: number): Quad => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

export type Coefficients = readonly [number, number, number, number, number, number, number, number];
/** The perspective that lays a unit square on four corners. */
export function coefficients([a, b, c, d]: Quad): Coefficients {
  const x1 = b[0] - c[0], x2 = d[0] - c[0], x3 = a[0] - b[0] + c[0] - d[0];
  const y1 = b[1] - c[1], y2 = d[1] - c[1], y3 = a[1] - b[1] + c[1] - d[1];
  const t = x1 * y2 - x2 * y1, g = (x3 * y2 - x2 * y3) / t, h = (x1 * y3 - x3 * y1) / t;
  return [g, h, b[0] - a[0] + g * b[0], d[0] - a[0] + h * d[0], a[0], b[1] - a[1] + g * b[1], d[1] - a[1] + h * d[1], a[1]];
}
export function onQuad(q: Quad): (u: number, v: number) => Point {
  const [g, h, a, b, c, d, e, f] = coefficients(q);
  return (u, v) => {
    const w = g * u + h * v + 1;
    return [(a * u + b * v + c) / w, (d * u + e * v + f) / w];
  };
}
