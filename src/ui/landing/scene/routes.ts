import type { FirstScreen } from "../firstScreen";
import type { ColumnLayout } from "./layout";
import { lerp, type Point } from "./maths";
import { lakeCell, type Scenes } from "./scenes";
import { LAKE_W } from "./flock";
import type { Part } from "./thread";

/* Where the red thread goes, with the titles as they stand. */

/** The last stork's beak, in cells of its chart; the first one's, in cells of its own. */
const BEAK = [105.4, 15.2] as const;

/** Beside the texts of a wide page. `lines`: under the titles, from left to right. */
export function wideRoute(host: Element, s: FirstScreen, scenes: Scenes, last: number, lines: { l: number; r: number; y: number }[]): Part[] {
  const { f, pw, dx, hh, fin, sec, still, vh } = s, z = lakeCell(fin), right = pw - 30;
  const beak: Point = [1287 * f, 72 + 435 * f], end: Point = [1408 + dx - LAKE_W * z + BEAK[0] * z, last + fin - scenes.low - 126 * z + BEAK[1] * z];
  const between = (i: number) => (still ? hh + (i - 0.5) * sec : i * sec + vh / 2) + 14;
  let at: Point = [pw * 0.36, hh + 90], from = beak[1] - 60;
  let d = `M${beak[0]} ${beak[1]} C${beak[0] + 100} ${beak[1] + 6} ${right + 6} ${beak[1] - 40} ${right} ${beak[1] + 150} C${right - 5} ${beak[1] + 300} ${right + 8} ${hh - 60} ${right - 60} ${hh + 20} C${right - 150} ${hh + 110} ${pw * 0.55} ${hh + 30} ${at[0]} ${at[1]}`;
  const parts: Part[] = [];
  const add = (p: Pick<Part, "d" | "line">, to: number) => {
    parts.push({ host, from, to, ...p });
    from = to;
  };
  lines.forEach((u, i) => {
    // the parts whose picture is at the right: the thread comes from there
    const back = i === 4 || i === 6, a = back ? u.r : u.l, b = back ? u.l : u.r, way = back ? -1 : 1, x = a - way * 34, dy = u.y - at[1];
    if (i === 0) d += ` C${at[0] - dy * 0.6} ${at[1] + dy * 0.204} ${x} ${u.y - dy * 0.55} ${x} ${u.y - 34}`;
    else {
      // down beside the text it leaves, across between two pictures, down beside the next text
      const ym = between(i + 0.5), mx = (at[0] + x) / 2, w = (x - at[0]) * 0.42, h = Math.min(150, dy * 0.16);
      d += ` C${at[0]} ${ym - h * 0.55} ${mx - w} ${ym - 22} ${mx} ${ym} C${mx + w} ${ym + 22} ${x} ${ym + h * 0.55} ${x} ${ym + h} L${x} ${u.y - 34}`;
    }
    d += ` C${x} ${u.y - 10} ${a - way * 22} ${u.y} ${a} ${u.y}`;
    add({ d }, u.y - 12);
    add({ line: { a, b, y: u.y } }, u.y + 64);
    // (the editor's window stands closer to its text)
    const narrow = i === 2, out = b + way * (narrow ? 20 : 30);
    d = `M${b} ${u.y} C${b + way * (narrow ? 14 : 20)} ${u.y} ${out} ${u.y + 12} ${out} ${u.y + 40}`;
    at = [out, u.y + 40];
  });
  const t = last - (still ? 20 : 60), [x, y] = end;
  d += ` C${at[0]} ${lerp(at[1], t, 0.7)} ${dx + 90} ${t - 40} ${dx + 420} ${t - 30} C${dx + 800} ${t - 18} ${x - 160} ${t - 60} ${x + 6} ${t + 20} C${x + 100} ${t + 66} ${x + 92} ${y - 22} ${x} ${y} C${x - 14} ${y + 5} ${x - 6} ${y + 60} ${x - 4} ${y + 116}`;
  add({ d }, last + fin * 0.5);
  return parts;
}

