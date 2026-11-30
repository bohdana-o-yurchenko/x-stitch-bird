import { computeUsage } from "../../calculator/usage";
import type { Translate } from "../../labels/keyLabel";
import type { Pattern, SpecialLine } from "../../pattern/types";
import { specialDef } from "../../specials/specials";
import { isBuiltInSpecial } from "../../specials/specials";
import type { PageBox } from "./pdfLayout";
import { textWidth, type PdfPage } from "./pdfWriter";

/*
 * The "How to stitch" page of the PDF to print (SPEC §15.58, §15.66): every kind of stitch the pattern has — cross,
 * half cross, the partial stitches, backstitch, French knot, beads, floss + bead, each special stitch — drawn in steps,
 * one to five: in each, what earlier steps sewed in dark, the step's own stitches in colour and numbered — odd where
 * the needle comes up, even where it goes down, in sewing order. Made from the pattern alone; special stitches sew in
 * the order they were drawn.
 */

/** One stitch: its block of cells, the stitches in order, a bead or a knot, what it says, and its steps. */
export interface HowToItem {
  id: string;
  title: string;
  note: string;
  w: number;
  h: number;
  lines: SpecialLine[];
  /** How many of `lines` are sewn by the end of each step (the last: all of them). */
  steps: number[];
  bead?: { x: number; y: number };
  knot?: { x: number; y: number };
}

/** At most this many steps to a stitch. */
export const MAX_STEPS = 5;

/** `n` stitches in steps: one each up to five, else five stages as even as can be. */
export function stepsOf(n: number, max = MAX_STEPS): number[] {
  if (n <= 0) return [0];
  if (n <= max) return Array.from({ length: n }, (_, i) => i + 1);
  return Array.from({ length: max }, (_, i) => Math.round((n * (i + 1)) / max));
}

const L = (x1: number, y1: number, x2: number, y2: number): SpecialLine => ({ x1, y1, x2, y2 });

/** What the pattern has, in the order of the page. */
export function howToItems(p: Pattern, tr: Translate): HowToItem[] {
  const usage = computeUsage(p).perEntry;
  const has = new Set<string>(), specials: string[] = [];
  for (const [k, u] of usage) {
    const e = p.key[k];
    if (!e) continue;
    const st = e.st ?? "full";
    if ((e.t === "thread" || e.t === "combo") && u.cell) has.add(e.t === "combo" ? (st === "full" ? "combo" : "comboHalf") : st === "full" ? "full" : "half");
    if (e.t === "combo" && u.knot) has.add("pointBead");
    if (e.t === "bead" && u.cell) has.add("bead");
    if (e.t === "bead" && u.knot) has.add("pointBead");
    if (e.t === "back" && u.segment) has.add("back");
    if (e.t === "knot" && u.knot) has.add("knot");
    for (const kind of ["threeQuarter", "quarter", "petite"] as const) if (u[kind]) has.add(kind);
    if (e.t === "special" && u.special && e.special && !specials.includes(e.special)) specials.push(e.special);
  }
  // the simple ones: a step per stitch (a cross: two legs), or one picture when there's no more to it
  const item = (id: string, w: number, h: number, lines: SpecialLine[], more: Partial<HowToItem> = {}): HowToItem => ({
    id, title: tr(`chartPdf.howTo.${id}`), note: tr(`chartPdf.howTo.${id}Note`), w, h, lines, steps: stepsOf(lines.length), ...more,
  });
  const out: HowToItem[] = [];
  if (has.has("full")) out.push(item("full", 1, 1, [L(0, 1, 1, 0), L(1, 1, 0, 0)]));
  if (has.has("half")) out.push(item("half", 1, 1, [L(0, 1, 1, 0)]));
  if (has.has("threeQuarter")) out.push(item("threeQuarter", 1, 1, [L(0, 1, 1, 0), L(0, 0, 0.5, 0.5)]));
  if (has.has("quarter")) out.push(item("quarter", 1, 1, [L(0, 0, 0.5, 0.5)]));
  if (has.has("petite")) out.push(item("petite", 1, 1, [L(0, 0.5, 0.5, 0), L(0.5, 0.5, 0, 0)]));
  if (has.has("back")) out.push(item("back", 3, 1, [L(1, 1, 0, 1), L(2, 1, 1, 1), L(3, 1, 2, 1)]));
  if (has.has("knot")) out.push(item("knot", 1, 1, [], { knot: { x: 0.5, y: 0.5 } }));
  if (has.has("bead")) out.push(item("bead", 1, 1, [L(0, 1, 1, 0)], { bead: { x: 0.5, y: 0.5 } }));
  if (has.has("combo") || has.has("comboHalf")) out.push(item("combo", 1, 1, [L(0, 1, 1, 0), L(1, 1, 0, 0)], { bead: { x: 0.5, y: 0.5 } }));
  if (has.has("pointBead")) out.push(item("pointBead", 2, 2, [L(0.5, 1.5, 1.5, 0.5)], { bead: { x: 1, y: 1 } }));
  for (const id of specials) {
    const d = specialDef(p, id);
    if (!d) continue;
    out.push({ id, title: isBuiltInSpecial(id) ? tr(`specials.${id}`) : d.name || tr("specials.own"), note: tr("chartPdf.howTo.specialNote", { n: d.lines.length }), w: d.w, h: d.h, lines: d.lines, steps: stepsOf(d.lines.length) });
  }
  return out;
}

