/*
 * The congratulations stitch a project's picture once more (L14). Any picture — the kit's photo, a preview of a design —
 * cut into 28 × 35 squares, never the pattern: most finished projects have none. What is along the edges, or most of the
 * picture, if it is one colour, is the cloth and is there from the start; a picture without such a colour is sewn whole.
 * The rest is sorted into a few threads by colour: light first, dark after, the rarest last. Pure.
 */

export const COLS = 28, ROWS = 35;
/** Pixels read for one square's side. */
export const SAMPLES = 5;
const THREADS = 5;

type RGB = [number, number, number];
const far = (a: RGB, b: RGB) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const light = (c: RGB) => c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11;
const mean = (l: readonly RGB[]): RGB => [0, 1, 2].map((n) => l.reduce((a, q) => a + q[n]!, 0) / l.length) as RGB;
const median = (l: readonly RGB[]): RGB => [0, 1, 2].map((n) => l.map((q) => q[n]!).sort((a, b) => a - b)[l.length >> 1]!) as RGB;
/** Whether more than `share` of the pixels are near that colour. */
const mostly = (l: readonly RGB[], c: RGB, share: number) => l.filter((q) => far(q, c) < 30).length > l.length * share;

/** The cloth's colour, or null when the picture has none: along the edges, or (a frame there) most of the picture. */
function clothColour(px: (x: number, y: number) => RGB, w: number, h: number): RGB | null {
  const rim: RGB[] = [];
  for (let x = 0; x < w; x++) rim.push(px(x, 0), px(x, 1), px(x, h - 1));
  for (let y = 0; y < h; y++) rim.push(px(0, y), px(1, y), px(w - 1, y));
  const edge = median(rim);
  if (mostly(rim, edge, 0.6)) return edge;
  const all: RGB[] = [], by = new Map<number, RGB[]>();
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const q = px(x, y), k = ((q[0] >> 4) << 8) | ((q[1] >> 4) << 4) | (q[2] >> 4);
      all.push(q);
      const same = by.get(k);
      if (same) same.push(q);
      else by.set(k, [q]);
    }
  const most = median([...by.values()].sort((a, b) => b.length - a.length)[0]!);
  return mostly(all, most, 0.45) ? most : null;
}

/**
 * The picture's squares, from its pixels as RGBA, `COLS·SAMPLES` × `ROWS·SAMPLES` of them: rows of "." (the cloth) and
 * "0"…"4" (a thread, in the order sewn). Null: nothing to sew.
 */
export function squaresOf(data: ArrayLike<number>): string[] | null {
  const w = COLS * SAMPLES, h = ROWS * SAMPLES;
  const px = (x: number, y: number): RGB => {
    const i = (y * w + x) * 4;
    return [data[i]!, data[i + 1]!, data[i + 2]!];
  };
  const cloth = clothColour(px, w, h);
  // how uneven the cloth itself is: its holes and threads are not crosses
  const uneven: number[] = [];
  if (cloth)
    for (let y = 0; y < h; y += 2)
      for (let x = 0; x < w; x += 2) {
        const d = far(px(x, y), cloth);
        if (d < 30) uneven.push(d);
      }
  const tell = Math.min(40, Math.max(25, (uneven.sort((a, b) => a - b)[Math.floor(uneven.length * 0.985)] ?? 0) * 1.3 + 2));

  const sewn: RGB[] = [], at: number[] = [];
  for (let y = 0; y < ROWS; y++)
    for (let x = 0; x < COLS; x++) {
      const own: RGB[] = [];
      for (let v = 0; v < SAMPLES; v++)
        for (let u = 0; u < SAMPLES; u++) {
          const q = px(x * SAMPLES + u, y * SAMPLES + v);
          if (!cloth || far(q, cloth) > tell) own.push(q);
        }
      // a square is a cross when a fifth of it is not cloth
      if (own.length >= (SAMPLES * SAMPLES) / 5) {
        sewn.push(mean(own));
        at.push(y * COLS + x);
      }
    }
  if (!sewn.length) return null;

  const threads: RGB[] = [sewn[0]!];
  while (threads.length < THREADS) {
    let best: RGB | null = null, most = 40;
    for (const q of sewn) {
      const d = Math.min(...threads.map((t) => far(t, q)));
      if (d >= most) [most, best] = [d, q];
    }
    if (!best) break;
    threads.push(best);
  }
  const nearest = (q: RGB) => threads.reduce((b, t, i) => (far(t, q) < far(threads[b]!, q) ? i : b), 0);
  let own: number[] = [];
  for (let pass = 0; pass < 6; pass++) {
    own = sewn.map(nearest);
    threads.forEach((_, i) => {
      const its = sewn.filter((_, j) => own[j] === i);
      if (its.length) threads[i] = mean(its);
    });
  }
  const many = threads.map((_, i) => own.filter((o) => o === i).length);
  const rare = (i: number) => Number(many[i]! < sewn.length * 0.08);
  const line = threads.map((_, i) => i).filter((i) => many[i]).sort((a, b) => rare(a) - rare(b) || light(threads[b]!) - light(threads[a]!));
  const squares = Array<string>(COLS * ROWS).fill(".");
  at.forEach((q, j) => (squares[q] = String(line.indexOf(own[j]!))));
  return Array.from({ length: ROWS }, (_, y) => squares.slice(y * COLS, (y + 1) * COLS).join(""));
}

