import { COUNT, HERO, LAKE_H, LAKE_W, rowAt, type Flock } from "./flock";
import { fly } from "./flight";
import { clamp, lerp, smooth } from "./maths";
import { CHART, corners, line, paper, rulers, segment, shadow, SHEET, stroke, target, write, type Area, type Brush, type Inks } from "./paper";
import { CELL, type Scenes } from "./scenes";
import { FLOSS, RED, sprites } from "./sprites";

/* Paints the scenes: paper with its grid, and the crosses as they lie or on their way from one picture to the next. */

type G = CanvasRenderingContext2D;
/** The part of the page a canvas shows; `edge`: room over and under the close-up; `ahead`: how far below the next picture still is. */
export interface View extends Area { edge?: number; ahead?: number }
/** What to paint: the scene, how far on the way to the next, its own progress and the next one's, the first screen's scroll. */
export interface Moment { scene: number; way: number; q: number; next?: number; scroll?: number }
/** The height of the first chart, in cells. */
const FIRST_ROWS = 952 / CELL;

export class Painter implements Brush {
  g!: G;
  private view: View = { x: 0, y: 0, w: 0, h: 0 };
  /** Pixels of the canvas to one of the page. */
  px = 1;
  private readonly draw = sprites();
  constructor(readonly scenes: Scenes, readonly inks: Inks) {}

  paint(g: G, px: number, { scene, way, q, next = 0, scroll = 0 }: Moment, view: View) {
    Object.assign(this, { g, px, view });
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    this.base();
    const s = this.scenes;
    if (scene === 1 || scene === 2) return this.sheet(scene, way, q);
    const paperEnds = lerp(q, -60, smooth(way * 2.2)), here = s.at(scene, scene ? q : paperEnds, scroll);
    if (scene === 0) return this.first(here, paperEnds, way, q, scroll);
    if (scene === 3) {
      const a = 1 - smooth(way * 3);
      paper(this, s.quad(3, 0), a, { fill: CHART });
      rulers(this, s.quad(3, 0), a, s.k(3));
    }
    if (scene === 5 && way > 0) this.unsewn(next, smooth((way - 0.5) / 0.4));
    if (scene === 6) this.unsewn(q, 1 - smooth(way * 2.4));
    if (scene === 7 && way > 0) this.water(smooth((way - 0.55) / 0.45));
    if (scene === 8) this.water(1);
    this.crosses(here, way > 0 ? s.at(scene + 1, next) : null, way, scene);
    this.base();
  }

  /** One cross, or its symbol, on its own two sides. */
  one = (c: number, own: number, x: number, y: number, ux: number, uy: number, vx: number, vy: number, sewn: number, symbol: number, plain: number, alpha: number) => {
    const { g, px, view } = this, size = Math.sqrt(ux * ux + uy * uy) * px;
    g.setTransform(ux * px, uy * px, vx * px, vy * px, (x - view.x) * px, (y - view.y) * px);
    if (symbol > 0.02 && sewn < 1) {
      g.globalAlpha = alpha * symbol;
      this.draw.symbol(g, c, own > 0.5, size);
    }
    if (sewn > 0.02 && plain < 1) {
      g.globalAlpha = alpha;
      this.draw.cross(g, c, sewn, size);
    }
    if (plain > 0.02) {
      g.globalAlpha = alpha * plain;
      g.fillStyle = FLOSS[c]!;
      g.fillRect(-0.51, -0.51, 1.02, 1.02);
    }
  };
  private crosses(a: Flock, b: Flock | null, way: number, scene: number) {
    const { view } = this;
    if (b && way > 0) fly(this.scenes, a, b, way, scene, view, this.one);
    else for (let i = 0; i < COUNT; i++) {
      const z = a.ux[i]!, x = a.x[i]!, y = a.y[i]!;
      if (!a.shown[i] || x <= view.x - z || x >= view.x + view.w + z || y <= view.y - z || y >= view.y + view.h + z) continue;
      this.one(a.floss[i]!, a.own[i]!, x, y, z, a.uy[i]!, a.vx[i]!, a.vy[i]!, a.sewn[i]!, a.symbol[i]!, a.plain[i]!, 1);
    }
    this.g.globalAlpha = 1;
  }

