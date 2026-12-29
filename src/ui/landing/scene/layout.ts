import type { FirstScreen } from "../firstScreen";
import { clamp } from "./maths";
import type { Moment } from "./painter";
import { FROM, CELL, type Room, type Scenes } from "./scenes";

/*
 * Lays the page out round its pictures. Wide: the picture is held in place while the texts pass beside it, a screen and a
 * third for each. One column: the picture is held at the top, the text comes up, stands under it for a while and goes on.
 * Still (less motion, a phone on its side, a very tall window): every part has a picture of its own.
 */

/** What the page is made of (Landing.tsx, by `data-l`). */
export interface Elements {
  root: HTMLElement;
  scroller: HTMLElement;
  head: HTMLElement;
  brand: HTMLElement;
  langs: HTMLElement;
  /** The first screen's words, the last one's, the footer. */
  words: HTMLElement;
  end: HTMLElement;
  foot: HTMLElement;
  /** The canvas that is held, the one of the first screen in one column, where still pictures go, the thread's place. */
  held: HTMLCanvasElement;
  first: HTMLCanvasElement;
  stills: HTMLElement;
  thread: HTMLElement;
  knob: HTMLElement;
  /** A part's text: its section, the block in it, its line, the thread's place in it (one more in the last screen). */
  texts: HTMLElement[];
  blocks: HTMLElement[];
  lines: HTMLElement[];
  hosts: HTMLElement[];
  /** What stands round the crosses, by its scene. */
  around: { scene: number; el: HTMLElement }[];
  counts: HTMLElement[];
}

export interface ColumnLayout {
  /** Where each part begins, how long its text stands, from one to the next, how far down the screen it stands. */
  starts: number[];
  hold: number;
  pitch: number;
  ty: number;
  /** Still: where each text and each picture is. */
  tops: number[];
  pictures: number[];
  heights: number[];
  last: number;
  fin: number;
  /** The first picture's height, and where the paper ends at rest. */
  firstHeight: number;
  rest: number;
}

/** The first chart, two storks: so many rows, and the right one's beak at this column. */
const FIRST = { rows: 74.04, beak: 106, wide: 86 };

export function layWide(el: Elements, s: FirstScreen, scenes: Scenes): { last: number } {
  scenes.size(s.pw, s.still ? s.sec : s.vh, s.hh, s.f, s.dx);
  // the lake stands above the footer, which is taller under a finger
  scenes.low = s.touch ? 78 * Math.max(1, 1 / s.zoom) + 14 : 78;
  for (const t of el.texts) t.style.top = t.style.height = "";
  for (const { scene, el: o } of el.around) {
    o.style.transform = "";
    o.style.left = `${FROM[scene]! + s.dx}px`;
    o.style.top = `${s.still ? s.hh + (scene - 0.5) * s.sec : s.vh / 2}px`;
  }
  el.root.style.removeProperty("--pit");
  return { last: s.still ? s.hh + 7 * s.sec : 8 * s.sec };
}

