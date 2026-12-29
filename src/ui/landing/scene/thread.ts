import { clamp, hash, lerp } from "./maths";

/*
 * The red thread: it leaves the stork's beak, runs beside the texts, sews a line under each title and ends in the last
 * stork's beak. It is cut into short pieces, each a small drawing of its own; only the last one grows, and the needle is
 * only moved.
 */

export interface Part {
  /** The element it lies in, and the scroll (the needle's line) between which it is sewn. */
  host: Element;
  from: number;
  to: number;
  /** A loose piece: its path. */
  d?: string;
  /** Stitches under a title: from, to, at. */
  line?: { a: number; b: number; y: number };
}
interface Laid extends Part {
  /** How long, how many pieces, how many of them are on. */
  length: number;
  pieces: SVGSVGElement[];
  on: number;
  done?: number;
  points: (readonly [number, number])[];
  box: HTMLElement;
  seen: boolean;
  /** Seen while the needle's line is between these two. */
  top: number;
  bottom: number;
  growing?: SVGSVGElement;
}

const NS = "http://www.w3.org/2000/svg";
/** A piece of the loose thread, a step along it; a stitch and the gap after it. */
const PIECE = 96, STEP = 8, SEWN = 19, GAP = 8;
const DARK = "#a5202f", LIGHT = "#d8485a";

function drawing(points: (readonly [number, number])[], inner: string): string {
  const xs = points.map((p) => p[0]), ys = points.map((p) => p[1]), x = Math.floor(Math.min(...xs)) - 6, y = Math.floor(Math.min(...ys)) - 6;
  const w = Math.ceil(Math.max(...xs)) + 8 - x, h = Math.ceil(Math.max(...ys)) + 12 - y;
  return `<svg style="left:${x}px;top:${y}px" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}" fill="none" stroke-linecap="round">${inner}</svg>`;
}
const NEEDLE = `<svg data-needle width="12" height="94" viewBox="-6 -4 12 94"><path d="M0 -2C2.6 -2 3.6 2 3.6 9C3.2 40 1.6 66 0 88C-1.6 66 -3.2 40 -3.6 9C-3.6 2 -2.6 -2 0 -2Z" fill="var(--ink)"/><path d="M0 4V15" stroke="var(--bg)" stroke-width="2" stroke-linecap="round"/></svg>`;

function loose(d: string, thick: number) {
  const ruler = document.createElementNS(NS, "path");
  ruler.setAttribute("d", d);
  const length = ruler.getTotalLength(), n = Math.ceil(length / STEP);
  const points = Array.from({ length: n + 1 }, (_, i) => {
    const p = ruler.getPointAtLength(Math.min(length, i * STEP));
    return [p.x, p.y] as const;
  });
  const html = Array.from({ length: Math.ceil(n / (PIECE / STEP)) }, (_, i) => {
    const own = points.slice((i * PIECE) / STEP, ((i + 1) * PIECE) / STEP + 1), l = own.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join("L");
    return drawing(own, `<path d="M${l}" transform="translate(2 5)" stroke="var(--sh2)" stroke-width="${4 * thick}" opacity=".5"/><path d="M${l}" stroke="${DARK}" stroke-width="${4.2 * thick}"/><path d="M${l}" stroke="${LIGHT}" stroke-width="${1.7 * thick}" stroke-dasharray="3.4 3"/>`);
  }).join("");
  return { length, points, html };
}
function sewn({ a, b, y }: { a: number; b: number; y: number }, thick: number) {
  const length = Math.abs(b - a), way = b > a ? 1 : -1, n = Math.max(3, Math.round((length + GAP) / (SEWN + GAP))), w = (length + GAP) / n - GAP;
  const html = Array.from({ length: n }, (_, i) => {
    const x = a + way * (i * (w + GAP) + 2), to = x + way * (w - 4), lean = (hash(i + y) - 0.5) * 1.2;
    return drawing([[x, y], [to, y]], `<path d="M${x} ${y + lean}L${to} ${y - lean}" stroke="${DARK}" stroke-width="${4.2 * thick}"/><path d="M${x + way} ${y + lean - 0.6}L${to - way} ${y - lean - 0.6}" stroke="${LIGHT}" stroke-width="${1.5 * thick}"/>`);
  }).join("");
  return { length, points: [] as (readonly [number, number])[], html };
}