  /** The first screen: paper on the left of the edge, thread on its right; then its crosses leave for the photo. */
  private first(here: Flock, x: number, way: number, q: number, scroll: number) {
    const { g, scenes: s, view } = this;
    if (!s.places || way <= 0) this.chart(x, scroll);
    const crooked = way > 0 ? s.quad(1, 1, view.ahead) : null;
    if (crooked) {
      target(this, s.quad(1, 0), smooth((way - 0.86) / 0.14));
      paper(this, crooked, smooth(way * 5), { lift: 1, shade: 1 });
    }
    g.save();
    if (!crooked) {
      g.beginPath();
      g.rect(q, -100, s.pw + 200, s.vh + s.hh + 200);
      g.clip();
    }
    this.crosses(here, crooked && s.sheet(s.cam, 1, 1, 0, view.ahead), way, 0);
    g.restore();
    this.base();
    if (crooked && way > 0.8) corners(this, crooked, smooth((way - 0.8) / 0.2), s.places ? 7 : 9);
  }
  private chart(x: number, scroll: number) {
    if (x <= -20) return;
    const { g, px, scenes: s } = this, z = s.hz, left = s.hx, top = s.top - scroll, height = FIRST_ROWS * z;
    g.save();
    g.shadowColor = shadow(0.2);
    g.shadowBlur = 34 * px;
    g.shadowOffsetX = 6 * px;
    g.fillStyle = SHEET;
    g.fillRect(-60, -60 - scroll, x + 60, height + s.top + 60 + s.tail);
    g.restore();
    g.save();
    g.beginPath();
    g.rect(-10, -60 - scroll, x + 10, height + 200);
    g.clip();
    for (const [step, alpha, width] of [[1, 0.15, 0.7], [10, 0.5, 1]] as const) {
      g.beginPath();
      for (let i = Math.ceil(-left / z / step) * step; i * z + left <= x; i += step) if (step > 1 || i % 10) segment(g, [i * z + left, top], [i * z + left, top + height]);
      for (let i = 0; i <= FIRST_ROWS + 0.01; i += step) if (step > 1 || i % 10) segment(g, [0, top + i * z], [x, top + i * z]);
      stroke(this, line(alpha), width);
    }
    write(this, 12, line(0.72), "center", "alphabetic");
    for (let i = 10; i * z + left < x + 20; i += 10) if (i * z + left > 9) g.fillText(String(i), i * z + left, top - 7);
    for (const c of HERO) if (c.x * z + left <= x + z) this.draw.symbolAt(g, c.k, c.x * z + left, top + c.y * z, z, z * px);
    g.restore();
    g.beginPath();
    segment(g, [x, -60 - scroll], [x, top + height + s.tail]);
    stroke(this, RED, 2.5);
  }