/**
 * The numbers at each point: "1", "2, 5", or "2 … 16" when many stitches meet there — of the stitches `from` to `to`
 * (a step's own), numbered as in the whole stitch.
 */
export function pointLabels(lines: readonly SpecialLine[], from = 0, to = lines.length): { x: number; y: number; text: string; up: boolean }[] {
  const at = new Map<string, { x: number; y: number; n: number[] }>();
  const add = (x: number, y: number, n: number) => {
    const k = `${x},${y}`, cur = at.get(k) ?? { x, y, n: [] };
    cur.n.push(n);
    at.set(k, cur);
  };
  lines.forEach((l, i) => {
    if (i < from || i >= to) return;
    add(l.x1, l.y1, 2 * i + 1);
    add(l.x2, l.y2, 2 * i + 2);
  });
  return [...at.values()].map(({ x, y, n }) => ({ x, y, up: n[0]! % 2 === 1, text: n.length > 3 ? `${n[0]} … ${n[n.length - 1]}` : n.join(", ") }));
}

/** Five columns; a stitch takes one per step, side by side with the others in the row while they fit. */
const COLS = MAX_STEPS, GAP = 10, INK = "#1D1A16";
/** Earlier steps' stitches; the step's own (a warm red, a mid grey printed black and white). */
const DONE = "#2B2723", NOW = "#C2452D";
/** The title's room above the drawings, the caption's below them, and the margin inside a drawing for the numbers. */
const HEAD = 34, CAPTION = 14, MARGIN = 13;

/** The stitches in rows of five columns, in order: each as many columns as it has steps. */
export function howToRows(items: readonly HowToItem[]): HowToItem[][] {
  const rows: HowToItem[][] = [];
  let row: HowToItem[] = [], used = 0;
  for (const it of items) {
    const n = Math.min(COLS, it.steps.length);
    if (used + n > COLS && row.length) {
      rows.push(row);
      row = [];
      used = 0;
    }
    row.push(it);
    used += n;
  }
  if (row.length) rows.push(row);
  return rows;
}

/** A column's width, and the square a step is drawn in. */
const columnOf = (box: PageBox) => {
  const col = (box.w - box.left - box.right - (COLS - 1) * GAP) / COLS;
  return { col, room: col - 8 };
};
/** A card's width for `n` steps. */
const cardWidth = (col: number, n: number) => n * col + (n - 1) * GAP;
const notesOf = (it: HowToItem, col: number) => wrapText(it.note, 8, cardWidth(col, Math.min(COLS, it.steps.length)) - 20).slice(0, 5);