/* a fixed jitter per place: a thread spreads unevenly, the same way every time */
const noise = (i: number) => {
  const v = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
  return v - Math.floor(v);
};

/** The crosses in the order sewn: a thread after another, each spreading from its lowest left square. */
export function sewOrder(rows: readonly string[]): [number, number][] {
  const out: [number, number][] = [];
  for (let thread = 0; thread < THREADS; thread++) {
    const its: [number, number][] = [];
    rows.forEach((r, y) => [...r].forEach((c, x) => c === String(thread) && its.push([x, y])));
    if (!its.length) continue;
    const from = its.reduce((a, q) => (q[1] * 2 - q[0] > a[1] * 2 - a[0] ? q : a));
    const reach = ([x, y]: [number, number]) => Math.hypot(x - from[0], y - from[1]) + noise(y * rows[0]!.length + x) * 3;
    out.push(...its.sort((a, b) => reach(a) - reach(b)));
  }
  return out;
}

/** For each square (row by row), the nearest bare one — what a place not sewn yet shows. Null: no cloth at all. */
export function clothUnder(rows: readonly string[]): ([number, number] | null)[] {
  const h = rows.length, w = rows[0]?.length ?? 0;
  const under = Array<[number, number] | null>(w * h).fill(null);
  const queue: [number, number][] = [];
  rows.forEach((r, y) => [...r].forEach((c, x) => {
    if (c !== ".") return;
    under[y * w + x] = [x, y];
    queue.push([x, y]);
  }));
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i]!;
    for (const [a, b] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]] as const)
      if (a >= 0 && b >= 0 && a < w && b < h && !under[b * w + a]) {
        under[b * w + a] = under[y * w + x]!;
        queue.push([a, b]);
      }
  }
  return under;
}

/**
 * The sewing by the diary: `days` are the crosses of each day, in order. Each is one breath (eased in and out), a big day
 * a longer one. At `t` (0…1 of the whole time): the share of the picture sewn and the day it is (1…). No diary: one even
 * pace, day 0.
 */
export function sewing(days: readonly number[]): (t: number) => { share: number; day: number } {
  const all = days.reduce((a, d) => a + d, 0);
  // half of the time is shared evenly, half by the crosses (without a count, the days weigh the same)
  let time = 0, share = 0;
  const breaths = days.map((d) => {
    const part = all ? d / all : 1 / days.length;
    const b = { from: time, long: 0.5 / days.length + 0.5 * part, share, part };
    time += b.long;
    share += part;
    return b;
  });
  return (t) => {
    if (t >= 1) return { share: 1, day: days.length };
    if (!breaths.length) return { share: Math.max(0, t), day: 0 };
    let i = breaths.length - 1;
    while (i > 0 && breaths[i]!.from > t) i--;
    const b = breaths[i]!, k = Math.min(1, Math.max(0, (t - b.from) / b.long));
    return { share: Math.round((b.share + b.part * k * k * (3 - 2 * k)) * 1e6) / 1e6, day: i + 1 };
  };
}