  /** The photo straightens, comes close and goes back to the editor: the same sheet all the way. */
  private sheet(scene: 1 | 2, way: number, q: number) {
    const { g, px, scenes: s } = this, t = scene + way, bent = scene === 1 ? 1 - q : 0, fill = scene === 1 ? 0 : Math.max(q, clamp(way * 2.4) * 1.2);
    const sheet = s.quad(t, bent), window = t > 1 ? this.window(t) : null;
    if (scene === 1) target(this, s.quad(1, 0), 1 - clamp(way * 4));
    if (window) {
      const x = Math.max(window.x, sheet[0][0]), y = Math.max(window.y, sheet[0][1]);
      g.save();
      g.globalAlpha = smooth((t - 1) * 3) * (1 - smooth((t - 2) * 2));
      g.shadowColor = shadow(0.2);
      g.shadowBlur = 34 * px;
      g.shadowOffsetX = -4 * px;
      g.fillStyle = SHEET;
      if (g.globalAlpha > 0) g.fillRect(x, y, Math.min(window.x + window.w, sheet[2][0]) - x, Math.min(window.y + window.h, sheet[2][1]) - y);
      g.restore();
    }
    paper(this, sheet, 1, { clip: window, lift: 1 - smooth(clamp(t - 1) * 3), shade: bent, fill: t > 2.5 ? CHART : SHEET });
    g.save();
    if (window) {
      g.beginPath();
      g.rect(window.x, window.y, window.w, window.h);
      g.clip();
    }
    this.crosses(s.sheet(s.cam, t, bent, fill), null, 0, scene);
    g.restore();
    this.base();
    if (scene === 1) corners(this, sheet, 1 - clamp(way * 4), s.places ? 7 : 9);
    if (t > 2.6) rulers(this, sheet, smooth((t - 2.6) / 0.4), s.k(3));
  }
  /** What is seen of the sheet close up: from the text to the edge of the screen, then the editor's own place. */
  private window(t: number): Area {
    const s = this.scenes, k = s.k(3), e = smooth(t - 2), x = s.x(3, 400), y = s.y(3, 166);
    if (s.places) {
      const { left, top, right, bottom } = s.close;
      return { x: lerp(left, x, e), y: lerp(top, y, e), w: lerp(right - left, 704 * k, e), h: lerp(bottom - top, 604 * k, e) };
    }
    const from = lerp(s.x(2, 590), x, e), to = t <= 2 ? s.pw : lerp(s.pw, s.x(3, 1104), smooth((t - 2) * 1.5)), edge = this.view.edge ?? 0;
    return { x: from, y: lerp(edge, y, e), w: to - from, h: lerp(s.vh - edge * 2, 604 * k, e) };
  }

  /** What is sewn lies on the cloth, what is not yet, on paper; the edge between them is today. */
  private unsewn(q: number, alpha: number) {
    if (alpha <= 0) return;
    const { g, px, scenes: s } = this, z = 5.5 * s.k(6), row = rowAt(q), x = s.x(6, 84), y = s.y(6, 66), margin = 14 * s.k(6), w = LAKE_W * z, top = y + row * z, bottom = y + LAKE_H * z;
    g.save();
    g.globalAlpha = alpha;
    g.save();
    g.shadowColor = shadow(0.16);
    g.shadowBlur = 26 * px;
    g.shadowOffsetY = 8 * px;
    g.fillStyle = SHEET;
    g.fillRect(x - margin, top, w + margin * 2, bottom - top + margin);
    g.restore();
    for (const [step, a, width] of [[1, 0.14, 0.7], [10, 0.34, 0.9]] as const) {
      g.beginPath();
      for (let i = 0; i <= LAKE_W; i += step) if (step > 1 || i % 10) segment(g, [x + i * z, top], [x + i * z, bottom]);
      for (let i = Math.ceil(row); i <= LAKE_H; i++) if (i % step === 0 && (step > 1 || i % 10)) segment(g, [x, y + i * z], [x + w, y + i * z]);
      stroke(this, line(a), width);
    }
    g.beginPath();
    segment(g, [x - margin, top], [x + w + margin, top]);
    stroke(this, RED, 2.5);
    g.restore();
  }
  /** The lake goes on to the edge of the window. */
  private water(alpha: number) {
    const s = this.scenes, { x, y, z } = s.lake(), n = Math.ceil(x / z) + 1, aside = Math.round(s.dx / z);
    if (n < 70) return;
    for (const [from, to, row] of [[-n, aside + 30 - n, 111], [14 - n, 66 - n, 117], [-n, aside + 44 - n, 122]] as const)
      for (let i = from; i < to; i++) {
        const sewn = clamp(alpha * 1.6 - ((i - from) / (to - from)) * 0.6);
        if (sewn > 0) this.one(2, 0, x + (i + 0.5) * z, y + (row + 0.5) * z, z, 0, 0, z, sewn, 0, 0, 1);
      }
    this.g.globalAlpha = 1;
    this.base();
  }

  private base() {
    this.g.setTransform(this.px, 0, 0, this.px, -this.view.x * this.px, -this.view.y * this.px);
  }
}
