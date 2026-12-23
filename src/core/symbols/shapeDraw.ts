import { CUSTOM_GRID, type CustomShape, type Paint, type TriangleDir } from "./customSymbol";

/* The rules of drawing a chart symbol from simple shapes (SPEC §2.5): a drag on the grid, as a shape of the format. */

/** What the drawer draws with: a shape of the format, a line by its width. */
export type Shape = "circle" | "rect" | "triangle" | "star" | "line1" | "line2" | "arrow";
export type Pt = { x: number; y: number };

/** Which paints a shape can have: lines are solid or cut, an arrow is only solid. */
export const allowed = (shape: Shape): Paint[] => (shape === "arrow" ? ["fill"] : shape.startsWith("line") ? ["fill", "cut"] : ["fill", "outline", "cut"]);
/** A line goes horizontal, vertical or diagonal — whichever the drag is closest to — and stays on the grid. */
export function straight(a: Pt, b: Pt): Pt {
  const dx = b.x - a.x, dy = b.y - a.y, ax = Math.abs(dx), ay = Math.abs(dy);
  if (ax >= 2 * ay) return { x: b.x, y: a.y };
  if (ay >= 2 * ax) return { x: a.x, y: b.y };
  const sx = dx < 0 ? -1 : 1, sy = dy < 0 ? -1 : 1;
  const m = Math.min(Math.max(ax, ay), sx > 0 ? CUSTOM_GRID - a.x : a.x, sy > 0 ? CUSTOM_GRID - a.y : a.y);
  return { x: a.x + sx * m, y: a.y + sy * m };
}

/** The shape a drag from `a` to `b` makes. */
export function shapeFrom(shape: Shape, paint: Paint, dir: TriangleDir, a: Pt, b: Pt): CustomShape {
  if (shape === "arrow") return { kind: "arrow", paint: "fill", x1: a.x, y1: a.y, x2: b.x, y2: b.y };
  if (shape.startsWith("line")) {
    const to = straight(a, b);
    return { kind: "line", paint: paint === "cut" ? "cut" : "fill", width: shape === "line2" ? 2 : 1, x1: a.x, y1: a.y, x2: to.x, y2: to.y };
  }
  const box = { x1: Math.min(a.x, b.x), y1: Math.min(a.y, b.y), x2: Math.max(a.x, b.x), y2: Math.max(a.y, b.y) };
  return shape === "triangle" ? { kind: "triangle", paint, dir, ...box } : { kind: shape as "circle" | "rect" | "star", paint, ...box };
}