export class Thread {
  private parts: Laid[] = [];
  private hosts = new Set<Element>();
  private needle: SVGSVGElement | null = null;
  private thick = 1;
  private still = false;
  /** The line on the page the needle is at. */
  at = 0;

  /** Lays it anew. `sight`: how much of the page round the needle's line is in view; none: a part is there while it's sewn, and `sight` after. */
  lay(parts: Part[], o: { thick: number; still: boolean; vh: number; column?: { after: number } }) {
    this.clear();
    this.thick = o.thick;
    this.still = o.still;
    this.parts = parts.map((p) => {
      const { length, points, html } = p.d ? loose(p.d, o.thick) : sewn(p.line!, o.thick), box = document.createElement("div");
      box.innerHTML = html;
      p.host.append(box);
      this.hosts.add(p.host);
      const ys = p.d ? points.map((q) => q[1]) : [p.line!.y], pieces = [...box.children] as SVGSVGElement[];
      const [top, bottom] = o.column ? [p.from - 1, p.to + o.column.after] : [Math.min(...ys) - 120 - o.vh * 0.38, Math.max(...ys) + 120 + o.vh * 0.62];
      return { ...p, length, points, pieces, on: pieces.length, box, seen: true, top, bottom };
    });
    this.parts[0]!.host.insertAdjacentHTML("beforeend", NEEDLE);
    this.needle = this.parts[0]!.host.lastElementChild as SVGSVGElement;
  }
  clear() {
    for (const h of this.hosts) h.replaceChildren();
    this.hosts.clear();
    this.parts = [];
  }

  /** Sews as far as this line of the page. */
  sew(line: number) {
    this.at = line;
    let end: { part: Laid; k: number } | null = null;
    for (const p of this.parts) {
      const seen = this.still || (line > p.top && line < p.bottom);
      if (seen !== p.seen) {
        p.seen = seen;
        p.box.style.display = seen ? "" : "none";
      }
      const k = clamp((line - p.from) / (p.to - p.from));
      if (k > 0) end = { part: p, k };
      if (p.done === k) continue;
      p.done = k;
      const on = p.d ? Math.ceil((p.length * k) / PIECE) : Math.round(k * p.pieces.length + 0.2 * (k > 0 ? 1 : 0));
      for (let i = Math.min(on, p.on); i < Math.max(on, p.on); i++) if (p.pieces[i]) p.pieces[i]!.style.display = i < on ? "" : "none";
      p.on = on;
      if (p.d) this.grow(p, k);
    }
    this.point(end);
  }
  /** The last piece is drawn as far as the thread has come. */
  private grow(p: Laid, k: number) {
    const i = p.on - 1, piece = p.pieces[i];
    if (p.growing && p.growing !== piece) for (const path of p.growing.children as unknown as SVGPathElement[]) path.style.strokeDasharray = "";
    p.growing = piece;
    if (!piece) return;
    const l = p.length * k - i * PIECE, full = l > PIECE - 0.5 || k >= 1, [shade, dark, light] = [...piece.children] as SVGPathElement[];
    shade!.style.strokeDasharray = dark!.style.strokeDasharray = full ? "" : `${l} 999`;
    light!.style.strokeDasharray = full ? "" : `${"3.4 3 ".repeat(Math.floor(l / 6.4))}0 999`;
  }
  private point(end: { part: Laid; k: number } | null) {
    const n = this.needle;
    if (!n) return;
    n.style.display = end ? "" : "none";
    if (!end) return;
    const { part: p, k } = end;
    if (n.parentNode !== p.host) p.host.append(n);
    let x: number, y: number, turn: number;
    if (p.line) {
      const { a, b } = p.line;
      x = lerp(a, b, k);
      y = p.line.y;
      turn = (b > a ? -90 : 90) + Math.sin(((k * p.pieces.length) % 1) * Math.PI * 2) * 7;
    } else {
      const at = (p.length * k) / STEP, i = Math.min(p.points.length - 2, Math.floor(at)), a = p.points[i]!, b = p.points[i + 1]!, before = p.points[Math.max(0, i - 1)]!, t = k >= 1 ? 1 : Math.min(1, at - i);
      x = lerp(a[0], b[0], t);
      y = lerp(a[1], b[1], t);
      turn = (Math.atan2(b[1] - before[1], b[0] - before[0]) * 180) / Math.PI - 90;
    }
    n.style.transform = `translate(${x}px,${y}px) rotate(${turn}deg)${this.thick === 1 ? "" : ` scale(${this.thick})`}`;
  }
}
