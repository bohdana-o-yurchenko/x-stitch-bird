/* The sheet a picture to share is drawn on (SPEC §15.76): words, cards, pictures, and how the parts are stacked. */

import type { Block, Pic, ShareColours, ShareFonts, ShareParts, ShareTexts } from "./types";

export interface SheetInput {
  g: CanvasRenderingContext2D;
  P: ShareColours;
  f: ShareFonts;
  story: boolean;
  locale: string;
  W: number;
  H: number;
  tx: ShareTexts;
  parts: ShareParts;
  pictures: Pic[];
}

export function createSheet({ g, P, f, story, locale, W, H, tx, parts, pictures }: SheetInput) {
  /** The parts asked for but left out for want of room. */
  const dropped: string[] = [];
  const n = tx.n;
  const M = story ? 96 : 80;
  const CW = W - 2 * M;
  // the title at the top, the bird and the app's name at the bottom
  const top = M + (story ? 40 : 12);
  const footH = story ? 64 : 52;
  const footY = H - M - footH + (story ? 0 : 6);
  g.textBaseline = "alphabetic";

  const font = (px: number, o: { serif?: boolean; weight?: number } = {}) => `${o.weight ?? 400} ${px}px ${o.serif ? f.serif : f.sans}`;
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
  const fit = (str: string, px: number, width: number, o: { serif?: boolean; weight?: number } = {}) => {
    let sz = px;
    g.font = font(sz, o);
    while (sz > 20 && g.measureText(str).width > width) g.font = font((sz -= 4), o);
    return sz;
  };
  /** Lines of text as a block (line height 1.18 × size). */
  const lines = (str: string, px: number, x: number, width: number, o: { serif?: boolean; weight?: number; color?: string; max?: number; align?: CanvasTextAlign; spacing?: number } = {}): Block => {
    g.font = font(px, o);
    const ls = wrap(str, width, o.max);
    const lh = Math.round(px * 1.18);
    return {
      h: ls.length * lh,
      draw: (y) => {
        g.font = font(px, o);
        g.fillStyle = o.color ?? P.ink;
        g.textAlign = o.align ?? "left";
        if (o.spacing) g.letterSpacing = `${o.spacing}px`;
        const ax = o.align === "center" ? x + width / 2 : x;
        ls.forEach((l, i) => g.fillText(l, ax, y + i * lh + px * 0.92));
        g.letterSpacing = "0px";
        g.textAlign = "left";
      },
    };
  };
  /** A small spaced-out heading over a part. */
  const eyebrow = (str: string, x: number, width: number, color = P.muted) => lines(str.toLocaleUpperCase(locale), story ? 28 : 24, x, width, { color, weight: 600, spacing: 3, max: 1 });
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
  /** Numbers on white cards, side by side, each with its words under it. */
  const tiles = (items: { value: string; label: string }[], x: number, width: number): Block => {
    const gap = story ? 24 : 18, k = items.length, w = (width - gap * (k - 1)) / k;
    const pad = story ? 28 : 22, numPx = Math.min(story ? 76 : 58, ...items.map((it) => fit(it.value, story ? 76 : 58, w - 2 * pad, { serif: true })));
    const labPx = story ? 28 : 22;
    const labs = items.map((it) => lines(it.label, labPx, 0, w - 2 * pad, { color: P.muted, max: 2 }));
    const h = pad * 2 + numPx * 1.1 + 10 + Math.max(...labs.map((l) => l.h));
    return {
      h,
      draw: (y) => {
        items.forEach((it, i) => {
          const cx0 = x + i * (w + gap);
          card(cx0, y, w, h, story ? 28 : 22);
          g.font = font(numPx, { serif: true });
          g.fillStyle = P.ink;
          g.fillText(it.value, cx0 + pad, y + pad + numPx * 0.92);
          g.save();
          g.translate(cx0 + pad, 0);
          labs[i]?.draw(y + pad + numPx * 1.1 + 10);
          g.restore();
        });
      },
    };
  };
  /** The share as a bar: a rounded track, filled to the share. */
  const bar = (share: number, x: number, width: number): Block => {
    const h = story ? 22 : 18;
    return {
      h,
      draw: (y) => {
        g.fillStyle = P.line;
        g.beginPath();
        g.roundRect(x, y, width, h, h / 2);
        g.fill();
        g.fillStyle = P.accent;
        g.beginPath();
        g.roundRect(x, y, Math.max(h, width * Math.min(1, share)), h, h / 2);
        g.fill();
      },
    };
  };

  /** Between the title and the bird: the blocks that fit (in order), spaced evenly, the stack centred. */
  const middle = (from: number, to: number, bs: Block[], x?: { minGap: number; maxGap: number }) => {
    const minGap = x?.minGap ?? (story ? 48 : 32), maxGap = x?.maxGap ?? (story ? 120 : 64);
    const room = to - from;
    /** The blocks that fit, in order, and the parts left out. */
    const pack = (list: Block[]) => {
      const kept: Block[] = [], out: string[] = [];
      let used = 0;
      for (const b of list) {
        if (used + b.h + (kept.length ? minGap : 0) <= room) {
          used += b.h + (kept.length ? minGap : 0);
          kept.push(b);
        } else if (b.part) out.push(b.part);
      }
      return { kept, out };
    };
    // the big versions when everything fits; else the smaller ones, if that leaves less out
    let { kept, out } = pack(bs);
    if (out.length && bs.some((b) => b.alt)) {
      const small = pack(bs.map((b) => (b.alt ? { ...b.alt, part: b.part } : b)));
      if (small.out.length < out.length) ({ kept, out } = small);
    }
    dropped.push(...out);
    if (!kept.length) return;
    const total = kept.reduce((a, b) => a + b.h, 0);
    const gap = kept.length > 1 ? Math.min(maxGap, (room - total) / (kept.length - 1)) : 0;
    let y = from + (room - total - gap * (kept.length - 1)) / 2;
    for (const b of kept) {
      b.draw(y);
      y += b.h + gap;
    }
  };

  return { g, P, story, locale, W, H, M, CW, top, footH, footY, tx, parts, pictures, dropped, n, font, fit, lines, eyebrow, stack, card, framed, tiles, bar, middle };
}

export type Sheet = ReturnType<typeof createSheet>;

/** The paper, with a faint aida weave and a running stitch around it. */
export function drawPaper(g: CanvasRenderingContext2D, P: ShareColours, W: number, H: number) {
  // the paper, with a faint aida weave …
  g.fillStyle = P.paper;
  g.fillRect(0, 0, W, H);
  const tile = document.createElement("canvas");
  tile.width = tile.height = 14;
  const tg = tile.getContext("2d")!;
  tg.fillStyle = P.ink;
  tg.globalAlpha = 0.05;
  tg.beginPath();
  tg.arc(1.5, 1.5, 1.5, 0, Math.PI * 2);
  tg.fill();
  const weave = g.createPattern(tile, "repeat");
  if (weave) {
    g.fillStyle = weave;
    g.fillRect(0, 0, W, H);
  }
  // … and a running stitch around it
  g.save();
  g.strokeStyle = P.accent;
  g.globalAlpha = 0.4;
  g.lineWidth = 4;
  g.lineCap = "round";
  g.setLineDash([16, 14]);
  g.beginPath();
  g.roundRect(36, 36, W - 72, H - 72, 28);
  g.stroke();
  g.restore();
}
