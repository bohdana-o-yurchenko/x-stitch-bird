/* My month in stitching, on a sheet (SPEC §15.76): its numbers and its calendar — over it in a story, beside it in a square. */

import { dayTiles } from "../../core/projects/dayPictures";
import { ease, FILL, type Sheet } from "./sheet";
import type { Block, Pic, ShareDrawData } from "./types";

type MonthData = Extract<ShareDrawData, { kind: "month" }>;

/** The calendar: a line of small words, what stands between it and a day's pictures, between the weeks, between the days. */
const LINE = 11, NEAR = 1, ROW_GAP = 6, COL_GAP = 4, SMALL = 10;
/** A day's pictures are this high at least. */
const PICS_MIN = 12;

const crossDays = (d: MonthData) => [...d.stats.days.values()].filter((x) => x.crosses > 0).map((x) => x.day).sort();

/** When its last day has come, ms. */
export const monthEnd = (d: MonthData) => Math.max(0, crossDays(d).length - 1) * FILL.dayStep + FILL.day;

export function drawMonth(sheet: Sheet, d: MonthData) {
  const { story, W, tx, parts, dropped, n, lines, title, number, figures, foot } = sheet;
  const st = d.stats, pad = story ? 20 : 28;
  const footY = foot(pad), CW = W - 2 * pad;
  const beside = !story && parts.calendar;
  const calW = story ? CW : 196, wordsW = beside ? CW - calW - 16 : CW;

  const facts: { value: string; label: string }[] = [];
  if (parts.days) facts.push({ value: n(st.daysStitched), label: tx.daysLabel(st.daysStitched) }, { value: n(st.longestStreak), label: tx.streakLabel(st.longestStreak) });
  if (parts.days && st.best) facts.push({ value: n(st.best.crosses), label: tx.bestLabel });

  const gap = story ? 6 : 16;
  let y = pad;
  const put = (b: Block, part: string | null, bottom: number) => {
    const at = y === pad ? y : y + gap;
    if (part && at + b.h > bottom) return void dropped.push(part);
    b.draw(at);
    y = at + b.h;
  };
  const room = footY - (story ? 6 : 12);
  // over the calendar the numbers leave it its room
  const upTo = story && parts.calendar ? room - gap - calendar(sheet, d, pad, calW, 0).h : room;
  put(title(tx.title, pad, wordsW, 3), null, upTo);
  if (parts.crosses) put({ h: 52, draw: (at) => { number(n(st.crosses), pad, wordsW).draw(at); lines(tx.crossesLabel, 13, pad, wordsW).draw(at + 37); } }, "crosses", upTo);
  if (facts.length) put(figures(facts, pad, wordsW, beside ? 1 : 3), "days", upTo);
  if (!parts.calendar) return;
  const top = story ? y + gap : pad - 4;
  calendar(sheet, d, story ? pad : W - pad - calW, calW, room - top).draw(top);
}

