/* A project's progress, or "Finished!", on a sheet (SPEC §15.76). */

import { createCharts } from "./charts";
import type { Sheet } from "./sheet";
import type { Block, ShareDrawData } from "./types";

export function drawProject(sheet: Sheet, d: Extract<ShareDrawData, { kind: "project" }>) {
  const { g, P, story, W, M, CW, top, footY, tx, parts, pictures, dropped, n, font, fit, lines, eyebrow, stack, framed, tiles, bar, middle } = sheet;
  const { growth } = createCharts(sheet);
  const p = d;
  const pic = pictures[0];
  const done = p.project.status === "done";
  const showHistory = !!parts.history && p.history.length > 1;
  const side = !story && !!pic;
  // a square with a picture: the picture on the left, the words beside it (the history, if any, under both)
  const sideBox = showHistory ? 340 : 440;
  const tx0 = side ? M + sideBox + 56 : M, tw = side ? W - M - tx0 : CW;
  const name = lines(p.project.name, story ? 76 : side ? 52 : 64, tx0, tw, { serif: true, max: side ? (showHistory ? 2 : 3) : 2 });
  const words: Block[] = done ? [lines(tx.finishedTitle, story ? 120 : side ? 84 : 100, tx0, tw, { serif: true, color: P.accent, max: 1 }), name] : [eyebrow(tx.inProgress, tx0, tw, P.accent), name];
  const info: Block[] = [];
  if (done) {
    const facts = [];
    if (parts.crosses && p.total) facts.push({ value: n(p.total), label: tx.crossesWord(p.total) });
    if (parts.dates && p.days) facts.push({ value: n(p.days), label: tx.daysTakenLabel(p.days) });
    if (facts.length) info.push(tiles(facts, tx0, tw));
  } else {
    if (p.share !== null) {
      const pc = tx.percent(p.share), px = fit(pc, story ? 170 : side ? (showHistory ? 88 : 110) : 140, tw, { serif: true });
      info.push(stack([{ h: px * 0.8, draw: (y) => { g.font = font(px, { serif: true }); g.fillStyle = P.accent; g.fillText(pc, tx0 - px * 0.03, y + px * 0.76); } }, bar(p.share, tx0, tw)], story ? 30 : 22));
    }
    const sub: Block[] = [];
    if (parts.crosses) sub.push(lines(tx.doneOf, story ? 36 : 28, tx0, tw));
    if (parts.forecast && tx.forecast) sub.push(lines(tx.forecast, story ? 32 : 26, tx0, tw, { color: P.muted }));
    if (sub.length) info.push(stack(sub, story ? 12 : 8));
  }
  const text = stack([stack(words, story ? 18 : 12), ...info], story ? 48 : side && showHistory ? 24 : 32);
  // so far: how the crosses grew, day by day, and a line of numbers under it
  const history: Block | null = showHistory
    ? { ...stack([eyebrow(done ? tx.howItWent : tx.soFar, M, CW), growth(p.history, p.total, M, CW, story ? 220 : 120), lines(tx.historyLine, story ? 28 : 22, M, CW, { color: P.muted, max: 1 })], story ? 18 : 12), part: "history" }
    : null;
  const from = top - (story ? 20 : 0), to = footY - (story ? 48 : 36), room = to - from;
  if (story) {
    // the picture takes what's left, as big as it can be
    const rest = text.h + (history ? history.h + 56 : 0) + (pic ? 56 : 0);
    const box = Math.max(320, Math.min(CW, room - rest));
    const bs: Block[] = [];
    if (pic) bs.push({ h: box, draw: (y) => framed(pic, M + (CW - box) / 2, y, box, 32) });
    bs.push(text);
    if (history) bs.push(history);
    middle(from, to, bs, { minGap: 56, maxGap: 80 });
  } else if (side) {
    const hh = history ? history.h + 40 : 0, upper = room - hh;
    const box = Math.min(sideBox, upper);
    const th = Math.max(box, text.h), y0 = from + Math.max(0, (upper - th) / 2);
    framed(pic!, M, y0 + (th - box) / 2, box, 26);
    text.draw(y0 + (th - text.h) / 2);
    if (history) {
      if (text.h > upper) dropped.push("history");
      else history.draw(to - history.h);
    }
  } else middle(from, to, history ? [text, history] : [text]);
}
