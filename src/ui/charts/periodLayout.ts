/* The sizes of the graph of a period (PeriodGraph): numbers only, nothing of the page is read. */

const HEIGHT = 228;
/** Over the highest bar: its number. */
const HEAD = 26;
/** At the left: the numbers of the lines; less in a narrow place. */
const SIDE = { wide: 44, small: 32 };
/** A digit of a bar's number, 13 px and bold; its space is about a third. */
const DIGIT = 8;

/** Up to three lines over 0, at round numbers. */
export function lines(max: number): number[] {
  for (let ten = 1; ; ten *= 10)
    for (const k of [1, 2, 2.5, 5]) {
      const step = k * ten;
      if (Number.isInteger(step) && max / step <= 3.2) return Array.from({ length: Math.floor(max / step) + 1 }, (_, i) => i * step);
    }
}

/** The bands behind the days off, in percent of the graph: two days together, or the one at a month's edge. */
function bands(off: readonly boolean[]): { left: number; width: number }[] {
  const out: { from: number; days: number }[] = [];
  off.forEach((is, i) => {
    if (is && off[i - 1]) out.at(-1)!.days++;
    else if (is) out.push({ from: i, days: 1 });
  });
  return out.map((b) => ({ left: (b.from / off.length) * 100, width: (b.days / off.length) * 100 }));
}

/**
 * `width` of the graph, the bars' labels, sums and their numbers as written. The bars get thinner and the labels rarer, so nothing
 * ever scrolls sideways; `tight`: two numbers would touch, so they stand only over what is pointed at; `small`: the weekdays go too.
 */
export function barLayout(width: number, labels: readonly string[], sums: readonly number[], written: readonly string[], days: boolean) {
  const n = Math.max(1, labels.length), small = width <= 560;
  const slot = (width - (small ? SIDE.small : SIDE.wide)) / n;
  const max = Math.max(1, ...sums), top = max * (HEIGHT / (HEIGHT - HEAD)), y = (v: number) => Math.round((v / top) * HEIGHT * 10) / 10;
  const wide = written.map((v, i) => (sums[i] ? [...v].reduce((w, c) => w + (/\d/.test(c) ? DIGIT : DIGIT / 3), 0) : 0));
  const bar = Math.max(1, Math.min(n <= 12 ? 44 : 28, Math.round(slot * 7) / 10));
  // months: every one, every second, third, sixth, or January of every so many years
  const step = [1, 2, 3, 6].find((k) => slot * k >= 34) ?? 12 * Math.ceil(40 / (slot * 12));
  return {
    height: HEIGHT, small, y, bar,
    tight: width <= 900 || wide.some((v, i) => v > 0 && (wide[i + 1] ?? 0) > 0 && (v + wide[i + 1]!) / 2 + 3 > slot),
    ticks: lines(max),
    labelled: (i: number) => (days ? slot >= 19 || i === 0 || (i + 1) % 7 === 0 : i % step === 0),
    weekends: bands,
    /** How far from the middle of a bar what is said of it stands: beside the bar, and beside its number. */
    beside: (i: number) => Math.round(Math.max(bar, wide[i] ?? 0) / 2) + 8,
    /** Level with the top of its bar, but never under the line. */
    bubbleTop: (sum: number, rows: number) => Math.max(-14, Math.min(HEIGHT - y(sum) - 12, HEIGHT - 44 - 18 * rows)),
  };
}
