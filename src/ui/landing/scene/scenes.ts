import { COUNT, DAYS, FAR, HERO, IN_SKY, IN_WORDS, LAKE_H, LAKE_W, makeFlock, put, rowAt, STORK, TODAY, WORDS, type Flock } from "./flock";
import { box, clamp, coefficients, hash, inOut, lerp, smooth, type Point, type Quad } from "./maths";

/*
 * Where every cross stands in each of the nine scenes: 0 two storks in flight, 1 a crooked photo, 2 autofill close up,
 * 3 the editor, 4 the files' names, 5 floss, 6 a stork half sewn, 7 a month, 8 the last stork. Drawn for a screen of
 * 1440 × 900 (the canvas's board S7-landing-web) and carried over to this one.
 */

/** A cell of the first chart on that screen. */
export const CELL = 1440 / LAKE_W;
/** The point a picture grows from, on that screen. */
export const FROM = [0, 992, 1000, 892, 392, 988, 392, 988, 0] as const;
/** What a picture takes there: left, top, right, bottom (2 and 7 fill their box). */
const NAMES_H = 7.7 * (Math.max(...WORDS.map((c) => c.y)) + 1);
const TAKES: Record<number, readonly [number, number, number, number]> = {
  1: [655, 72, 1312, 806], 3: [392, 110, 1392, 790], 4: [48, 72, 602, 72 + NAMES_H], 5: [584, 174, 1386, 706], 6: [70, 66, 714, 788],
};
/** The photo's corners, off by so much. */
const CROOKED: readonly Point[] = [[34, 66], [-52, -30], [26, -58], [-74, 34]];

/** One column: the box over a text (or beside it) a picture goes into; `left`, `right`, `from`: the edges of the screen there. */
export interface Room { l: number; t: number; w: number; h: number; left: number; right: number; from: number }
interface Place { k: number; ex: number; ey: number; x: number; y: number }
export interface Month { l: number; t: number; w: number; column: number; head: number; row: number; picture: number; numbers: boolean }

export class Scenes {
  /** One column: where each picture went; else null. */
  places: Place[] | null = null;
  month: Month | null = null;
  /** Where the last stork stands, when the page says so itself. */
  lakeAt: { x: number; y: number; z: number } | null = null;
  close = { left: 0, top: 0, right: 0, bottom: 0, big: 0, at: [0, 0] as Point };
  pw = 1440; vh = 900; hh = 900; f = 1; dx = 0; ks = 1;
  /** The first chart: a cell, its left edge, its top, the paper under it. */
  hz = CELL; hx = 0; top = 72; tail = 28;
  /** From one floss to the next. */
  pit = 209;
  /** The widest caption beside the files' names; what the footer takes under the lake. */
  caption = 176;
  low = 78;
  middle = 0; // of the held picture, in one column
  private flocks = Array.from({ length: 9 }, makeFlock);
  private kept: (string | number)[] = [];
  readonly cam = makeFlock();
  /** When each cross leaves a scene (flight.ts), while the pictures stand where they stand. */
  delays: Float32Array[] = [];

  size(pw: number, vh: number, hh: number, f: number, dx: number) {
    Object.assign(this, { pw, vh, hh, f, dx, places: null, month: null, lakeAt: null, hz: CELL * f, hx: 0, top: 72, tail: 28 });
    // taller windows get larger pictures only when there is room at the sides
    this.ks = clamp(vh / 900, 0.74, Math.min(1.12, 1 + dx / 420));
    this.pit = 209 * this.ks;
    this.forget();
  }
  forget() {
    this.kept = [];
    this.delays = [];
  }