/** A row's height: the title, the drawings, their captions (stitches in steps), and the longest note in it. */
function rowHeight(row: readonly HowToItem[], col: number, room: number): number {
  const caption = row.some((it) => it.steps.length > 1) ? CAPTION : 0;
  return HEAD + room + caption + 8 + Math.max(...row.map((it) => notesOf(it, col).length)) * 10.5 + 6;
}

/** The pages: rows of stitches, as many as fit from `top` down, each row as tall as it needs. */
export function howToPages(box: PageBox, top: number, items: readonly HowToItem[]): HowToItem[][][] {
  const { col, room } = columnOf(box), room0 = box.h - box.bottom - top, pages: HowToItem[][][] = [];
  let page: HowToItem[][] = [], used = 0;
  for (const row of howToRows(items)) {
    const h = rowHeight(row, col, room) + GAP;
    if (page.length && used + h > room0 + GAP) {
      pages.push(page);
      page = [];
      used = 0;
    }
    page.push(row);
    used += h;
  }
  if (page.length) pages.push(page);
  return pages;
}

/** Draws rows of stitches from `top`: each a card — its name, its steps side by side, what it says. */
export function drawHowTo(page: PdfPage, box: PageBox, top: number, rows: readonly HowToItem[][], tr: Translate) {
  const { col, room } = columnOf(box);
  let y = top;
  for (const row of rows) {
    const h = rowHeight(row, col, room), caption = row.some((it) => it.steps.length > 1) ? CAPTION : 0;
    let c = 0;
    for (const it of row) {
      const n = Math.min(COLS, it.steps.length), x = box.left + c * (col + GAP), cw = cardWidth(col, n);
      c += n;
      page.rect(x, y, cw, h, { stroke: 0.8, width: 0.6 });
      wrapText(it.title, 10, cw - 20, "bold").slice(0, 2).forEach((line, k, all) => page.text("bold", 10, x + 10, y + 16 + k * 12.5, k === 1 && all.length === 2 ? fitText(line, 10, cw - 20) : line));
      it.steps.slice(0, n).forEach((upTo, k) => {
        const from = k ? it.steps[k - 1]! : 0, cx = x + k * (col + GAP) + col / 2;
        drawStep(page, it, from, upTo, k === n - 1, cx, y + HEAD, room);
        // a stitch in steps: each numbered
        if (n > 1) page.text("bold", 8, cx, y + HEAD + room + 10, tr("chartPdf.howTo.step", { n: k + 1 }), "centre", 0.35);
      });
      let ty = y + HEAD + room + caption + 12;
      for (const line of notesOf(it, col)) {
        page.text("regular", 8, x + 10, ty, line, "left", 0.25);
        ty += 10.5;
      }
    }
    y += h + GAP;
  }
}

/**
 * One step, centred on `cx`, in a square of `size` from `top`: the stitches before `from` in dark, `from` to `upTo`
 * in colour and numbered; the bead or the knot in the last step.
 */
