/* My year (or all my time) in stitching, on a sheet (SPEC §15.76): one thing under another, what doesn't fit left out. */

import { monthBars } from "./charts";
import { FILL, type Sheet } from "./sheet";
import { stork } from "./stork";
import type { Block, ShareDrawData } from "./types";

type YearData = Extract<ShareDrawData, { kind: "year" }>;

const PAD = 28;
/** The free place kept over the foot. */
const AIR = { story: 24, square: 52 } as const;
/** The stork's height, and the least it is drawn at. */
const STORK = 140, STORK_MIN = 80;

/** The months shown, with their crosses: a year's twelve; of all time, from the first one with crosses, the last two years at most. */
function monthsOf(d: YearData): { month: string; n: number }[] {
  const sums = new Map(d.stats.months.map((m) => [m.month, [...m.byProject.values()].reduce((a, v) => a + v, 0)]));
  let keys: string[] = [];
  if (d.year !== null) keys = Array.from({ length: 12 }, (_, i) => `${d.year}-${String(i + 1).padStart(2, "0")}`);
  else {
    const have = [...sums.keys()].filter((k) => sums.get(k)).sort();
    if (have.length) {
      const [fy, fm] = have[0]!.split("-").map(Number) as [number, number];
      const [ly, lm] = have[have.length - 1]!.split("-").map(Number) as [number, number];
      for (let y = fy, m = fm; y < ly || (y === ly && m <= lm); m === 12 ? ((m = 1), y++) : m++) keys.push(`${y}-${String(m).padStart(2, "0")}`);
    }
    keys = keys.slice(-24);
  }
  return keys.map((month) => ({ month, n: sums.get(month) ?? 0 }));
}

/** When its last month has grown, ms. */
export const yearEnd = (d: YearData) => Math.max(0, monthsOf(d).filter((m) => m.n).length - 1) * FILL.monthStep + FILL.month;

export function drawYear(sheet: Sheet, d: YearData) {
  const { g, P, look, story, W, tx, parts, pictures, dropped, n, lines, title, stack, number, figures, framed, foot } = sheet;
  const st = d.stats, CW = W - 2 * PAD, gap = story ? 12 : 10;
  const footY = foot(PAD);
  let y = PAD;
  /** Under what is there already, if it fits. */
  const put = (b: Block, part?: string) => {
    const at = y === PAD ? y : y + gap;
    if (part && at + b.h > footY - AIR[story ? "story" : "square"]) return void dropped.push(part);
    b.draw(at);
    y = at + b.h;
  };

  put(title(tx.title, PAD, CW, 2));
  if (parts.crosses) put(stack([number(n(st.crosses), PAD, CW), lines(tx.crossesLabel, 13, PAD, CW)], 0), "crosses");
  const months = monthsOf(d);
  /** Nothing to put under the numbers yet. */
  const little = months.filter((m) => m.n).length < 2 && !st.finished.length && !st.colours.length;
  const facts = [{ value: n(st.finished.length), label: tx.finishedLabel(st.finished.length) }];
  if (parts.days) facts.push({ value: n(st.daysStitched), label: tx.daysLabel(st.daysStitched) }, { value: n(st.longestStreak), label: tx.streakLabel(st.longestStreak) });
  if (parts.pace && st.perDay) {
    // a square has one row of three, while there is something under it
    if (story || little || facts.length < 3) facts.push({ value: n(st.perDay), label: tx.paceLabel });
    else dropped.push("pace");
  }
  put(figures(facts, PAD, CW, story ? 2 : 3));

  if (parts.months && months.length > 1) put(monthBars(sheet, months.map((m) => ({ letter: tx.monthLetter(m.month), n: m.n })), PAD, CW), "months");
  if (parts.pictures && pictures.length) {
    // up to three, each as wide as a fourth of the row
    const cell = (CW - 3 * 8) / 4;
    put({ h: cell, draw: (at) => pictures.slice(0, 3).forEach((p, i) => framed(p, PAD + i * (cell + 8), at, cell, 12)) }, "pictures");
  }
  if (parts.colours && st.colours.length) {
    const dot = 24, step = dot + 6;
    put({
      h: dot,
      draw: (at) => st.colours.slice(0, Math.min(8, Math.floor((CW + 6) / step))).forEach((c, i) => {
        g.beginPath();
        g.arc(PAD + i * step + dot / 2, at + dot / 2, dot / 2, 0, Math.PI * 2);
        g.fillStyle = c.hex;
        g.fill();
        // its edge, inside it: a white one is seen too
        g.beginPath();
        g.arc(PAD + i * step + dot / 2, at + dot / 2, dot / 2 - 0.5, 0, Math.PI * 2);
        g.globalAlpha = 0.16;
        g.strokeStyle = P.ink;
        g.lineWidth = 1;
        g.stroke();
        g.globalAlpha = 1;
      }),
    }, "colours");
  }

  // the stork in the free place
  if (little) {
    const room = footY - y - 2 * gap, h = Math.min(STORK, room);
    if (h >= STORK_MIN) stork(g, look.stork, PAD, y + gap + (room - h) / 2, CW, h);
  }
}
