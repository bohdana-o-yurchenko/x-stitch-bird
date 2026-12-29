import { firstScreen, showFirstScreen, type FirstScreen } from "../firstScreen";
import { Around } from "./around";
import { layColumn, layWide, momentAt, type ColumnLayout, type Elements } from "./layout";
import { clamp, lerp, smooth } from "./maths";
import { Painter } from "./painter";
import { columnRoute, wideRoute } from "./routes";
import { CELL, Scenes } from "./scenes";
import { paintStills } from "./stills";
import { Thread } from "./thread";

/*
 * The landing, alive: draws its pictures as the page scrolls, sews the thread, and lets the edge between paper and thread
 * be dragged. All it draws is of the page's own crosses (flock.ts); its words are in the markup (Landing.tsx).
 */

/** Where the paper ends on a wide page, till someone drags it. */
const REST = 452;
/** The page opens once: not again after a change of language. */
let opened = false;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

export class LandingPage {
  private s!: FirstScreen;
  private column: ColumnLayout | null = null;
  private last = 0;
  private readonly scenes = new Scenes();
  private readonly painter: Painter;
  private readonly thread = new Thread();
  private g: CanvasRenderingContext2D | null = null;
  private px = 1;
  /** Where the paper ends, on a page 1440 wide; `held`: someone put it there. */
  private x = REST;
  private held = false;
  private opening = false;
  private raf = 0;
  private time = 0;
  /** The scroll that is drawn: it follows the real one softly. */
  private scroll = 0;
  private drawn = "";
  private readonly around: Around;
  private measured = "";
  private watch: ResizeObserver;
  private off = new AbortController();

  constructor(private readonly el: Elements, number: (n: number) => string) {
    this.around = new Around(el, number);
    const css = getComputedStyle(el.root), token = (name: string) => css.getPropertyValue(name).trim();
    this.painter = new Painter(this.scenes, { bg: token("--bg"), accent: token("--accent"), muted: token("--muted"), font: css.fontFamily });
    this.watch = new ResizeObserver(() => this.column && this.tallness() !== this.measured && this.size());
  }

  start() {
    const { el } = this, o = { signal: this.off.signal };
    let dragged = false;
    addEventListener("resize", () => this.size(), o);
    el.scroller.addEventListener("scroll", () => this.wake(), { ...o, passive: true });
    el.knob.addEventListener("pointerdown", (e) => {
      el.knob.setPointerCapture(e.pointerId);
      dragged = true;
    }, o);
    for (const end of ["pointerup", "pointercancel"] as const) el.knob.addEventListener(end, () => (dragged = false), o);
    el.knob.addEventListener("pointermove", (e) => {
      if (!dragged) return;
      const b = el.root.getBoundingClientRect();
      this.put(((((e.clientX - b.left) * this.s.pw) / b.width - this.scenes.hx) / this.scenes.hz) * CELL);
    }, o);
    el.knob.addEventListener("keydown", (e) => {
      const to = { ArrowLeft: this.x - 40, ArrowRight: this.x + 40, Home: 0, End: 1e9 }[e.key];
      if (to === undefined) return;
      e.preventDefault();
      this.put(to);
    }, o);
    this.size();
    this.open();
    for (const t of [el.words, el.end, el.foot, el.head, ...el.blocks]) this.watch.observe(t);
    // the thread goes by the titles: once more when their font is there
    void document.fonts.ready.then(() => !this.off.signal.aborted && this.size());
  }
  stop() {
    this.off.abort();
    this.watch.disconnect();
    cancelAnimationFrame(this.raf);
    this.opening = false;
    this.thread.clear();
    this.el.stills.replaceChildren();
  }

  private size() {
    const { el, scenes } = this, s = (this.s = firstScreen(el.scroller.clientWidth, el.scroller.clientHeight, matchMedia("(pointer: coarse)").matches, calm()));
    showFirstScreen(el.root, s);
    this.around.rested();
    this.column = null;
    if (s.one) {
      const c = (this.column = layColumn(el, s, scenes));
      this.last = c.last;
      this.measured = this.tallness();
      if (!this.held && !this.opening) this.x = c.rest;
      this.px = Math.min(3, devicePixelRatio || 1, Math.sqrt(5e6 / (s.pw * s.vh)));
      el.first.width = Math.round(s.pw * this.px);
      el.first.height = Math.round(c.firstHeight * this.px);
      el.first.style.height = `${c.firstHeight}px`;
    } else {
      this.last = layWide(el, s, scenes).last;
      if (!this.held && !this.opening) this.x = REST;
      this.px = s.whole ? 2 : Math.min(2, (devicePixelRatio || 1) * s.zoom);
    }
    this.x = this.within(this.x);
    this.sewAnew();
    this.knob();
    if (this.column) this.paintFirst();
    if (s.still) this.standStill();
    else {
      el.stills.replaceChildren();
      el.held.width = Math.round(s.pw * this.px);
      el.held.height = Math.round(s.vh * this.px);
      this.g = el.held.getContext("2d");
      this.drawn = "";
      this.frame(true);
    }
  }
  /** How tall the words are: a font that came, a longer language. */
  private tallness() {
    const { words, end, foot, blocks, brand, langs } = this.el;
    return [...[words, end, foot, ...blocks].map((t) => t.offsetHeight), Math.round(brand.getBoundingClientRect().right), Math.round(langs.getBoundingClientRect().left)].join();
  }
  private sewAnew() {
    const { el, s, scenes, column } = this, all = 1e9;
    if (column) {
      const lines = el.lines.map((l) => l.offsetTop + 1);
      this.thread.lay(columnRoute(el.hosts, s, scenes, column, lines), { thick: s.small || s.side ? 0.74 : 1, still: s.still, vh: s.vh, column: { after: column.hold + s.hh * 1.2 } });
      this.thread.sew(s.quiet ? all : s.still ? this.line() : this.thread.at);
      return;
    }
    const at = el.root.getBoundingClientRect(), k = at.width / s.pw || 1;
    const lines = el.lines.map((l) => {
      const r = l.getBoundingClientRect();
      return { l: (r.left - at.left) / k, r: (r.right - at.left) / k, y: (r.top - at.top) / k + 1 };
    });
    this.thread.lay(wideRoute(el.thread, s, scenes, this.last, lines), { thick: 1, still: s.still, vh: s.vh });
    this.thread.sew(s.still ? all : this.thread.at);
  }
  /** Where the needle is on a page whose pictures stand still. */
  private line = () => this.el.scroller.scrollTop + this.s.vh * 0.62;
  private standStill() {
    paintStills(this.el.stills, this.painter, this.s, this.column, this.last, this.px, this.edge());
    this.g = null;
    this.around.stand();
    if (this.column) this.wake();
  }
  private paintFirst() {
    this.scenes.forget();
    this.painter.paint(this.el.first.getContext("2d")!, this.px, { scene: 0, way: 0, q: this.edge() }, { x: 0, y: 0, w: this.s.pw, h: this.column!.firstHeight });
  }

