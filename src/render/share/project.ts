/*
 * A project's picture to share, in work or finished (SPEC §15.76): one layout on a plain ground — the design's picture,
 * the words, how the crosses grew, and a last line; the app's name and the day at the foot. The canvas's ShareCard: it is
 * laid out in that board's own units (300 × 533 a story, 420 × 420 a square) and scaled to the picture's size.
 */

import { createSheet } from "./sheet";
import { SIZES, type Block, type Pic, type ShareColours, type ShareDrawData, type ShareFonts, type ShareParts, type ShareSize, type ShareTexts } from "./types";

/** How the picture fills (redesign-style.md): it waits, the line is drawn, each dot comes when the line gets to it, the ground under it fades in. Ms. */
export const FILL = { delay: 260, line: 640, dot: 200, ground: 320, groundFrom: 0.6 } as const;
export const FILL_END = Math.max(FILL.line + FILL.dot, FILL.line * FILL.groundFrom + FILL.ground);

const PAD = 28;
/** The chart is this high at least when it gives way to the last line. */
const PLOT_MIN = 70;

const between = (v: number) => Math.min(1, Math.max(0, v));
const ease = (v: number) => 1 - (1 - between(v)) ** 4;

/** A round number just under `v`, for the scale. */
function roundTick(v: number): number {
  const step = 10 ** Math.floor(Math.log10(Math.max(1, v)));
  return Math.floor(v / step) * step;
}

/**
 * Draws it, `elapsed` ms into its fill (`Infinity`: whole); returns the parts asked for but left out for want of room.
 */
