/* My month in stitching, on a sheet (SPEC §15.76): its numbers and its calendar, a picture a day. */

import { dayProjects, daySlots } from "../../core/projects/dayPictures";
import type { Sheet } from "./sheet";
import type { Block, ShareDrawData } from "./types";

export function drawMonth(sheet: Sheet, d: Extract<ShareDrawData, { kind: "month" }>) {
  const { g, P, story, locale, M, CW, top, footY, tx, parts, pictures, dropped, n, font, fit, lines, stack, card, tiles } = sheet;
  const st = d.stats;
  const title = lines(tx.title, story ? 84 : 62, M, CW, { serif: true, max: 2 });
  title.draw(top);
  const from = top + title.h + (story ? 48 : 28), to = footY - (story ? 40 : 24), room = to - from;
  const { weekdays, cells } = tx.calendar!;
  const weeks = Math.ceil(cells.length / 7);
  const gap = story ? 12 : 8, wdPx = story ? 24 : 19, wdH = wdPx * 1.6;
  const cellW = (CW - gap * 6) / 7;
  const calH = (cellH: number) => wdH + weeks * cellH + (weeks - 1) * gap;
  const minCell = story ? cellW : Math.min(cellW, 84);
  // the numbers over the calendar: big on a story; one line on a square, so the calendar keeps its room
  const extras: Block[] = [];
  const facts: { value: string; label: string }[] = [];
  if (parts.days) facts.push({ value: n(st.daysStitched), label: tx.daysLabel(st.daysStitched) }, { value: n(st.longestStreak), label: tx.streakLabel(st.longestStreak) });
  if (parts.days && st.best) facts.push({ value: n(st.best.crosses), label: tx.bestLabel });
  if (story) {
    if (parts.crosses) {
      const num = n(st.crosses), px = fit(num, 200, CW, { serif: true });
      extras.push({ ...stack([{ h: px * 0.82, draw: (y) => { g.font = font(px, { serif: true }); g.fillStyle = P.accent; g.fillText(num, M - px * 0.04, y + px * 0.78); } }, lines(tx.crossesLabel, 36, M, CW, { color: P.muted })], 18), part: "crosses" });
    }
    if (facts.length) extras.push({ ...tiles(facts, M, CW), part: "days" });
  } else {
    const words = [...(parts.crosses ? [`${n(st.crosses)} ${tx.crossesWord(st.crosses)}`] : []), ...facts.map((x) => `${x.value} ${x.label}`)];
    if (words.length) extras.push({ ...lines(words.join(" · "), 28, M, CW, { color: P.muted, max: 1 }), part: parts.crosses ? "crosses" : "days" });
  }
  const minGap = story ? 44 : 24;
  const kept: Block[] = [];
  let used = 0;
  for (const b of extras) {
    if (used + b.h + minGap + (parts.calendar ? calH(minCell) : 0) <= room) {
      kept.push(b);
      used += b.h + minGap;
    } else if (b.part) dropped.push(b.part);
  }
  if (parts.calendar) {
    const cellH = Math.max(minCell, Math.min(cellW * 1.22, (room - used - wdH - (weeks - 1) * gap) / weeks));
    const byId = new Map(pictures.map((p) => [p.id, p]));
    const numPx = story ? 24 : 18, countPx = story ? 24 : 18, pad = story ? 10 : 7, r = story ? 18 : 12;
    kept.push({
      h: calH(cellH),
      draw: (y) => {
        g.font = font(wdPx, { weight: 600 });
        g.fillStyle = P.muted;
        g.textAlign = "center";
        weekdays.forEach((w, i) => g.fillText(w.toLocaleLowerCase(locale), M + i * (cellW + gap) + cellW / 2, y + wdPx));
        cells.forEach((day, i) => {
          if (!day) return;
          const x = M + (i % 7) * (cellW + gap), cy = y + wdH + Math.floor(i / 7) * (cellH + gap);
          const data = st.days.get(day);
          const on = !!data?.crosses;
          const future = day > tx.today;
          g.globalAlpha = future ? 0.4 : 1;
          if (on) card(x, cy, cellW, cellH, r);
          else {
            g.strokeStyle = P.line;
            g.lineWidth = 2;
            g.beginPath();
            g.roundRect(x + 1, cy + 1, cellW - 2, cellH - 2, r);
            g.stroke();
          }
          g.textAlign = "left";
          g.font = font(numPx, { weight: day === tx.today ? 700 : 500 });
          g.fillStyle = day === tx.today ? P.accent : on ? P.ink : P.muted;
          g.fillText(String(+day.slice(8)), x + pad, cy + pad + numPx * 0.85);
          if (data?.finished.length) {
            g.textAlign = "right";
            g.font = font(numPx * 0.85, { weight: 600 });
            g.fillStyle = P.accent;
            g.fillText("✓", x + cellW - pad, cy + pad + numPx * 0.85);
          }
          // the day's pictures (up to three, as on the page), between the date and the count; more as "+N"
          const { shown, more } = dayProjects(data);
          const top0 = cy + pad + numPx + 4, bottom = cy + cellH - pad - (on ? countPx * 1.2 : 0);
          const box = Math.min(cellW - 2 * pad, bottom - top0);
          if (shown.length && box > 12) {
            const bx = x + (cellW - box) / 2, by = top0 + (bottom - top0 - box) / 2;
            const rr = shown.length > 1 ? r / 3 : r / 2;
            daySlots(shown.length, 0.06).forEach(([fx, fy, fw, fh], i) => {
              const sx = bx + fx * box, sy = by + fy * box, sw = fw * box, sh = fh * box;
              const pic = byId.get(shown[i]!.id);
              g.save();
              g.beginPath();
              g.roundRect(sx, sy, sw, sh, rr);
              g.clip();
              if (shown.length > 1 || !pic) {
                g.fillStyle = P.paper;
                g.fillRect(sx, sy, sw, sh);
              }
              if (pic) {
                const k = pic.photo ? Math.max(sw / pic.b.width, sh / pic.b.height) : Math.min(sw / pic.b.width, sh / pic.b.height);
                const w = pic.b.width * k, h = pic.b.height * k;
                g.imageSmoothingEnabled = pic.photo || k < 1;
                g.drawImage(pic.b, sx + (sw - w) / 2, sy + (sh - h) / 2, w, h);
              }
              g.restore();
            });
            if (more > 0) {
              const label = `+${more}`, px = Math.max(11, Math.min(numPx * 0.8, box * 0.2));
              g.font = font(px, { weight: 700 });
              const lw = g.measureText(label).width + px * 0.8, lh = px * 1.4;
              g.fillStyle = P.ink;
              g.beginPath();
              const inset = Math.max(1, box * 0.03);
              g.roundRect(bx + box - lw - inset, by + box - lh - inset, lw, lh, lh / 2);
              g.fill();
              g.fillStyle = P.paper;
              g.textAlign = "center";
              g.fillText(label, bx + box - inset - lw / 2, by + box - inset - lh / 2 + px * 0.36);
            }
          }
          if (on) {
            g.textAlign = "center";
            // fit() leaves the font at the size that fits the cell
            fit(n(data!.crosses), countPx, cellW - 2 * pad, { weight: 700 });
            g.fillStyle = P.accent;
            g.fillText(n(data!.crosses), x + cellW / 2, cy + cellH - pad - countPx * 0.15, cellW - 2 * pad);
          }
          g.globalAlpha = 1;
        });
        g.textAlign = "left";
      },
    });
  }
  if (kept.length) {
    const total = kept.reduce((a, b) => a + b.h, 0);
    const between = kept.length > 1 ? Math.min(story ? 72 : 36, (room - total) / (kept.length - 1)) : 0;
    let y = from + (room - total - between * (kept.length - 1)) / 2;
    for (const b of kept) {
      b.draw(y);
      y += b.h + between;
    }
  }
}
