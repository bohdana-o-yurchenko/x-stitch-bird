/* My year (or all my time) in stitching, on a sheet (SPEC §15.76). */

import { createCharts } from "./charts";
import type { Sheet } from "./sheet";
import type { Block, ShareDrawData } from "./types";

export function drawYear(sheet: Sheet, d: Extract<ShareDrawData, { kind: "year" }>) {
  const { g, P, story, M, CW, top, footY, tx, parts, pictures, n, font, fit, lines, eyebrow, stack, framed, tiles, middle } = sheet;
  const { monthBars } = createCharts(sheet);
  const st = d.stats;
  const title = lines(tx.title, story ? 84 : 62, M, CW, { serif: true, max: 2 });
  title.draw(top);
  const from = top + title.h + (story ? 48 : 28), to = footY - (story ? 48 : 28);
  const bs: Block[] = [];
  if (parts.crosses) {
    const num = n(st.crosses), px = fit(num, story ? 240 : 168, CW, { serif: true });
    bs.push({ ...stack([{ h: px * 0.82, draw: (y) => { g.font = font(px, { serif: true }); g.fillStyle = P.accent; g.fillText(num, M - px * 0.04, y + px * 0.78); } }, lines(tx.crossesLabel, story ? 40 : 32, M, CW, { color: P.muted })], story ? 22 : 14), part: "crosses" });
  }
  const facts = [{ value: n(st.finished.length), label: tx.finishedLabel(st.finished.length) }];
  if (parts.days) facts.push({ value: n(st.daysStitched), label: tx.daysLabel(st.daysStitched) }, { value: n(st.longestStreak), label: tx.streakLabel(st.longestStreak) });
  if (parts.pace && st.perDay) facts.push({ value: n(st.perDay), label: tx.paceLabel });
  bs.push(tiles(facts, M, CW));
  if (parts.months) {
    // every month of the year; all time: from the first month with crosses, the last two years at most
    const sums = new Map(st.months.map((m) => [m.month, [...m.byProject.values()].reduce((a, v) => a + v, 0)]));
    let keys: string[];
    if (d.year !== null) keys = Array.from({ length: 12 }, (_, i) => `${d.year}-${String(i + 1).padStart(2, "0")}`);
    else {
      const have = [...sums.keys()].filter((k) => sums.get(k)).sort();
      keys = [];
      if (have.length) {
        const [fy, fm] = have[0]!.split("-").map(Number) as [number, number];
        const [ly, lm] = have[have.length - 1]!.split("-").map(Number) as [number, number];
        for (let y = fy, m = fm; y < ly || (y === ly && m <= lm); m === 12 ? ((m = 1), y++) : m++) keys.push(`${y}-${String(m).padStart(2, "0")}`);
      }
      keys = keys.slice(-24);
    }
    if (keys.length > 1) bs.push({ ...stack([eyebrow(tx.monthsLabel, M, CW), monthBars(keys.map((k) => ({ month: k, n: sums.get(k) ?? 0 })), M, CW, story ? 120 : 110)], story ? 22 : 16), part: "months" });
  }
  if (parts.pictures && pictures.length) {
    // four in a row (two rows on a story); a row that isn't full is centred
    const cols = 4, gap = story ? 24 : 18, cell = (CW - gap * (cols - 1)) / cols;
    const shown = pictures.slice(0, story ? 2 * cols : cols);
    const rows = Math.ceil(shown.length / cols);
    const grid: Block = {
      h: rows * cell + (rows - 1) * gap,
      draw: (y) => shown.forEach((p, i) => {
        const row = Math.floor(i / cols), inRow = Math.min(cols, shown.length - row * cols);
        const x0 = M + ((cols - inRow) * (cell + gap)) / 2;
        framed(p, x0 + (i % cols) * (cell + gap), y + row * (cell + gap), cell, story ? 24 : 18);
      }),
    };
    const head = eyebrow(tx.picturesLabel, M, CW);
    const oneRow = shown.length > cols ? { ...grid, h: cell, draw: (y: number) => shown.slice(0, cols).forEach((p, i) => framed(p, M + i * (cell + gap), y, cell, story ? 24 : 18)) } : undefined;
    bs.push({ ...stack([head, grid], story ? 22 : 16), part: "pictures", alt: oneRow && stack([head, oneRow], story ? 22 : 16) });
  }
  if (parts.colours && st.colours.length) {
    const k = Math.min(story ? 8 : 9, st.colours.length), gap = story ? 20 : 14;
    const dia = Math.min(story ? 92 : 80, (CW - gap * (k - 1)) / k), codePx = story ? 22 : 19;
    const row: Block = {
      h: dia + 14 + codePx * 1.2,
      draw: (y) => st.colours.slice(0, k).forEach((c, i) => {
        const cx0 = M + i * (dia + gap) + dia / 2;
        g.fillStyle = c.hex;
        g.beginPath();
        g.arc(cx0, y + dia / 2, dia / 2, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "rgba(0, 0, 0, 0.12)";
        g.lineWidth = 2;
        g.stroke();
        g.font = font(codePx, { weight: 500 });
        g.fillStyle = P.muted;
        g.textAlign = "center";
        g.fillText(c.code, cx0, y + dia + 14 + codePx * 0.92, dia + gap);
        g.textAlign = "left";
      }),
    };
    bs.push({ ...stack([eyebrow(tx.coloursLabel, M, CW), row], story ? 22 : 16), part: "colours" });
  }
  middle(from, to, bs);
}
