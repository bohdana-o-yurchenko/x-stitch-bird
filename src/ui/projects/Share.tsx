"use client";

import { useEffect, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import type { Project } from "@/core/projects/projects";
import type { MonthStats, YearStats } from "@/core/projects/stats";
import type { Library } from "@/editor/library";
import { projectPhotoUrl } from "@/editor/projects";
import type { PatternSummary } from "@/editor/types";
import { downloadFile } from "@/platform/files";
import { Modal, ui } from "../common/widgets";
import { today } from "@/core/projects/progress";
import { percent } from "./Progress";
import { dayProjects, daySlots, monthName, monthWeeks } from "./StatsMonth";
import s from "./projects.module.css";
import { AsyncView, ButtonGroup, Checkbox, Field, GroupItem, Skeleton, cx } from "../kit";

/*
 * Pictures to share (SPEC §15.76): *My year in stitching*, *My month in stitching* (its calendar, a picture a day) and a
 * project's progress (or *Finished!*), drawn on a canvas
 * in the app's colours, light — story-sized or square. Each line can be left out. Saved as PNG, or handed to the
 * phone's share sheet. Nothing is published; only what the picture shows leaves the app.
 *
 * The picture: a paper card with a faint aida weave and a running-stitch frame; the title at the top, the bird and the
 * app's name (and the day it was made) at the bottom, and between them the chosen parts, stacked and spaced evenly (a
 * part that doesn't fit is left out, so a square never crowds — its checkbox then says so). A part there's nothing for
 * yet (no forecast, no dates, too few days for a history) can't be ticked, and says why.
 */

const SIZES = { story: [1080, 1920], square: [1080, 1080] } as const;
type Size = keyof typeof SIZES;

export type ShareData =
  | { kind: "year"; stats: YearStats; year: number | null; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | { kind: "month"; stats: MonthStats; projects: Project[]; lib: Library; patterns: PatternSummary[] | null }
  | {
      kind: "project"; project: Project; picture: string | null; photo: boolean; done: number; total: number | null; share: number | null; forecast: string | null; days: number;
      /** The logged days, in order: crosses done by the end of each. */
      history: { day: string; total: number }[];
      /** The most crosses in one day. */
      best: number;
    };

type Parts = Record<string, boolean>;

/** The parts that can be shown, in their order, and those there's nothing for yet (with why). */
function partsOf(d: ShareData): { keys: string[]; missing: Record<string, string> } {
  if (d.kind === "year") {
    const months = d.stats.months.filter((m) => [...m.byProject.values()].some((v) => v > 0)).length;
    return { keys: ["crosses", "days", "pace", "months", "pictures", "colours", "date"], missing: { ...(months < 2 && { months: "shareNoMonths" }), ...(!d.stats.perDay && { pace: "shareNoPace" }), ...(!d.stats.colours.length && { colours: "shareNoColours" }), ...(!d.stats.finished.length && { pictures: "shareNoPictures" }) } };
  }
  if (d.kind === "month") return { keys: ["crosses", "days", "calendar", "date"], missing: { ...(!d.stats.daysStitched && { days: "shareNoPace" }) } };
  const done = d.project.status === "done";
  return {
    keys: done ? ["crosses", "dates", "history", "date"] : ["crosses", "forecast", "history", "date"],
    missing: { ...(done ? !d.days && { dates: "shareNoDates" } : !d.forecast && { forecast: "shareNoForecast" }), ...(d.history.length < 2 && { history: "shareNoHistory" }) },
  };
}
interface Pic {
  b: ImageBitmap;
  /** A photo fills its frame; a pattern's preview sits inside it, its cells sharp. */
  photo: boolean;
  /** Whose picture it is (the month's calendar finds a day's project by it). */
  id?: string;
}

/** Loads a picture for the canvas without tainting it (a data:, blob: or same-origin link; others are left out). */
async function bitmap(src: string | null): Promise<ImageBitmap | null> {
  if (!src) return null;
  try {
    const res = await fetch(src);
    return await createImageBitmap(await res.blob());
  } catch {
    // a picture that can't be read is left out of the share picture
    return null;
  }
}

/** The finished projects' pictures (at most eight): the kits' photos, or the patterns' previews. */
async function finishedPictures(d: Extract<ShareData, { kind: "year" }>): Promise<Pic[]> {
  const out: Pic[] = [];
  for (const p of d.stats.finished.slice(0, 8)) {
    const pattern = p.patternId ? d.patterns?.find((x) => x.id === p.patternId) : undefined;
    const photo = !!p.image;
    const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await d.lib.previewUrl(pattern) : null;
    const b = await bitmap(src);
    if (b) out.push({ b, photo });
  }
  return out;
}

/** A project's picture: the kit's photo, or the pattern's preview. */
async function pictureOf(p: Project, lib: Library, patterns: PatternSummary[] | null): Promise<Pic | null> {
  const pattern = p.patternId ? patterns?.find((x) => x.id === p.patternId) : undefined;
  const src = p.image ? await projectPhotoUrl(p.image) : pattern ? await lib.previewUrl(pattern) : null;
  const b = await bitmap(src);
  return b ? { b, photo: !!p.image, id: p.id } : null;
}

/** The month's projects' pictures (each day shows its first): those stitched most, and the finished. */
async function monthPictures(d: Extract<ShareData, { kind: "month" }>): Promise<Pic[]> {
  const ids = new Set<string>();
  const list = [...d.stats.projects.map((x) => x.project), ...d.stats.finished].filter((p) => !ids.has(p.id) && ids.add(p.id)).slice(0, 24);
  return (await Promise.all(list.map((p) => pictureOf(p, d.lib, d.patterns)))).filter((x): x is Pic => !!x);
}

/** The picture's colours: the theme's own when it's a light one, else the default light ones. */
function palette() {
  const fallback = { paper: "#f4efe6", ink: "#2b2620", muted: "#7a7064", line: "#e2d9ca", accent: "#b5452f" };
  const theme = document.documentElement.dataset.theme;
  if (theme === "dark" || theme === "black") return fallback;
  const st = getComputedStyle(document.documentElement);
  const v = (name: string, d: string) => st.getPropertyValue(name).trim() || d;
  return { paper: v("--bg", fallback.paper), ink: v("--ink", fallback.ink), muted: v("--muted", fallback.muted), line: v("--line", fallback.line), accent: v("--accent", fallback.accent) };
}

function fonts() {
  const style = getComputedStyle(document.body);
  return { sans: style.fontFamily || "system-ui, sans-serif", serif: style.getPropertyValue("--font-serif").trim() || "Georgia, serif" };
}

/** The app's bird (src/app/icon.svg), `size` px square, its top left at x, y. */
function bird(g: CanvasRenderingContext2D, x: number, y: number, size: number) {
  g.save();
  g.translate(x, y);
  g.scale(size / 512, size / 512);
  g.fillStyle = "#1F3F7A";
  g.fill(new Path2D("M370 250 C420 262 470 284 504 312 C470 330 420 336 376 334 Z"));
  g.fillStyle = "#1F2A44";
  g.fill(new Path2D("M62 196 L12 218 L66 234 Z"));
  g.save();
  g.beginPath();
  g.arc(232, 268, 180, 0, Math.PI * 2);
  g.clip();
  g.fillStyle = "#2F5BA8";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#FFC21A";
  g.beginPath();
  g.ellipse(200, 372, 200, 150, 0, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1F3F7A";
  g.beginPath();
  g.ellipse(350, 300, 120, 72, (50 * Math.PI) / 180, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#1F2A44";
  g.beginPath();
  g.arc(176, 146, 128, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.ellipse(176, 222, 54, 32, 0, 0, Math.PI * 2);
  g.fill();
  g.restore();
  g.fillStyle = "#FFFFFF";
  g.beginPath();
  g.arc(138, 168, 14, 0, Math.PI * 2);
  g.fill();
  g.restore();
}

/** A part of the picture: its height at a width, and how to draw it from a top. */
interface Block {
  h: number;
  draw: (y: number) => void;
  /** The part it shows (to tell the dialog when it's left out). */
  part?: string;
  /** A smaller version, when this one doesn't fit (one row of pictures instead of two). */
  alt?: Block;
}

interface Texts {
  title: string;
  crossesLabel: string;
  finishedLabel: (n: number) => string;
  daysLabel: (n: number) => string;
  streakLabel: (n: number) => string;
  paceLabel: string;
  picturesLabel: string;
  coloursLabel: string;
  inProgress: string;
  finishedTitle: string;
  crossesWord: (n: number) => string;
  daysTakenLabel: (n: number) => string;
  doneOf: string;
  forecast: string | null;
  monthsLabel: string;
  soFar: string;
  howItWent: string;
  historyLine: string;
  date: string;
  /** "Jan" … for a month "2026-01". */
  month: (m: string) => string;
  bestLabel: string;
  /** Today, "YYYY-MM-DD": the month's days after it are faint. */
  today: string;
  /** A day "2026-03-14", short (with its year when asked). */
  day: (d: string, year?: boolean) => string;
  brand: string;
  footer: string;
}

/** Draws the picture; returns the parts that were asked for but left out for want of room. */
function draw(c: HTMLCanvasElement, size: Size, d: ShareData, parts: Parts, pictures: Pic[], tx: Texts, locale: string): string[] {
  const dropped: string[] = [];
  const [W, H] = SIZES[size];
  const story = size === "story";
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const f = fonts(), P = palette();
  const n = (v: number) => v.toLocaleString(locale);
  const M = story ? 96 : 80;
  g.textBaseline = "alphabetic";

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

  /** A white card with a chart in it and a row of small words under the chart. */
  const chartCard = (x: number, width: number, plotH: number, plot: (x: number, y: number, w: number, h: number) => void, ticks: { at: number; text: string; align?: CanvasTextAlign }[]): Block => {
    const pad = story ? 32 : 24, tickPx = story ? 22 : 18;
    const h = pad * 2 + plotH + 12 + tickPx * 1.2;
    return {
      h,
      draw: (y) => {
        card(x, y, width, h, story ? 28 : 22);
        const px0 = x + pad, pw = width - 2 * pad;
        plot(px0, y + pad, pw, plotH);
        g.font = font(tickPx);
        g.fillStyle = P.muted;
        for (const tk of ticks) {
          g.textAlign = tk.align ?? "center";
          g.fillText(tk.text, px0 + tk.at * pw, y + pad + plotH + 12 + tickPx * 0.92);
        }
        g.textAlign = "left";
      },
    };
  };
  /** Crosses done over the days: a line from the first day to the last, the area under it tinted. */
  const growth = (pts: { day: string; total: number }[], target: number | null, x: number, width: number, plotH: number): Block => {
    const t0 = Date.parse(pts[0]!.day), t1 = Math.max(t0 + 1, Date.parse(pts[pts.length - 1]!.day));
    const top = Math.max(target ?? 0, ...pts.map((p) => p.total), 1);
    const labPx = story ? 22 : 18, valPx = story ? 30 : 24;
    // the values on the left: none, half, all (the goal, when there is one)
    const levels = [0, top / 2, top].map((v) => ({ v, text: n(Math.round(v)) }));
    g.font = font(labPx);
    const gutter = Math.max(...levels.map((l) => g.measureText(l.text).width)) + 16;
    // the dates under it: first, last and evenly between (as many as there are days to tell apart)
    const span = Math.round((t1 - t0) / 86_400_000);
    const k = Math.min(story ? 5 : 4, span + 1);
    const years = pts[0]!.day.slice(0, 4) !== pts[pts.length - 1]!.day.slice(0, 4);
    const dates = Array.from({ length: k }, (_, i) => (k === 1 ? 0 : i / (k - 1)));
    const headroom = valPx + 18;
    return {
      h: headroom + plotH + 14 + labPx * 1.2 + 10,
      draw: (y) => {
        const px = x + gutter, pw = width - gutter, py = y + headroom, ph = plotH;
        const at = (p: { day: string; total: number }) => [px + ((Date.parse(p.day) - t0) / (t1 - t0)) * pw, py + ph - (p.total / top) * ph] as const;
        g.font = font(labPx);
        g.textAlign = "right";
        for (const l of levels) {
          const ly = py + ph - (l.v / top) * ph;
          g.save();
          g.strokeStyle = P.line;
          g.lineWidth = 2;
          if (l.v && target) g.setLineDash(l.v === top ? [8, 8] : [2, 8]);
          else if (l.v) g.setLineDash([2, 8]);
          g.beginPath();
          g.moveTo(px, ly);
          g.lineTo(px + pw, ly);
          g.stroke();
          g.restore();
          g.fillStyle = P.muted;
          g.fillText(l.text, px - 16, ly + labPx * 0.35);
        }
        // the dates, a small tick over each
        dates.forEach((f, i) => {
          const dx = px + f * pw, day = new Date(t0 + f * (t1 - t0)).toISOString().slice(0, 10);
          g.strokeStyle = P.line;
          g.lineWidth = 2;
          g.beginPath();
          g.moveTo(dx, py + ph);
          g.lineTo(dx, py + ph + 8);
          g.stroke();
          g.fillStyle = P.muted;
          g.textAlign = i === 0 ? "left" : i === dates.length - 1 ? "right" : "center";
          g.fillText(tx.day(day, years && (i === 0 || i === dates.length - 1)), dx, py + ph + 14 + labPx * 0.92);
        });
        g.textAlign = "left";
        const line = new Path2D();
        pts.forEach((p, i) => {
          const [xx, yy] = at(p);
          if (i) line.lineTo(xx, yy);
          else line.moveTo(xx, yy);
        });
        const area = new Path2D(line);
        area.lineTo(at(pts[pts.length - 1]!)[0], py + ph);
        area.lineTo(at(pts[0]!)[0], py + ph);
        area.closePath();
        g.save();
        g.globalAlpha = 0.14;
        g.fillStyle = P.accent;
        g.fill(area);
        g.restore();
        g.strokeStyle = P.accent;
        g.lineWidth = story ? 6 : 5;
        g.lineJoin = g.lineCap = "round";
        g.stroke(line);
        // where it is now: a ringed dot, its number over it
        const last = pts[pts.length - 1]!, [ex, ey] = at(last);
        g.fillStyle = P.paper;
        g.beginPath();
        g.arc(ex, ey, story ? 11 : 9, 0, Math.PI * 2);
        g.fill();
        g.stroke();
        g.font = font(valPx, { weight: 600 });
        g.fillStyle = P.ink;
        const label = n(last.total), lw = g.measureText(label).width;
        g.textAlign = ex + lw / 2 > px + pw ? "right" : ex - lw / 2 < px ? "left" : "center";
        g.fillText(label, g.textAlign === "right" ? Math.min(ex + 11, x + width) : ex, ey - (story ? 24 : 20));
        g.textAlign = "left";
      },
    };
  };
  /** Crosses by month: a bar each, the best one in the accent, the others lighter. */
  const monthBars = (rows: { month: string; n: number }[], x: number, width: number, plotH: number): Block => {
    const top = Math.max(1, ...rows.map((r) => r.n));
    const step = 1 / rows.length;
    const every = rows.length > 16 ? 3 : rows.length > 12 ? 2 : 1;
    return chartCard(x, width, plotH, (px, py, pw, ph) => {
      const slot = pw / rows.length, bw = slot * 0.62;
      g.strokeStyle = P.line;
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(px, py + ph);
      g.lineTo(px + pw, py + ph);
      g.stroke();
      rows.forEach((r, i) => {
        if (!r.n) return;
        const h = Math.max(6, (r.n / top) * ph);
        g.fillStyle = P.accent;
        g.globalAlpha = r.n === top ? 1 : 0.45;
        g.beginPath();
        g.roundRect(px + i * slot + (slot - bw) / 2, py + ph - h, bw, h, [Math.min(8, bw / 2), Math.min(8, bw / 2), 0, 0]);
        g.fill();
        g.globalAlpha = 1;
      });
    }, rows.flatMap((r, i) => (i % every ? [] : [{ at: (i + 0.5) * step, text: tx.month(r.month) }])));
  };

  // the title at the top, the bird and the app's name at the bottom
  const top = M + (story ? 40 : 12);
  const footH = story ? 64 : 52;
  const footY = H - M - footH + (story ? 0 : 6);
  const brand = () => {
    bird(g, M, footY, footH);
    g.font = font(story ? 38 : 32, { serif: true });
    g.fillStyle = P.ink;
    g.fillText(tx.brand, M + footH + 18, footY + footH * 0.66);
    g.textAlign = "right";
    if (parts.date) {
      // the day it was made, over the address
      g.font = font(story ? 26 : 22, { weight: 600 });
      g.fillStyle = P.ink;
      g.fillText(tx.date, W - M, footY + footH * 0.42);
      g.font = font(story ? 24 : 20);
      g.fillStyle = P.muted;
      g.fillText(tx.footer, W - M, footY + footH * 0.42 + (story ? 34 : 28));
    } else {
      g.font = font(story ? 26 : 22);
      g.fillStyle = P.muted;
      g.fillText(tx.footer, W - M, footY + footH * 0.66);
    }
    g.textAlign = "left";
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

  const CW = W - 2 * M;
  if (d.kind === "year") {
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
  } else if (d.kind === "month") {
    const st = d.stats;
    const title = lines(tx.title, story ? 84 : 62, M, CW, { serif: true, max: 2 });
    title.draw(top);
    const from = top + title.h + (story ? 48 : 28), to = footY - (story ? 40 : 24), room = to - from;
    const { weekdays, cells } = monthWeeks(st.month, locale);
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
  } else {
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
        const pc = percent(p.share, locale), px = fit(pc, story ? 170 : side ? (showHistory ? 88 : 110) : 140, tw, { serif: true });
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
  brand();
  return dropped;
}

export function ShareDialog(props: ShareData & { onClose: () => void }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  const [size, setSize] = useState<Size>("story");
  const { keys, missing } = partsOf(props);
  // everything on at first; what there's nothing for stays off (and can't be ticked)
  const [asked, setParts] = useState<Parts>(() => Object.fromEntries(keys.map((k) => [k, true])));
  const parts: Parts = Object.fromEntries(keys.map((k) => [k, !!asked[k] && !missing[k]]));
  const partsKey = JSON.stringify(parts);
  /** Parts asked for that didn't fit this size. */
  const [dropped, setDropped] = useState<string[]>([]);
  const [pictures, setPictures] = useState<Pic[] | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [canShare, setCanShare] = useState(false);
  // the pictures (and the fonts), once
  useEffect(() => {
    let live = true;
    const load = props.kind === "year" ? finishedPictures(props) : props.kind === "month" ? monthPictures(props) : bitmap(props.picture).then((b) => (b ? [{ b, photo: props.photo }] : []));
    void Promise.all([load, document.fonts?.ready]).then(([list]) => live && setPictures(list));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const c = canvas.current;
    if (!c || !pictures) return;
    const n = (v: number) => v.toLocaleString(locale);
    const tx: Texts = {
      title: props.kind === "year" ? (props.year === null ? t("shareAllTitle") : t("shareYearTitle", { year: props.year }))
        : props.kind === "month" ? t("shareMonthTitle", { month: `${monthName(props.stats.month, locale)} ${props.stats.month.slice(0, 4)}` }) : "",
      crossesLabel: t("shareCrosses"),
      finishedLabel: (k) => t("shareStatFinished", { n: k }),
      daysLabel: (k) => t("shareStatDays", { n: k }),
      streakLabel: (k) => t("shareStatStreak", { n: k }),
      paceLabel: t("shareStatPace"),
      picturesLabel: t("sharePicturesLabel"),
      coloursLabel: t("shareColoursLabel"),
      inProgress: t("shareInProgress"),
      finishedTitle: t("shareFinishedTitle"),
      crossesWord: (k) => t("shareStatCrosses", { n: k }),
      daysTakenLabel: (k) => t("shareStatDaysTaken", { n: k }),
      doneOf: props.kind === "project" ? (props.total ? t("shareDoneOf", { done: n(props.done), total: n(props.total) }) : t("shareDone", { done: n(props.done) })) : "",
      forecast: props.kind === "project" && props.forecast ? t("shareForecast", { date: new Date(`${props.forecast}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }) }) : null,
      monthsLabel: t("shareMonthsLabel"),
      soFar: t("shareSoFar"),
      howItWent: t("shareHowItWent"),
      historyLine: props.kind === "project" ? t("shareHistoryLine", { days: props.history.length, best: n(props.best) }) : "",
      date: new Date().toLocaleDateString(locale, { day: "numeric", month: "long", year: "numeric" }),
      month: (m) => new Date(`${m}-15T12:00:00Z`).toLocaleDateString(locale, { month: "short" }).replace(/\.$/, ""),
      day: (d, year) => new Date(`${d}T12:00:00Z`).toLocaleDateString(locale, { day: "numeric", month: "short", ...(year && { year: "numeric" }) }),
      bestLabel: t("shareStatBest"),
      today: today(),
      brand: t("shareBrand"),
      footer: t("shareFooter"),
    };
    const out = draw(c, size, props, JSON.parse(partsKey) as Parts, pictures, tx, locale);
    setDropped((was) => (was.join() === out.join() ? was : out));
  }, [size, partsKey, pictures, props, t, locale]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  const name = props.kind === "year" ? (props.year === null ? t("shareFileAll") : t("shareFileYear", { year: props.year })) : props.kind === "month" ? t("shareFileMonth", { month: props.stats.month }) : props.project.name;
  const blob = () => new Promise<Blob | null>((done) => canvas.current?.toBlob(done, "image/png"));
  const save = async () => {
    const b = await blob();
    if (b) downloadFile(`${name}.png`, b);
    return false;
  };
  const share = async () => {
    const b = await blob();
    if (!b) return false;
    const file = new File([b], `${name}.png`, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) await navigator.share({ files: [file] }).catch(() => {});
    else downloadFile(`${name}.png`, b);
    return false;
  };
  return (
    <Modal title={t("shareTitle")} wide onClose={props.onClose} buttons={[{ label: t("close") }, ...(canShare ? [{ label: t("shareButton"), onClick: share }] : []), { label: t("saveImage"), primary: true, onClick: save }]}>
      <div className={s.shareBox} data-testid="share-dialog">
        {/* the picture on a fixed stage: switching the shape doesn't move anything around it */}
        <div className={s.shareStage}>
          <AsyncView data={pictures} skeleton={<Skeleton className={cx(s.shareWait, size === "square" && s.shareWaitSquare)} />}>{() => <canvas ref={canvas} className={s.shareCanvas} />}</AsyncView>
        </div>
        <div className={s.shareSide}>
          <Field label={t("shareSize")} size="md" group>
            {() => (
              <ButtonGroup look="card" label={t("shareSize")} className={s.shareSizes}>
                {(Object.keys(SIZES) as Size[]).map((x) => (
                  <GroupItem key={x} on={size === x} onClick={() => setSize(x)} testId={`share-size-${x}`}>
                    <span className={s.shareSizeOpt}>
                      <span className={cx(s.shareGlyph, x === "square" && s.shareGlyphSquare)} aria-hidden="true" />
                      <span>{t(`shareSize_${x}`)}</span>
                      <small>{x === "story" ? "9 : 16" : "1 : 1"}</small>
                    </span>
                  </GroupItem>
                ))}
              </ButtonGroup>
            )}
          </Field>
          <Field label={t("shareShow")} size="md" group>
            {() => (
              <div className={s.shareParts}>
                {keys.map((k) => (
                  <Checkbox onChange={(v) => setParts({ ...asked, [k]: v })} checked={parts[k]!} disabled={!!missing[k]} hint={missing[k] ? t(missing[k]) : undefined} key={k} testId={`share-part-${k}`}>
                    {t(`sharePart_${k}`)}
                    {/* asked for, but no room in this shape: said on the same line, so nothing moves */}
                    {dropped.includes(k) && <span className={s.shareNoRoom}> · {t("shareNoRoom")}</span>}
                  </Checkbox>
                ))}
              </div>
            )}
          </Field>
          <p className={ui.hint}>{t("shareHint")}</p>
        </div>
      </div>
    </Modal>
  );
}