  /** A point of the 1440 × 900 screen of picture `i`, here. */
  x(i: number, x: number): number {
    const g = this.places?.[i];
    return g ? g.x + (x - g.ex) * g.k : FROM[i]! + this.dx + (x - FROM[i]!) * this.ks;
  }
  y(i: number, y: number): number {
    const g = this.places?.[i];
    return g ? g.y + (y - g.ey) * g.k : this.vh / 2 + (y - 450) * this.ks;
  }
  k(i: number): number {
    return this.places?.[i]?.k ?? this.ks;
  }
  private rect(i: number, x: number, y: number, z: number): Quad {
    const k = this.k(i);
    return box(this.x(i, x), this.y(i, y), LAKE_W * z * k, LAKE_H * z * k);
  }

  /** One column: every picture as large as its box lets it be. Words and numbers keep a size that can be read. */
  fit(rooms: (Room | null)[], small: boolean) {
    const labels = small ? 62 : 74, line = small ? 58 : 76, places: Place[] = [];
    this.caption = Math.max(96, Math.min(176, rooms[1]!.w * 0.27));
    for (let i = 1; i < 8; i++) {
      const b = rooms[i]!, [x0, y0, x1, y1] = TAKES[i] ?? [0, 0, 1, 1], w = x1 - x0, h = y1 - y0;
      const place = (k: number, width: number, height: number, l = b.l + (b.w - width) / 2) => (places[i] = { k, ex: x0, ey: y0, x: l, y: b.t + Math.max(0, (b.h - height) * 0.55) });
      if (i === 1) {
        const k = Math.min(b.w / w, b.h / h, 1.15);
        place(k, w * k, h * k);
      } else if (i === 2) {
        const width = b.right - b.left, height = b.t + b.h - b.from, big = Math.max(width / 48, height / 46);
        places[i] = { k: 1, ex: 0, ey: 0, x: 0, y: 0 };
        this.close = { left: b.left, top: b.from, right: b.right, bottom: b.t + b.h, big, at: [b.left + width / 2 + big, b.from + 28 * big] };
      } else if (i === 3) {
        // the editor is larger than a phone: it goes on past the edge of the screen
        const k = Math.min(1, b.h / h, Math.max(b.w / w, Math.min(b.h / h, 0.56)));
        place(k, w * k, h * k, w * k > b.w + 1 ? b.l : undefined);
      } else if (i === 4) {
        const k = Math.min((b.w - 12 - this.caption) / w, b.h / h, 1);
        place(k, w * k + 12 + this.caption, h * k);
      } else if (i === 5) {
        const k = Math.min(b.w / w, (b.h - labels) / h, 1);
        this.pit = Math.max(209 * k, Math.min(b.w / 3.84, 96));
        place(k, this.pit * 3 + 175 * k, h * k + labels);
      } else if (i === 6) {
        const k = Math.min(b.w / w, (b.h - line) / h, 1);
        place(k, w * k, h * k + line);
      } else {
        const width = Math.min(b.w, 784), column = width / 7, head = small ? 52 : 68, free = Math.min((b.h - head - 20) / 4, 130), numbers = free >= 92;
        const picture = Math.floor(Math.min(76, column - 6, free - (numbers ? 50 : 24))), row = numbers ? free : Math.min(free, picture + 32);
        places[i] = { k: picture / 76, ex: 0, ey: 0, x: 0, y: 0 };
        this.month = { l: b.l + (b.w - width) / 2, t: b.t + Math.max(0, (b.h - head - 20 - row * 4) / 2), w: width, column, head, row, picture, numbers };
      }
    }
    this.places = places;
    this.forget();
  }