export function drawProject(g: CanvasRenderingContext2D, look: { colours: ShareColours; fonts: ShareFonts }, size: ShareSize, d: Extract<ShareDrawData, { kind: "project" }>, parts: ShareParts, pictures: Pic[], tx: ShareTexts, locale: string, elapsed: number): string[] {
  const P = look.colours, story = size === "story";
  const [W, H] = SIZES[size];
  const cardW = story ? 300 : 420, k = W / cardW, cardH = H / k;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.textBaseline = "alphabetic";
  g.fillStyle = P.paper;
  g.fillRect(0, 0, cardW, cardH);
  const sheet = createSheet({ g, P, f: look.fonts, story, locale, W: cardW, H: cardH, tx, parts, pictures });
  const { font, fit, lines, stack, framed, dropped, n } = sheet;
  const CW = cardW - 2 * PAD, gap = story ? 8 : 12;
  const done = d.project.status === "done";
  const pic = parts.picture ? pictures[0] : undefined;

  // the foot: the app's name, and the day over the address
  const footH = parts.date ? 32 : 16, footY = cardH - PAD - footH;
  g.font = font(13, { weight: 600 });
  g.fillStyle = P.ink;
  g.fillText(tx.brand, PAD, footY + footH - 4);
  g.font = font(13);
  g.fillStyle = P.muted;
  g.textAlign = "right";
  if (parts.date) g.fillText(tx.date, cardW - PAD, footY + 12);
  g.fillText(tx.footer, cardW - PAD, footY + footH - 4);
  g.textAlign = "left";

  // the picture and the words: under one another in a story, side by side in a square
  const box = story ? 158 : 150;
  const tx0 = !story && pic ? PAD + box + 24 : PAD, tw = cardW - PAD - tx0;
  const words: Block[] = [
    lines(done ? tx.finishedTitle : tx.inProgress, 13, tx0, tw, { color: P.muted, max: 2 }),
    lines(d.project.name, 19, tx0, tw, { weight: 600, max: story || !pic ? 2 : 3 }),
  ];
  const big = done ? (parts.crosses && (d.total || d.done) ? n(d.total || d.done) : null) : d.share !== null ? tx.percent(d.share) : null;
  if (big !== null) {
    const px = fit(big, 32, tw, { weight: 600 });
    words.push({ h: 37, draw: (y) => { g.font = font(px, { weight: 600 }); g.fillStyle = P.accent; g.fillText(big, tx0, y + 30); } });
  }
  if (!done && d.share !== null) {
    const share = d.share;
    words.push({ h: 6, draw: (y) => {
      for (const [w, colour] of [[tw, P.line], [share > 0 ? Math.max(6, tw * Math.min(1, share)) : 0, P.accent]] as const) {
        if (!w) continue;
        g.fillStyle = colour;
        g.beginPath();
        g.roundRect(tx0, y, w, 6, 3);
        g.fill();
      }
    } });
  }
  if (parts.crosses && (!done || big !== null)) words.push(lines(done ? tx.crossesWord(d.total || d.done) : tx.doneOf, 13, tx0, tw));
  const text = stack(words, 8);
  let y = PAD;
  if (pic && story) {
    framed(pic, PAD + (CW - box) / 2, y, box, 14);
    text.draw(y + box + 20);
    y += box + 20 + text.h;
  } else if (pic) {
    const h = Math.max(box, text.h);
    framed(pic, PAD, y + (h - box) / 2, box, 14);
    text.draw(y + (h - text.h) / 2);
    y += h;
  } else {
    text.draw(y);
    y += text.h;
  }

  // the last line: when it will be done, or how long it took
  const lastKey = done ? "dates" : "forecast";
  const last = done ? tx.datesLine : tx.forecast;
  const lastLine = parts[lastKey] && last ? lines(last, 13, PAD, CW, { color: P.muted, max: 2 }) : null;

  if (parts.history && d.history.length > 1) {
    const margin = story ? 0 : 8, full = story ? 96 : 130;
    const room = footY - y - gap - 2 * margin;
    // it gives way to the last line, but not in a square in work (the canvas: the forecast doesn't fit there)
    const flex = lastLine && (story || done) ? room - gap - lastLine.h - (done && !story ? 6 : 0) : room;
    const h = Math.min(full, flex >= PLOT_MIN ? flex : room);
    if (h >= PLOT_MIN) {
      growth(y + gap + margin, h);
      y += gap + 2 * margin + h;
    } else dropped.push("history");
  }
  if (lastLine) {
    if (y + gap + lastLine.h <= footY) {
      lastLine.draw(y + gap);
      y += gap + lastLine.h;
    } else dropped.push(lastKey);
  }
  // the best day, where there is room left for it
  if (parts.history && d.history.length > 1) {
    const best = lines(done && parts.dates ? tx.bestLine : tx.historyLine, 13, PAD, CW, { color: P.muted, max: 2 });
    if (y + gap + best.h <= footY) best.draw(y + gap);
  }
  g.setTransform(1, 0, 0, 1, 0, 0);
  return dropped;

  /** Crosses done over the days: a line from the first day to the last, a dot each, the ground under it tinted. */
  function growth(top: number, h: number) {
    const pts = d.history;
    const t0 = Date.parse(pts[0]!.day), t1 = Math.max(t0 + 1, Date.parse(pts[pts.length - 1]!.day));
    const most = Math.max(d.total ?? 0, ...pts.map((p) => p.total), 1);
    const x0 = PAD + 52, x1 = PAD + CW - 16, y0 = top + h - 28;
    const at = (p: { day: string; total: number }) => [x0 + ((Date.parse(p.day) - t0) / (t1 - t0)) * (x1 - x0), y0 - (p.total / (most * 1.1)) * (h - 52)] as const;
    g.font = font(13);
    g.fillStyle = P.muted;
    g.strokeStyle = P.line;
    g.lineWidth = 1;
    for (const v of [0, roundTick(most)]) {
      const ly = at({ day: pts[0]!.day, total: v })[1];
      g.beginPath();
      g.moveTo(x0, ly);
      g.lineTo(x1, ly);
      g.stroke();
      g.textAlign = "right";
      g.fillText(n(v), x0 - 10, ly + 4);
    }
    const first = pts[0]!.day, end = pts[pts.length - 1]!.day;
    // within one month the day's number says it
    const name = (day: string) => (first.slice(0, 7) === end.slice(0, 7) ? String(Number(day.slice(8))) : tx.day(day, first.slice(0, 4) !== end.slice(0, 4)));
    g.textAlign = "left";
    g.fillText(name(first), x0, top + h - 6);
    g.textAlign = "right";
    g.fillText(name(end), x1, top + h - 6);
    g.textAlign = "left";

    const where = pts.map(at);
    const line = new Path2D();
    where.forEach(([x, yy], i) => (i ? line.lineTo(x, yy) : line.moveTo(x, yy)));
    const from = where[0]![0], to = where[where.length - 1]![0];
    const ground = ease((elapsed - FILL.line * FILL.groundFrom) / FILL.ground);
    if (ground > 0) {
      const area = new Path2D(line);
      area.lineTo(to, y0);
      area.lineTo(from, y0);
      area.closePath();
      g.globalAlpha = 0.13 * ground;
      g.fillStyle = P.accent;
      g.fill(area);
      g.globalAlpha = 1;
    }
    const drawn = between(elapsed / FILL.line);
    if (drawn > 0) {
      g.save();
      if (drawn < 1) {
        g.beginPath();
        g.rect(from - 2, top - 2, 2 + (to - from) * drawn, h + 4);
        g.clip();
      }
      g.strokeStyle = P.accent;
      g.lineWidth = 2;
      g.lineJoin = g.lineCap = "round";
      g.stroke(line);
      g.restore();
    }
    // a dot each; with many days, only those far enough apart, and the last
    let prev = -Infinity;
    where.forEach(([x, yy], i) => {
      const isLast = i === where.length - 1;
      if (!isLast && (x - prev < 10 || to - x < 10)) return;
      prev = x;
      const q = ease((elapsed - (FILL.line * (x - from)) / Math.max(1, to - from)) / FILL.dot);
      if (q <= 0) return;
      g.globalAlpha = q;
      g.beginPath();
      g.arc(x, yy, 5 * (0.4 + 0.6 * q), 0, Math.PI * 2);
      g.fillStyle = P.accent;
      g.fill();
      g.strokeStyle = P.paper;
      g.lineWidth = 2;
      g.stroke();
      g.globalAlpha = 1;
    });
  }
}
