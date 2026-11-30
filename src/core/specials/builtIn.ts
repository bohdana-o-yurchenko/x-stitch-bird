import type { SpecialDef, SpecialLine } from "../pattern/types";

/*
 * The special stitches every pattern can use (SPEC §15.58). Each is its stitches in sewing order, each stitch from
 * where the needle comes up to where it goes down — the "How to stitch" page numbers them so. Ids never change
 * (patterns refer to them); `name` is a message key (`specials.<id>`).
 *
 * A chart cell is two threads each way, as on evenweave or linen stitched over 2: the fabric's holes are the cells'
 * corners and the middles of their sides and of the cell — the half grid. So a stitch "over 2 threads" spans one cell,
 * "over 4" two, and needlepoint charts (a hole every thread) are read at half a cell per hole.
 */

const L = (x1: number, y1: number, x2: number, y2: number): SpecialLine => ({ x1, y1, x2, y2 });

/** Smyrna (double) cross: a diagonal cross, then an upright cross over it, the last stitch lying across. */
const smyrna = (id: string, n: number): SpecialDef => ({
  id,
  name: id,
  w: n,
  h: n,
  lines: [L(0, n, n, 0), L(n, n, 0, 0), L(n / 2, n, n / 2, 0), L(0, n / 2, n, n / 2)],
});

/** Points around a block's edge, every half cell, from the bottom-left corner going right (anticlockwise on screen). */
function ring(n: number): [number, number][] {
  const out: [number, number][] = [];
  for (let i = 0; i < 2 * n; i++) out.push([i / 2, n]);
  for (let i = 0; i < 2 * n; i++) out.push([n, n - i / 2]);
  for (let i = 0; i < 2 * n; i++) out.push([n - i / 2, 0]);
  for (let i = 0; i < 2 * n; i++) out.push([0, i / 2]);
  return out;
}

/** Rhodes stitch: each stitch crosses the middle to the opposite point, the next one a step further round. */
function rhodes(id: string, n: number): SpecialDef {
  const pts = ring(n), half = pts.length / 2;
  return { id, name: id, w: n, h: n, lines: pts.slice(0, half).map(([x1, y1], i) => L(x1, y1, pts[i + half]![0], pts[i + half]![1])) };
}

/**
 * The small Rhodes heart, from a needlepoint chart (over 6 × 6 threads: 3 × 3 cells): each stitch from a point on the
 * heart's outline across the middle, worked round from the bottom left, then the upright one down the middle on top,
 * from top to bottom. Their points: `[up, down]` in the chart's holes (one a thread), in
 * sewing order (1 → 2, 3 → 4, …); a hole is half a cell.
 */
const heart = (id: string, threadsW: number, threadsH: number, pairs: [number, number, number, number][]): SpecialDef => ({
  id, name: id, w: threadsW / 2, h: threadsH / 2, lines: pairs.map(([x1, y1, x2, y2]) => L(x1 / 2, y1 / 2, x2 / 2, y2 / 2)),
});
const rhodesHeartSmall = heart("rhodesHeartSmall", 6, 6, [
  [2, 5, 4, 0], [1, 4, 5, 0], [0, 3, 6, 1], [0, 2, 6, 2], [0, 1, 6, 3], [1, 0, 5, 4], [2, 0, 4, 5], [3, 1, 3, 6],
]);
/** The regular one: drawn in the app (5 × 5 cells, 13 stitches), its order and directions as drawn. */
const rhodesHeartLarge: SpecialDef = {
  id: "rhodesHeartLarge",
  name: "rhodesHeartLarge",
  w: 5,
  h: 5,
  lines: [
    L(3, 0.5, 2, 4), L(3.5, 0, 1.5, 3.5), L(4, 0, 1, 3), L(4.5, 0, 0.5, 2.5), L(5, 0.5, 0, 2), L(5, 1, 0, 1.5), L(5, 1.5, 0, 1),
    L(5, 2, 0, 0.5), L(4.5, 2.5, 0.5, 0), L(4, 3, 1, 0), L(3.5, 3.5, 1.5, 0), L(3, 4, 2, 0.5), L(2.5, 4.5, 2.5, 1),
  ],
};

/** Algerian eye: eight stitches from the edge into the middle, going round. */
const algerianEye: SpecialDef = {
  id: "algerianEye",
  name: "algerianEye",
  w: 2,
  h: 2,
  lines: [[0, 2], [0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [2, 2], [1, 2]].map(([x, y]) => L(x!, y!, 1, 1)),
};

/** Upright cross over 2 threads (one cell): the upright stitch, then the one across. */
const uprightCross: SpecialDef = { id: "uprightCross", name: "uprightCross", w: 1, h: 1, lines: [L(0.5, 1, 0.5, 0), L(0, 0.5, 1, 0.5)] };

/** Built in, in the order offered. */
export const BUILT_IN_SPECIALS: readonly SpecialDef[] = [
  smyrna("smyrna1", 1),
  smyrna("smyrna2", 2),
  uprightCross,
  rhodes("rhodes", 2),
  rhodesHeartSmall,
  rhodesHeartLarge,
  algerianEye,
];

/** Built-in names in English, for files that aren't in the interface language (.oxs palette names). */
export const BUILT_IN_ENGLISH: Readonly<Record<string, string>> = {
  smyrna1: "Smyrna cross over 1 cell",
  smyrna2: "Smyrna cross over 4 cells",
  uprightCross: "Upright cross",
  rhodes: "Rhodes stitch",
  rhodesHeartSmall: "Small Rhodes heart",
  rhodesHeartLarge: "Rhodes heart",
  algerianEye: "Algerian eye",
};