/**
 * One column: it leaves a line at the right, goes down the edge, crosses under the text and comes down the left edge to
 * the next line. Each piece lies in the block of the text it leads to (`hosts`), so it stands still with it. `lines`: how
 * far under its block's top each title's line is.
 */
export function columnRoute(hosts: Element[], s: FirstScreen, scenes: Scenes, c: ColumnLayout, lines: number[]): Part[] {
  const { pw, hh, m, col, side, still } = s, { starts, hold, pitch, ty, heights, tops, last, fin } = c;
  const a = m, b = side ? m + col : pw - m, left = m / 2, right = side ? b + 18 : pw - m / 2, middle = (left + right) / 2;
  const top = (i: number) => (still ? tops[i]! : starts[i]! + ty);
  const across = (yc: number, y: number) => `L${right} ${yc - 56} C${right} ${yc - 14} ${lerp(right, left, 0.22)} ${yc - 6} ${middle} ${yc} C${lerp(right, left, 0.78)} ${yc + 6} ${left} ${yc + 14} ${left} ${yc + 56} L${left} ${y - 30} C${left} ${y - 8} ${a - 8} ${y} ${a} ${y}`;
  const off = (y: number) => `M${b} ${y} C${b + (right - b) * 0.7} ${y} ${right} ${y + 6} ${right} ${y + 32} `;
  const bx = 100.1 * scenes.hz + scenes.hx, by = scenes.top + 33.8 * scenes.hz, parts: Part[] = [];
  for (let i = 1; i < 8; i++) {
    const y = lines[i - 1]!, host = hosts[i - 1]!, sewn = still ? top(i) + y : starts[i]!;
    let d: string;
    if (i === 1) {
      const o = top(1), yc = hh + (side ? 6 : 16) - o, beak = by - o;
      d = `M${bx} ${beak} ` + (side
        ? `C${bx + 12} ${beak} ${bx + 16} ${beak + 14} ${bx + 16} ${beak + 40} L${bx + 16} ${yc - 60} C${bx + 16} ${yc} ${bx - 60} ${yc} ${bx - 130} ${yc + 2} C${left + 60} ${yc + 6} ${left} ${yc + 8} ${left} ${yc + 60} L${left} ${y - 30} C${left} ${y - 8} ${a - 8} ${y} ${a} ${y}`
        : `C${bx + Math.max(8, (right - bx) * 0.6)} ${beak} ${right} ${beak + 14} ${right} ${beak + 70} ${across(yc, y)}`);
    } else {
      const o = still ? tops[i]! - tops[i - 1]! : pitch, h = heights[i - 2]!;
      d = off(lines[i - 2]! - o) + across(h + (still ? (side ? Math.max(30, (scenes.vh - h) / 2 + 24) : 34) : 30) - o, y);
    }
    const from = i === 1 ? (still ? by : -hh * 0.3) : still ? top(i - 1) + lines[i - 2]! + 64 : starts[i - 1]! + hold;
    parts.push({ host, from, to: sewn, d }, { host, from: sewn, to: still ? sewn + 64 : sewn + hold * 0.75, line: { a, b, y } });
  }
  const o = last - (still ? tops[7]! : starts[7]! + hold + ty), y = lines[6]! - o, lake = scenes.lake(), x = lake.x + BEAK[0] * lake.z, beak = lake.y + BEAK[1] * lake.z, edge = pw - m / 2, yc = heights[6]! + 40 - o;
  const over = side ? `L${right} ${yc - 40} C${right} ${yc} ${right + 60} ${yc + 4} ${(right + edge) / 2} ${yc + 8} C${edge - 40} ${yc + 12} ${edge} ${yc + 16} ${edge} ${yc + 70} ` : "";
  parts.push({
    host: hosts[7]!, from: still ? top(7) + lines[6]! + 64 : starts[7]! + hold, to: still ? last + fin * 0.5 : starts[8]! - 4,
    d: `${off(y)}${over}L${edge} ${beak - 60} C${edge} ${beak - 14} ${lerp(x, edge, 0.7)} ${beak} ${x} ${beak} C${x - 6} ${beak + 3} ${x - 3} ${beak + 26} ${x - 2} ${beak + Math.min(60, fin * 0.1)}`,
  });
  return parts;
}

