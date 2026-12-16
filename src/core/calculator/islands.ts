/*
 * Confetti (SPEC §15.67): stitches of one colour close enough to carry the thread between them on the back are one
 * island, and every island needs its own start and end. One sweep with typed arrays: a union–find over the stitches,
 * each looking only "forward" (the rows below, the cells to the right) so every pair is checked once.
 */

/** How far, in cells (any direction), a thread is carried on the back to the next stitch. */
export const CARRY_CELLS = 2;

/**
 * The sum of `amount` for each island of the stitches at `cells` (y · w + x; one cell may hold several). `scratch` is
 * a zeroed array of w · h, handed back zeroed — one for all the entries of a chart.
 */
export function islandSums(cells: ArrayLike<number>, amount: ArrayLike<number>, w: number, scratch: Int32Array, reach = CARRY_CELLS): number[] {
  return islandSumsOf(cells, [amount], w, scratch, reach)[0]!;
}

/** The same for several amounts at once (one sweep): a list of island sums per amount, islands in the same order. */
export function islandSumsOf(cells: ArrayLike<number>, amounts: readonly ArrayLike<number>[], w: number, scratch: Int32Array, reach = CARRY_CELLS): number[][] {
  const n = cells.length, parent = new Int32Array(n);
  for (let i = 0; i < n; i++) parent[i] = i;
  const find = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]!]!;
    return i;
  };
  const join = (a: number, b: number) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) parent[rb] = ra;
  };
  // the first stitch in each cell stands for it; the others there join it
  for (let i = 0; i < n; i++) {
    const c = cells[i]!, at = scratch[c]!;
    if (at) join(at - 1, i);
    else scratch[c] = i + 1;
  }
  const h = Math.ceil(scratch.length / w);
  for (let i = 0; i < n; i++) {
    const c = cells[i]!;
    if (scratch[c] !== i + 1) continue;
    const x = c % w, y = (c - x) / w;
    for (let dy = 0; dy <= reach && y + dy < h; dy++)
      for (let dx = dy ? -reach : 1; dx <= reach; dx++) {
        const nx = x + dx;
        if (nx < 0 || nx >= w) continue;
        const other = scratch[(y + dy) * w + nx]!;
        if (other) join(i, other - 1);
      }
  }
  const sums = amounts.map(() => new Float64Array(n));
  for (let i = 0; i < n; i++) {
    const r = find(i);
    for (let a = 0; a < amounts.length; a++) sums[a]![r] = sums[a]![r]! + amounts[a]![i]!;
  }
  const out: number[][] = amounts.map(() => []);
  for (let i = 0; i < n; i++) {
    if (parent[i] === i) for (let a = 0; a < amounts.length; a++) out[a]!.push(sums[a]![i]!);
    scratch[cells[i]!] = 0;
  }
  return out;
}