function drawStep(page: PdfPage, it: HowToItem, from: number, upTo: number, last: boolean, cx: number, top: number, size: number) {
  const k = Math.min((size - 2 * MARGIN) / Math.max(it.w, it.h), 60), ox = cx - (it.w * k) / 2, oy = top + (size - it.h * k) / 2;
  const X = (v: number) => ox + v * k, Y = (v: number) => oy + v * k;
  // the cells and the fabric's holes
  page.rect(X(0), Y(0), it.w * k, it.h * k, { fill: "#FBF8F2" });
  const grid: [number, number, number, number][] = [];
  for (let i = 0; i <= it.w; i++) grid.push([X(i), Y(0), X(i), Y(it.h)]);
  for (let j = 0; j <= it.h; j++) grid.push([X(0), Y(j), X(it.w), Y(j)]);
  page.lines(grid, 0.5, 0.72);
  // the fabric's holes: the cells' corners; over 2, the middles of their sides and of the cell too (smaller)
  const halves = it.lines.some((l) => [l.x1, l.y1, l.x2, l.y2].some((v) => !Number.isInteger(v)));
  for (let i = 0; i <= 2 * it.w; i++)
    for (let j = 0; j <= 2 * it.h; j++) {
      const whole = i % 2 === 0 && j % 2 === 0;
      if (whole || halves) page.circle(X(i / 2), Y(j / 2), whole ? 1.3 : 0.9, { fill: "#9A8F7E" });
    }
  // the stitches: each a line with an arrow where the needle goes down — the earlier ones dark, this step's in colour
  const width = Math.max(1.4, Math.min(2.6, k * 0.08));
  it.lines.slice(0, upTo).forEach((l, i) => {
    const colour = i < from ? DONE : NOW;
    const x1 = X(l.x1), y1 = Y(l.y1), x2 = X(l.x2), y2 = Y(l.y2), len = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / len, uy = (y2 - y1) / len;
    const a = Math.min(5.5, len * 0.3), bx = x2 - ux * a, by = y2 - uy * a;
    page.polygon([[bx - uy * a * 0.45, by + ux * a * 0.45], [x2, y2], [bx + uy * a * 0.45, by - ux * a * 0.45]], { fill: colour });
    page.path(`${num(x1)} ${num(page.height - y1)} m ${num(bx)} ${num(page.height - by)} l`, { stroke: colour, width, cap: "round" });
  });
  if (it.bead && last) page.circle(X(it.bead.x), Y(it.bead.y), Math.max(4, k * 0.22), { fill: "#E8DCC4", stroke: INK, width: 0.8 });
  if (it.knot) {
    page.circle(X(it.knot.x), Y(it.knot.y), Math.max(4, k * 0.18), { fill: NOW });
    page.circle(X(it.knot.x), Y(it.knot.y), Math.max(6.5, k * 0.28), { stroke: NOW, width: 0.8 });
  }
  // this step's numbers, outside the drawing's middle: odd (up) bold, even (down) regular
  const mx = X(it.w / 2), my = Y(it.h / 2);
  // a knot's "1" beside it, up and to the right
  const points = it.knot ? [{ x: it.knot.x + 0.45, y: it.knot.y - 0.45, text: "1", up: true }] : pointLabels(it.lines, from, upTo);
  for (const pt of points) {
    const px = X(pt.x), py = Y(pt.y), dx = px - mx, dy = py - my, d = Math.hypot(dx, dy);
    const [ux, uy] = d < 0.5 ? [0.7, -0.7] : [dx / d, dy / d];
    const size = 7, tw = textWidth(pt.text, size, pt.up ? "bold" : "regular");
    // where many stitches meet in the middle, further out
    const out = d < 0.5 ? Math.max(9, k * 0.3) : 8;
    const tx = px + ux * out - tw / 2 + ux * (tw / 2 - 3), ty = py + uy * out + size * 0.35;
    // on white, so a line under it doesn't hide it
    page.rect(tx - 1.5, ty - size * 0.85, tw + 3, size * 1.15, { fill: "#FFFFFF" });
    page.text(pt.up ? "bold" : "regular", size, tx, ty, pt.text, "left", pt.up ? 0 : 0.3);
  }
}

const num = (v: number) => (Math.round(v * 100) / 100).toString();

function fitText(text: string, size: number, max: number): string {
  if (textWidth(text, size, "bold") <= max) return text;
  let t = text;
  while (t.length > 1 && textWidth(`${t}…`, size, "bold") > max) t = t.slice(0, -1);
  return `${t}…`;
}

function wrapText(text: string, size: number, max: number, font: "regular" | "bold" = "regular"): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next, size, font) > max) {
      out.push(line);
      line = word;
    } else line = next;
  }
  return line ? [...out, line] : out;
}
