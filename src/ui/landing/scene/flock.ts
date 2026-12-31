import { LAKE, LAKE_H, LAKE_W } from "./lake";
import { SKY } from "./sky";
import { FILE_NAMES } from "./words";

/*
 * The crosses of the landing: one stork's, and where each of them goes in every other picture. Everything here is
 * counted from the charts, so the numbers on the page are the design's own.
 */

/** A cell: its place and its floss (0 black, 1 red, 2 turquoise, 3 sand). */
export interface Cell { x: number; y: number; k: number }

const CODES = "krcs";
const cells = (rows: readonly string[]): Cell[] =>
  rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === "." ? [] : [{ x, y, k: CODES.indexOf(c) }])));

export const STORK = cells(LAKE);
export const COUNT = STORK.length;
export const HERO = cells(SKY);
export { LAKE_H, LAKE_W };

/** Where every cross of a picture is: its middle, its two sides, and how it looks there. */
export interface Flock {
  x: Float32Array; y: Float32Array;
  ux: Float32Array; uy: Float32Array; vx: Float32Array; vy: Float32Array;
  /** How far sewn; its symbol; a plain square of colour (the editor's look). 0 to 1 each. */
  sewn: Float32Array; symbol: Float32Array; plain: Float32Array;
  /** The symbol in the floss's own colour. */
  own: Uint8Array;
  floss: Uint8Array;
  /** Several share one place: only the first is drawn there. */
  shown: Uint8Array;
}
export const makeFlock = (): Flock => {
  const f = () => new Float32Array(COUNT);
  return { x: f(), y: f(), ux: f(), uy: f(), vx: f(), vy: f(), sewn: f(), symbol: f(), plain: f(), own: new Uint8Array(COUNT), floss: new Uint8Array(COUNT), shown: new Uint8Array(COUNT).fill(1) };
};
/** Puts cross `i` in a straight cell with its corner at x, y. */
export function put(a: Flock, i: number, x: number, y: number, z: number) {
  a.x[i] = x + z / 2;
  a.y[i] = y + z / 2;
  a.ux[i] = a.vy[i] = z;
  a.uy[i] = a.vx[i] = 0;
}

/** More crosses than places: neighbours share one, and part again on the way out. */
interface Shared { place: Uint16Array; first: Uint8Array }
const nobody = (): Shared => ({ place: new Uint16Array(COUNT), first: new Uint8Array(COUNT) });
function share(from: number[], to: number[], into = nobody()): Shared {
  let last = -1;
  from.forEach((i, j) => {
    const t = Math.floor((j * to.length) / from.length);
    into.place[i] = to[t]!;
    if (t !== last) into.first[i] = 1;
    last = t;
  });
  return into;
}
const all = STORK.map((_, i) => i);

/** The first screen: red to red, black to black, from left to right. */
export const IN_SKY = (() => {
  const into = nobody(), along = (c: Cell) => c.x + c.y * 0.4;
  for (const red of [true, false]) {
    const from = all.filter((i) => (STORK[i]!.k === 1) === red).sort((p, q) => along(STORK[p]!) - along(STORK[q]!));
    const to = HERO.map((_, i) => i).filter((i) => (HERO[i]!.k === 1) === red).sort((p, q) => along(HERO[p]!) - along(HERO[q]!));
    share(from, to, into);
  }
  return into;
})();

/** .oxs, PDF, .xsd: black, their dots red. */
export const WORDS: Cell[] = (() => {
  const out: Cell[] = [];
  let top = 0;
  for (const w of FILE_NAMES) {
    w.rows.forEach((row, y) => [...row].forEach((c, x) => {
      if (c === "#" && !(w.dot && x < 9 && y >= w.base)) out.push({ x, y: top + y, k: w.dot && x < 8 && y > w.rows.length - 9 ? 1 : 0 });
    }));
    top += w.base + 11;
  }
  return out;
})();
export const IN_WORDS = share(all, WORDS.map((_, i) => i));

/** The stork cut into the days of December 2026: a cell belongs to the first that takes it. */
const CUTS: readonly (readonly [day: number, takes: (x: number, y: number, k: number) => boolean])[] = [
  [2, (x, y, k) => k === 3 && y < 18 && x < 30],
  [3, (x, y, k) => k === 3 && y < 18],
  [5, (x, y, k) => k === 3 && x < 30],
  [6, (x, y, k) => k === 3],
  [9, (x, y) => y < 18 && x > 60],
  [10, (x, y, k) => k === 0 && y < 67 && x > (y < 46 ? 55 : 74) && x < 92],
  [12, (x, y, k) => k === 0 && x < 57 && y < 63 && x > 25],
  [13, (x, y, k) => k === 0 && x < 75 && y < 63 && x > 25],
  [16, (x, y, k) => k === 0 && x < 46 && y < 82 && x > 25],
  [18, (x, y, k) => k === 0 && x < (y > 66 ? 86 : 75) && y < 82 && x > 25],
  [20, (x, y, k) => k === 1],
  [23, (x, y, k) => k === 0 && y < 82 && x > 60],
  [24, (x, y, k) => k === 0 && x > 60],
  [26, (x, y, k) => k === 0],
  [27, () => true],
];
/** The month ends today, on the 27th. */
export const TODAY = 27;
export interface Day { day: number; crosses: number[]; x: number; y: number; w: number; h: number }
export const DAYS: Day[] = (() => {
  const of: number[][] = CUTS.map(() => []);
  STORK.forEach((c, i) => of[CUTS.findIndex(([, takes]) => takes(c.x, c.y, c.k))]!.push(i));
  return of.map((crosses, j) => {
    const xs = crosses.map((i) => STORK[i]!.x), ys = crosses.map((i) => STORK[i]!.y), x = Math.min(...xs), y = Math.min(...ys);
    return { day: CUTS[j]![0], crosses, x, y, w: Math.max(...xs) - x + 1, h: Math.max(...ys) - y + 1 };
  });
})();

/** Autofill starts from a few crosses of each symbol and spreads: how far each cell is from them, 0 to 1.2. */
export const FAR: number[] = (() => {
  const seeds: Cell[][] = [[], [], [], []];
  for (const [x, y] of [[69, 14], [80, 33], [92, 13], [30, 20], [60, 116]] as const) {
    const seed = STORK.find((c) => c.x >= x && c.y >= y);
    if (seed) seeds[seed.k]!.push(seed);
  }
  return STORK.map((c) => Math.min(1.2, Math.min(...seeds[c.k]!.map((s) => Math.hypot(c.x - s.x, c.y - s.y)), 60) / 23));
})();

/** How many of each floss, in the order of `Cell.k`. */
export const OF_FLOSS: number[] = [0, 1, 2, 3].map((k) => STORK.filter((c) => c.k === k).length);

/** The half-sewn stork: rows sewn at `q` of today, and the crosses in them. */
export const rowAt = (q: number) => 58 + 26 * q;
export function sewnAt(q: number): number {
  const row = rowAt(q);
  let n = 0;
  while (n < COUNT && STORK[n]!.y + STORK[n]!.x / LAKE_W < row) n++;
  return n;
}