export function layColumn(el: Elements, s: FirstScreen, scenes: Scenes): ColumnLayout {
  const { pw: w, vh: H, side, still, small, m, col } = s, css = (o: Record<string, number>) => {
    for (const k in o) el.root.style.setProperty(`--${k}`, `${o[k]}px`);
  };
  // how tall the words are, at this width
  const heights = el.blocks.map((b) => b.offsetHeight), end = el.end.offsetHeight, tallest = Math.max(...heights);

  // the first screen: the storks as large as the place over the headline, the right one's beak at the edge; what doesn't fit goes on past the left edge
  const free = H - 72 - (side ? 14 : el.words.offsetHeight + 48), hz = side ? free / FIRST.rows : Math.min(free / FIRST.rows, (w - 12) / FIRST.wide);
  const top = 72 + Math.max(0, free - FIRST.rows * hz) * 0.4, hx = (side ? w - m - col : w) - 12 - FIRST.beak * hz - (side ? 0 : Math.max(0, w - 24 - 96 * hz) * 0.45);

  const hold = Math.round(H * 0.42), pitch = H + 90, starts = [0, Math.round(Math.max(H * 1.25, H + 40))], tops = [0], pictures = [0];
  const low = H - tallest - Math.max(16, H * 0.035), ty = Math.round(low - Math.max(0, low - 34 - w * 1.1) * 0.45);
  const rooms: (Room | null)[] = [null], height = still ? Math.round(side ? H * 0.86 : Math.min(w * 1.02, H * 0.66, 620)) : ty - 34;
  let last: number, fin: number, y = H + (side ? 40 : 60);
  for (let i = 2; i < 9; i++) starts[i] = starts[i - 1]! + hold + pitch;
  for (let i = 1; i < 8; i++) {
    const l = side ? m + col + 40 : m, h = heights[i - 1]!, text = el.texts[i - 1]!;
    rooms[i] = { l, w: side ? w - l - m : w - 2 * m, t: 12, h: height, left: side ? l : 0, right: w, from: 0 };
    if (still) {
      pictures[i] = y;
      tops[i] = side ? y + 12 + (height - h) / 2 : y + height + 34;
      y = (side ? y + height : tops[i]! + h) + (side ? 60 : 96);
    }
    text.style.top = `${still ? tops[i] : starts[i]! + ty}px`;
    text.style.height = `${still ? h : hold + h}px`;
  }
  if (still) {
    last = Math.round(y);
    fin = side ? Math.max(H, 380) : Math.min(H, end + 60 + w * 1.15);
  } else {
    last = starts[8]!;
    fin = H;
  }
  css({ ty, last, fin, tall: last + fin + el.foot.offsetHeight, trk: last + fin });

  scenes.size(w, still ? height + 24 : H, H, 1, 0);
  scenes.fit(rooms, small || side);
  Object.assign(scenes, { hz, hx, top, tail: 14, middle: 12 + height / 2 });
  const z = side ? Math.min((w - col - m * 3) / 112, (fin - 40) / 126) : Math.min((w - 16) / 112, (fin - end - 56) / 126, 6.45), spare = (w - 112 * z) / 2;
  scenes.lakeAt = { z, x: side ? w - m - 112 * z : spare + Math.max(0, spare - m), y: fin - 16 - 126 * z };

  const month = scenes.month!;
  for (const { scene, el: o } of el.around) {
    const days = scene === 7, k = days ? 1 : scenes.k(scene);
    o.style.left = `${days ? month.l : scenes.x(scene, FROM[scene]!)}px`;
    o.style.top = `${(pictures[scene] ?? 0) + (days ? month.t : scenes.y(scene, 450))}px`;
    o.style.transform = days ? "none" : `scale(${k})`;
    // words in a smaller picture keep their size
    o.style.setProperty("--ik", String(1 / k));
  }
  css({ pit: scenes.pit / scenes.k(5), mw: month.w, mc: month.column, mr: month.row, mt: month.picture, mh: month.head, cw: scenes.caption, lw: Math.max(616 * scenes.k(6), Math.min(rooms[6]!.w, 312)) });
  el.root.toggleAttribute("data-nonum", !month.numbers);

  // at rest the edge of the paper stands between the logo and the languages
  const left = el.root.getBoundingClientRect().left, from = el.brand.getBoundingClientRect().right - left + 10, to = el.langs.getBoundingClientRect().left - left - 10;
  const rest = Math.max((side ? 30 : 34) * CELL, (((small ? (from + to) / 2 : from + 8) - hx) / hz) * CELL);
  return { starts, hold, pitch, ty, tops, pictures, heights, last, fin, firstHeight: Math.ceil(top + FIRST.rows * hz + 60), rest };
}

/** The scene under this scroll: which picture, how far to the next one, and its own progress. */
export function momentAt(s: FirstScreen, c: ColumnLayout | null, scroll: number): Moment {
  if (c) {
    const { starts, hold, firstHeight } = c, H = s.vh;
    const on = (i: number) => starts[i]! - H * (i === 8 ? 0.02 : 0.06), q = (i: number) => clamp((scroll - starts[i]! + H * 0.14) / (hold + H * 0.1));
    if (scroll >= on(8)) return { scene: 8, way: 0, q: 0 };
    let i = 0;
    while (i < 7 && scroll >= on(i + 1)) i++;
    const leaves = i === 7 ? starts[7]! + hold + H * 0.1 : i ? starts[i]! + hold + H * 0.02 : Math.max(H * 0.5, firstHeight - 90);
    return { scene: i, way: clamp((scroll - leaves) / (on(i + 1) - leaves)), q: i ? q(i) : 0 };
  }
  const u = clamp(scroll / s.sec, 0, 8), i = Math.min(7, Math.floor(u)), t = u - i;
  if (u >= 8) return { scene: 8, way: 0, q: 0 };
  const from = i === 0 ? 0.1 : 0.27, to = i === 7 ? 0.93 : i === 0 ? 0.92 : 0.75, way = clamp((t - from) / (to - from));
  return way >= 1 ? { scene: i + 1, way: 0, q: clamp((t - 0.75) / 0.47) } : { scene: i, way, q: clamp((t + 0.25) / 0.47) };
}