/** The month's days in their places: the number, the pictures, the crosses. A week is as high as what is in it; the pictures give way to `room`. */
function calendar(sheet: Sheet, d: MonthData, x0: number, width: number, room: number): Block {
  const { g, P, font, tx, pictures, elapsed, n } = sheet;
  const { weekdays, cells } = tx.calendar!;
  const col = (width - COL_GAP * 6) / 7;
  const days = cells.map((day, i) => ({ day, i, data: day ? d.stats.days.get(day) : undefined, ...dayTiles(day ? d.stats.days.get(day) : undefined) }));
  const weeks = Array.from({ length: Math.ceil(cells.length / 7) }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const full = weeks.map((w) => w.some((c) => c.shown.length || c.data?.crosses));
  const fixed = LINE + weeks.length * (LINE + ROW_GAP) + full.filter(Boolean).length * (LINE + 2 * NEAR);
  const picH = Math.max(PICS_MIN, Math.min((col * 3) / 5, (room - fixed) / Math.max(1, full.filter(Boolean).length)));
  const byId = new Map(pictures.map((p) => [p.id, p]));
  const order = new Map(crossDays(d).map((day, i) => [day, i]));

  return {
    h: fixed + full.filter(Boolean).length * picH,
    draw: (top) => {
      g.font = font(SMALL);
      g.fillStyle = P.muted;
      weekdays.forEach((w, i) => g.fillText(w.toLowerCase(), x0 + i * (col + COL_GAP), top + 9));
      let y = top + LINE;
      weeks.forEach((week, w) => {
        y += ROW_GAP;
        for (const c of week) if (c.day) drawDay(c.day, c, x0 + (c.i % 7) * (col + COL_GAP), y);
        y += LINE + (full[w] ? 2 * NEAR + picH + LINE : 0);
      });
    },
  };

  function drawDay(day: string, { data, shown, more }: (typeof days)[number], x: number, y: number) {
    const on = !!data?.crosses, now = day === tx.today;
    g.globalAlpha = day > tx.today ? 0.4 : 1;
    const num = String(+day.slice(8));
    g.font = font(SMALL, { weight: now ? 600 : 400 });
    g.fillStyle = now ? P.accent : on || shown.length ? P.ink : P.muted;
    g.fillText(num, x, y + 9);
    if (data?.finished.length) {
      const at = x + g.measureText(num).width + 3;
      g.font = font(SMALL, { weight: 600 });
      g.fillStyle = P.accent;
      g.fillText("✓", at, y + 9);
    }
    // a day with crosses comes in its turn; a finish without any is there from the start
    const q = on ? ease((elapsed - order.get(day)! * FILL.dayStep) / FILL.day) : 1;
    if (q > 0) {
      const alpha = g.globalAlpha;
      if (shown.length) coming(q, alpha, x + col / 2, y + LINE + NEAR + picH / 2, () => tiles(shown.map((p) => byId.get(p.id)), more, x, y + LINE + NEAR, alpha * q));
      if (on) {
        const words = n(data.crosses);
        g.font = font(SMALL, { weight: 600 });
        // a long number gets smaller, never up to the next day's
        const wide = g.measureText(words).width, px = Math.min(SMALL, (SMALL * (col - 1)) / wide);
        const at = y + LINE + 2 * NEAR + picH;
        coming(q, alpha, x + col / 2, at + LINE / 2, () => { g.font = font(px, { weight: 600 }); g.fillStyle = P.accent; g.fillText(words, x, at + 9); });
      }
    }
    g.globalAlpha = 1;
  }

  /** Drawn `q` of the way in: from .8 of its size, about its middle. */
  function coming(q: number, alpha: number, cx: number, cy: number, draw: () => void) {
    g.save();
    g.globalAlpha = alpha * q;
    if (q < 1) {
      const k = 0.8 + 0.2 * q;
      g.translate(cx, cy);
      g.scale(k, k);
      g.translate(-cx, -cy);
    }
    draw();
    g.restore();
  }

  /** A day's pictures in one rounded place: one, two halves, or four with "+N" in the last (dayTiles). */
  function tiles(pics: (Pic | undefined)[], more: number, x: number, y: number, alpha: number) {
    const places = pics.length + (more ? 1 : 0), cols = places > 1 ? 2 : 1, rows = places > 2 ? 2 : 1;
    const w = (col - (cols - 1)) / cols, h = (picH - (rows - 1)) / rows;
    g.beginPath();
    g.roundRect(x, y, col, picH, 5);
    g.save();
    g.clip();
    // what has no picture, and what is between them
    g.globalAlpha = alpha * 0.08;
    g.fillStyle = P.ink;
    g.fillRect(x, y, col, picH);
    g.globalAlpha = alpha;
    pics.forEach((p, i) => {
      if (!p) return;
      const px = x + (i % cols) * (w + 1), py = y + Math.floor(i / cols) * (h + 1);
      const k = Math.max(w / p.b.width, h / p.b.height), sw = w / k, sh = h / k;
      g.imageSmoothingEnabled = p.photo || k < 1;
      g.drawImage(p.b, (p.b.width - sw) / 2, (p.b.height - sh) / 2, sw, sh, px, py, w, h);
    });
    if (more) {
      g.font = font(Math.min(8, h), { weight: 600 });
      g.fillStyle = P.ink;
      g.textAlign = "center";
      g.fillText(`+${more}`, x + w + 1 + w / 2, y + h + 1 + h / 2 + 2.8, w);
      g.textAlign = "left";
    }
    g.restore();
  }
}