  /** The sheet: a crooked photo, straight, close up, in the editor. `t` goes 1 → 3, `bent` is how crooked it still is. */
  quad(t: number, bent: number, dy = 0): Quad {
    const q = this.flat(t, bent);
    return dy ? (q.map(([x, y]) => [x, y + dy]) as unknown as Quad) : q;
  }
  private flat(t: number, bent: number): Quad {
    const z1 = 4.95, photo = this.rect(1, FROM[1] - (LAKE_W * z1) / 2, 450 - (LAKE_H * z1) / 2, z1);
    if (t <= 1) return photo.map(([x, y], i) => [x + CROOKED[i]![0] * this.k(1) * bent, y + CROOKED[i]![1] * this.k(1) * bent]) as unknown as Quad;
    // the view comes close to the stork's beak, and goes back to the editor
    const eye = [87, 26] as const, z = z1 * this.k(1), out = 4.28 * this.k(3), big = this.places ? this.close.big : 18.6 * this.ks;
    const chart = this.rect(3, 508, 194, 4.28);
    const a: Point = [photo[0][0] + eye[0] * z, photo[0][1] + eye[1] * z];
    const b: Point = this.places ? this.close.at : [this.x(2, 1010), this.vh / 2];
    const c: Point = [chart[0][0] + eye[0] * out, chart[0][1] + eye[1] * out];
    const [p, q, z0, z2, along] = t <= 2 ? [a, b, z, big, t - 1] as const : [b, c, big, out, t - 2] as const;
    const e = inOut(along), size = z0 * Math.pow(z2 / z0, e), w = z2 === z0 ? e : (size - z0) / (z2 - z0);
    return box(lerp(p[0], q[0], w) - eye[0] * size, lerp(p[1], q[1], w) - eye[1] * size, LAKE_W * size, LAKE_H * size);
  }
  /** The crosses on the sheet, `fill` of them sewn by autofill. */
  sheet(o: Flock, t: number, bent: number, fill: number, dy = 0): Flock {
    const [g, h, a, b, c, d, e, f] = coefficients(this.quad(t, bent, dy)), plain = smooth((clamp(t - 2) - 0.45) / 0.5), du = 0.5 / LAKE_W, dv = 0.5 / LAKE_H;
    const across = (u: number, v: number) => (a * u + b * v + c) / (g * u + h * v + 1), down = (u: number, v: number) => (d * u + e * v + f) / (g * u + h * v + 1);
    for (let i = 0; i < COUNT; i++) {
      const p = STORK[i]!, u = p.x / LAKE_W + du, v = p.y / LAKE_H + dv, x = across(u, v), y = down(u, v), s = clamp((fill * 1.12 - FAR[i]!) / 0.1);
      o.x[i] = x;
      o.y[i] = y;
      o.ux[i] = (across(u + du, v) - x) * 2;
      o.uy[i] = (down(u + du, v) - y) * 2;
      o.vx[i] = (across(u, v + dv) - x) * 2;
      o.vy[i] = (down(u, v + dv) - y) * 2;
      o.sewn[i] = s;
      o.symbol[i] = s < 1 ? 1 : 0;
      o.own[i] = 0;
      o.plain[i] = plain;
      o.floss[i] = p.k;
    }
    return o;
  }