  // ——— the edge between paper and thread ———
  private within(x: number) {
    const { hx, hz } = this.scenes;
    return this.s.one ? clamp(x, ((16 - hx) / hz) * CELL, ((this.s.pw - 16 - hx) / hz) * CELL) : clamp(x, 28, 790);
  }
  private edge = () => (this.x / CELL) * this.scenes.hz + this.scenes.hx;
  /** `gone`: how far the first screen is left behind. */
  private knob(gone = 0) {
    const { knob } = this.el, e = smooth(gone * 2.2), low = this.within(-1e9), high = this.within(1e9);
    knob.style.left = `${lerp(this.edge(), -60, e)}px`;
    knob.style.top = `${this.scenes.top + 53.67 * this.scenes.hz}px`;
    knob.style.visibility = e < 1 ? "" : "hidden";
    knob.setAttribute("aria-valuenow", String(clamp(Math.round(((this.x - low) / (high - low)) * 100), 0, 100)));
  }
  private put(x: number) {
    this.opening = false;
    this.held = true;
    this.x = this.within(x);
    this.redrawFirst();
  }
  private redrawFirst() {
    this.knob();
    if (this.column) this.paintFirst();
    else if (this.s.still) this.standStill();
    else this.wake();
  }
  /** The first thing seen: the whole flock on paper; then the edge goes back and it is sewn. */
  private open() {
    if (opened) return;
    opened = true;
    const { s } = this;
    if (calm() || (s.still && !s.one) || this.el.scroller.scrollTop > 40) return;
    const from = ((s.pw + 40 - this.scenes.hx) / this.scenes.hz) * CELL, start = performance.now() + 380;
    const step = () => {
      if (!this.opening) return;
      const k = clamp((performance.now() - start) / 1700);
      this.x = lerp(from, this.column?.rest ?? REST, 1 - Math.pow(1 - k, 4));
      if (k >= 1) this.opening = false;
      else requestAnimationFrame(step);
      this.redrawFirst();
    };
    this.opening = true;
    step();
  }

  // ——— scrolling ———
  private wake() {
    if (this.raf) return;
    this.time = 0;
    this.raf = requestAnimationFrame(() => this.frame());
  }
  private frame(jump = false) {
    const { s, el, column: c } = this;
    if (s.still) {
      this.raf = 0;
      if (c && !s.quiet) this.thread.sew(this.line());
      return;
    }
    const y = el.scroller.scrollTop / s.zoom, now = performance.now(), dt = Math.min(64, now - (this.time || now));
    this.time = now;
    this.scroll = jump ? y : lerp(this.scroll, y, 1 - Math.exp(-dt / 85));
    if (Math.abs(this.scroll - y) < 0.4) this.scroll = y;
    this.draw(y);
    if (c) this.around.fade(c, s.vh, this.scroll);
    const line = this.scroll + (c ? 0 : s.vh * 0.62);
    if (line !== this.thread.at || jump) this.thread.sew(line);
    this.raf = this.scroll !== y || this.opening ? requestAnimationFrame(() => this.frame()) : 0;
  }
  private draw(y: number) {
    const { s, column: c, g } = this, m = momentAt(s, c, this.scroll), first = m.scene === 0;
    const key = [m.scene, m.way, m.q, first && y, first && this.x, s.pw, s.vh].join();
    if (!g || key === this.drawn) return;
    this.drawn = key;
    // one column: the first picture is a drawing of its own, that scrolls with the page
    if (c && first && !m.way) g.canvas.width = Math.round(s.pw * this.px);
    else this.painter.paint(g, this.px, { ...m, q: first ? this.edge() : m.q, scroll: first ? y : 0 }, { x: 0, y: 0, w: s.pw, h: s.vh, ahead: Math.max(0, (c ? c.starts[1]! - s.vh * 0.06 : 0.92 * s.sec) - y) });
    this.around.show(m.scene, m.way);
    if (m.scene < 2 && !c) this.knob(m.scene ? 1 : m.way);
    if (m.scene === 5 || m.scene === 6) this.around.count(m.scene === 6 ? m.q : 0);
  }
}
