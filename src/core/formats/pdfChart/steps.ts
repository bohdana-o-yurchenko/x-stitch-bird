import type { ChartRead } from "./read";

/*
 * The steps that settle a chart read from another app's PDF (SPEC §15.48): which grids make it up, faded cells, the
 * key. Each step only when there's something to settle; with nothing, straight to "Pattern read".
 */

export type Step = "grids" | "faded" | "key" | "done";

const ORDER: Step[] = ["grids", "faded", "key", "done"];

/** The grids' read needs a word: they don't add up — conflicts, grids without numbers, another size than stated. */
export const gridsNeedWord = (r: ChartRead) => r.issues.conflicts > 0 || r.issues.unplaced > 0 || (!!r.stated && (r.stated.w !== r.w || r.stated.h !== r.h));
export const fadedCount = (r: ChartRead) => r.faded.reduce((n, v, i) => n + (v && r.cells[i]! >= 0 ? 1 : 0), 0);

/** The step it opens on; `settled`: every symbol and line has its thread. */
export const firstStep = (read: ChartRead, settled: boolean): Step => (gridsNeedWord(read) ? "grids" : fadedCount(read) ? "faded" : !settled ? "key" : "done");

/** The step after `from`; `key`: the key is to be shown — something in it isn't settled, or it was shown before. */
export function nextStep(from: Step, read: ChartRead, key: boolean): Step {
  for (const st of ORDER.slice(ORDER.indexOf(from) + 1))
    if (st === "done" || (st === "faded" && fadedCount(read)) || (st === "key" && key)) return st;
  return "done";
}