  /** Scene `i` with its own progress `q` (0: where the paper ends); `sc`: how far the first screen is scrolled. */
  at(i: number, q: number, sc = 0): Flock {
    const o = this.flocks[i]!, key = i === 0 ? `${q}:${sc}` : [1, 2, 6].includes(i) ? q : 1;
    if (this.kept[i] === key) return o;
    this.kept[i] = key;
    if (i === 1) return this.sheet(o, 1, 1 - q, 0);
    if (i === 2) return this.sheet(o, 2, 0, q);
    if (i === 3) return this.sheet(o, 3, 0, 1.4);
    return [this.sky, null, null, null, this.names, this.stacks, this.half, this.days, this.last][i]!.call(this, o, q, sc);
  }
  private sky(o: Flock, q: number, sc: number): Flock {
    const z = this.hz;
    for (let n = 0; n < COUNT; n++) {
      const at = IN_SKY.place[n]!, c = HERO[at]!, x = c.x * z + this.hx;
      put(o, n, x, this.top + c.y * z - sc, z);
      o.floss[n] = c.k;
      // sewn row by row behind the edge of the paper
      o.sewn[n] = x < q ? 0 : clamp(((x + z * 0.4 - q) / (z * 7)) * 1.35 - hash(at) * 0.35);
      o.shown[n] = IN_SKY.first[n]!;
    }
    return o;
  }
  private names(o: Flock): Flock {
    const z = 7.7, k = this.k(4);
    for (let n = 0; n < COUNT; n++) {
      const c = WORDS[IN_WORDS.place[n]!]!;
      put(o, n, this.x(4, 48 + c.x * z), this.y(4, 72 + c.y * z), z * k);
      o.floss[n] = c.k;
      o.sewn[n] = 1;
      o.shown[n] = IN_WORDS.first[n]!;
    }
    return o;
  }
  /** Four threads: there, there, ordered (half a cross), to buy (a sign). */
  private stacks(o: Flock): Flock {
    const z = 7.6, wide = 23, k = this.k(5), n = [0, 0, 0, 0], column = [0, 1, 3, 2], sewn = [1, 1, 0, 0.5];
    for (let i = COUNT - 1; i >= 0; i--) {
      const c = STORK[i]!.k, m = n[c]!++;
      put(o, i, this.x(5, 584 + (m % wide) * z) + column[c]! * this.pit, this.y(5, 706 - (Math.floor(m / wide) + 1) * z), z * k);
      o.floss[i] = c;
      o.sewn[i] = sewn[c]!;
      o.symbol[i] = c === 2 ? 1 : 0;
      o.own[i] = 1;
    }
    return o;
  }
  private half(o: Flock, q: number): Flock {
    const z = 5.5, k = this.k(6), row = rowAt(q);
    for (let n = 0; n < COUNT; n++) {
      const p = STORK[n]!, s = clamp((row - p.y - p.x / LAKE_W) * 4);
      put(o, n, this.x(6, 84 + p.x * z), this.y(6, 66 + p.y * z), z * k);
      o.floss[n] = p.k;
      o.sewn[n] = s;
      o.symbol[n] = s < 1 ? 1 : 0;
    }
    return o;
  }
  private days(o: Flock): Flock {
    const k = this.k(7);
    for (const d of DAYS) {
      // the water is wide and flat: its lines are drawn closer
      const [x, y] = this.cell(d.day), z = Math.min(4, 66 / Math.max(d.w, d.h)), wet = d.day === TODAY, zx = wet ? 0.62 : z, zy = wet ? 1.7 : z;
      for (const n of d.crosses) {
        const p = STORK[n]!;
        put(o, n, x + ((p.x - d.x) * zx - (d.w * zx) / 2) * k, y + ((p.y - d.y) * zy - (d.h * zy) / 2) * k, zy * k);
        o.floss[n] = p.k;
        o.sewn[n] = 1;
      }
    }
    return o;
  }
  private last(o: Flock): Flock {
    const { x, y, z } = this.lake();
    for (let n = 0; n < COUNT; n++) {
      const p = STORK[n]!;
      put(o, n, x + p.x * z, y + p.y * z, z);
      o.floss[n] = p.k;
      o.sewn[n] = 1;
    }
    return o;
  }

  /** The middle of a day's picture: the same grid as the page's own month (December 2026 begins on a Tuesday). */
  private cell(day: number): Point {
    const column = day % 7, row = Math.floor(day / 7), m = this.month;
    return m ? [m.l + column * m.column + m.picture / 2, m.t + m.head + row * m.row + 20 + m.picture / 2] : [this.x(7, 584 + column * 118 + 38), this.y(7, 229 + row * 130 + 38)];
  }
  lake(): { x: number; y: number; z: number } {
    if (this.lakeAt) return this.lakeAt;
    const z = lakeCell(this.vh);
    return { z, x: 1408 + this.dx - LAKE_W * z, y: this.vh - this.low - LAKE_H * z };
  }
}
/** A cross of the last stork, by the height it has. */
export const lakeCell = (height: number) => 6.45 * clamp(height / 900, 0.74, 1.2);
