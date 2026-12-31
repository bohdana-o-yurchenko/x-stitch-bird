/*
 * The sheet a picture to share is drawn on (SPEC §15.76): a plain ground, words, numbers, pictures, the foot. It is laid out
 * in the units of the canvas's ShareCard (300 × 533 a story, 420 × 420 a square) and scaled to the picture's size.
 */

import { SIZES, type Block, type Pic, type ShareLook, type ShareParts, type ShareSize, type ShareTexts } from "./types";

/** How a picture fills once as it is shown (redesign-style.md), ms: it waits, then … */
export const FILL = {
  delay: 260,
  /** … a project's line is drawn, each dot comes when the line gets to it, the ground under it fades in; */
  line: 640, dot: 200, ground: 320, groundFrom: 0.6,
  /** a year's months grow, January first; */
  month: 280, monthStep: 38,
  /** a month's days with crosses come, from the 1st. */
  day: 240, dayStep: 70,
} as const;

export const between = (v: number) => Math.min(1, Math.max(0, v));
export const ease = (v: number) => 1 - (1 - between(v)) ** 4;

export interface SheetInput {
  g: CanvasRenderingContext2D;
  look: ShareLook;
  size: ShareSize;
  tx: ShareTexts;
  parts: ShareParts;
  pictures: Pic[];
  /** How far into its fill the picture is, ms (`Infinity`: whole). */
  elapsed: number;
}

export function createSheet({ g, look, size, tx, parts, pictures, elapsed }: SheetInput) {
  const P = look.colours, story = size === "story";
  const W = story ? 300 : 420, k = SIZES[size][0] / W, H = SIZES[size][1] / k;
  g.setTransform(k, 0, 0, k, 0, 0);
  g.textBaseline = "alphabetic";
  g.fillStyle = P.paper;
  g.fillRect(0, 0, W, H);
  /** The parts asked for but left out for want of room. */
  const dropped: string[] = [];

  const font = (px: number, o: { weight?: number } = {}) => `${o.weight ?? 400} ${px}px ${look.fonts.sans}`;
  /** Words wrapped to a width, at most `max` lines (the last one cut with …). */
  const wrap = (str: string, width: number, max = 9): string[] => {
    const out: string[] = [];
    let line = "";
    for (const word of str.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && g.measureText(next).width > width) {
        out.push(line);
        line = word;
      } else line = next;
    }
    if (line) out.push(line);
    if (out.length > max) {
      out.length = max;
      let last = out[max - 1] ?? "";
      while (last.length > 1 && g.measureText(`${last}…`).width > width) last = last.slice(0, -1);
      out[max - 1] = `${last.trimEnd()}…`;
    }
    return out;
  };
  /** The largest size up to `px` at which one line fits the width. */
  const fit = (str: string, px: number, width: number, o: { weight?: number } = {}) => {
    let sz = px;
    g.font = font(sz, o);
    while (sz > 20 && g.measureText(str).width > width) g.font = font((sz -= 4), o);
    return sz;
  };
  /** Lines of text as a block (line height 1.18 × size). */
  const lines = (str: string, px: number, x: number, width: number, o: { weight?: number; color?: string; max?: number } = {}): Block => {
    g.font = font(px, o);
    const ls = wrap(str, width, o.max);
    const lh = Math.round(px * 1.18);
    return {
      h: ls.length * lh,
      draw: (y) => {
        g.font = font(px, o);
        g.fillStyle = o.color ?? P.ink;
        ls.forEach((l, i) => g.fillText(l, x, y + i * lh + px * 0.92));
      },
    };
  };
  /** Blocks one under another, `gap` between them. */
  const stack = (bs: Block[], gap: number): Block => ({
    h: bs.reduce((a, b) => a + b.h, 0) + gap * Math.max(0, bs.length - 1),
    draw: (y) => {
      for (const b of bs) {
        b.draw(y);
        y += b.h + gap;
      }
    },
  });
  /** The picture's title: its letters a little closer, as the app's titles. */
  const title = (str: string, x: number, width: number, max: number): Block => {
    const close = <T,>(f: () => T): T => {
      g.letterSpacing = "-0.23px";
      const out = f();
      g.letterSpacing = "0px";
      return out;
    };
    const b = close(() => lines(str, 19, x, width, { weight: 600, max }));
    return { h: b.h, draw: (y) => close(() => b.draw(y)) };
  };
  /** The number the picture is about, in the accent. */
  const number = (str: string, x: number, width: number): Block => {
    const px = fit(str, 32, width, { weight: 600 });
    return { h: 37, draw: (y) => { g.font = font(px, { weight: 600 }); g.fillStyle = P.accent; g.fillText(str, x, y + 30); } };
  };
  /** Numbers in columns, each with its words under it. */
  const figures = (items: { value: string; label: string }[], x: number, width: number, cols: number): Block => {
    const gap = 12, w = (width - gap * (cols - 1)) / cols;
    const cells = items.map((it, i) => {
      const cx = x + (i % cols) * (w + gap);
      return stack([lines(it.value, 16, cx, w, { weight: 600, max: 1 }), lines(it.label, 13, cx, w, { color: P.muted, max: 2 })], 0);
    });
    const rows: Block[] = [];
    for (let i = 0; i < cells.length; i += cols) {
      const row = cells.slice(i, i + cols);
      rows.push({ h: Math.max(...row.map((c) => c.h)), draw: (y) => row.forEach((c) => c.draw(y)) });
    }
    return stack(rows, 8);
  };
  const card = (x: number, y: number, w: number, h: number, r: number) => {
    g.save();
    g.shadowColor = "rgba(60, 40, 20, 0.10)";
    g.shadowBlur = 28;
    g.shadowOffsetY = 8;
    g.fillStyle = "#FFFFFF";
    g.beginPath();
    g.roundRect(x, y, w, h, r);
    g.fill();
    g.restore();
  };
  /** A picture in a rounded white frame: a photo fills it, a pattern sits inside with a margin. */
  const framed = (p: Pic, x: number, y: number, box: number, r: number) => {
    card(x, y, box, box, r);
    g.save();
    g.beginPath();
    g.roundRect(x, y, box, box, r);
    g.clip();
    const inner = p.photo ? box : box * 0.86;
    const k = p.photo ? Math.max(inner / p.b.width, inner / p.b.height) : Math.min(inner / p.b.width, inner / p.b.height);
    const w = p.b.width * k, h = p.b.height * k;
    g.imageSmoothingEnabled = p.photo || k < 1;
    g.drawImage(p.b, x + (box - w) / 2, y + (box - h) / 2, w, h);
    g.restore();
  };
  /** The foot: the app's name, and the day over the address. Returns its top. */
  const foot = (pad: number): number => {
    const h = parts.date ? 32 : 16, y = H - pad - h;
    g.font = font(13, { weight: 600 });
    g.fillStyle = P.ink;
    g.fillText(tx.brand, pad, y + h - 4);
    g.font = font(13);
    g.fillStyle = P.muted;
    g.textAlign = "right";
    if (parts.date) g.fillText(tx.date, W - pad, y + 12);
    g.fillText(tx.footer, W - pad, y + h - 4);
    g.textAlign = "left";
    return y;
  };

  return { g, P, look, story, W, H, tx, parts, pictures, elapsed, dropped, n: tx.n, font, fit, lines, title, stack, number, figures, framed, foot };
}

export type Sheet = ReturnType<typeof createSheet>;
