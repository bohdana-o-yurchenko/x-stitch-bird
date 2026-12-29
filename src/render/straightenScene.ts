import { homography, project, type Homography } from "@/core/geometry/homography";
import { toScreen, type Fit } from "@/core/geometry/quad";
import type { Point } from "@/core/pattern/types";
import type { Quad } from "@/core/underlay/underlay";
import type { CanvasTheme } from "./theme";

/*
 * The straighten editor's picture (SPEC §15.15): the photo, dimmed outside the marked area, the grid the corners
 * predict, the corner handles and a loupe on the corner being dragged.
 */

const HANDLE_R = 9, LOUPE_R = 80, LOUPE_ZOOM = 4;

/** The marked area's grid (every cell when there is room, every 10th otherwise) mapped onto the photo. */
function drawGrid(g: CanvasRenderingContext2D, h: Homography, cols: number, rows: number, toScreen: (p: Point) => Point, minor: boolean) {
  const line = (a: Point, b: Point) => {
    const p = toScreen(project(h, a)), q = toScreen(project(h, b));
    g.moveTo(p.x, p.y);
    g.lineTo(q.x, q.y);
  };
  g.beginPath();
  for (let i = 0; i <= cols; i++) if (minor || i % 10 === 0 || i === cols) line({ x: i, y: 0 }, { x: i, y: rows });
  for (let j = 0; j <= rows; j++) if (minor || j % 10 === 0 || j === rows) line({ x: 0, y: j }, { x: cols, y: j });
  g.stroke();
}

export interface StraightenScene {
  img: HTMLImageElement;
  /** The canvas's size on screen. */
  size: { w: number; h: number };
  fit: Fit;
  corners: Quad;
  cols: number;
  rows: number;
  /** The corners can be straightened by: the grid is drawn, the outline isn't a warning. */
  valid: boolean;
  /** The corner last picked, and whether it's being dragged (the loupe shows). */
  active: number | null;
  dragging: boolean;
  theme: CanvasTheme;
}

export function drawStraighten(c: HTMLCanvasElement, { img, size, fit, corners, cols, rows, valid, active, dragging, theme }: StraightenScene) {
  const { k } = fit, screen = (p: Point) => toScreen(fit, p);
  const dpr = window.devicePixelRatio || 1;
  c.width = Math.round(size.w * dpr);
  c.height = Math.round(size.h * dpr);
  const g = c.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, size.w, size.h);
  const h = valid ? homography([{ x: 0, y: 0 }, { x: cols, y: 0 }, { x: cols, y: rows }, { x: 0, y: rows }], corners) : null;
  const scene = (toS: (p: Point) => Point, scale: number) => {
    g.drawImage(img, toS({ x: 0, y: 0 }).x, toS({ x: 0, y: 0 }).y, img.naturalWidth * scale, img.naturalHeight * scale);
    const q = corners.map(toS);
    // dim the photo outside the marked area (the ground round the photo is the page's)
    g.beginPath();
    g.rect(toS({ x: 0, y: 0 }).x, toS({ x: 0, y: 0 }).y, img.naturalWidth * scale, img.naturalHeight * scale);
    q.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.fillStyle = "rgba(30, 20, 10, 0.45)";
    g.fill("evenodd");
    if (h) {
      const cell = Math.min(...[0, 1, 2, 3].map((i) => Math.hypot(q[(i + 1) % 4]!.x - q[i]!.x, q[(i + 1) % 4]!.y - q[i]!.y) / (i % 2 ? rows : cols)));
      g.lineWidth = 1;
      if (cell > 6) {
        g.strokeStyle = "rgba(0, 170, 255, 0.55)";
        drawGrid(g, h, cols, rows, toS, true);
      }
      g.strokeStyle = "rgba(0, 140, 255, 0.95)";
      g.lineWidth = 1.5;
      drawGrid(g, h, cols, rows, toS, false);
    }
    g.strokeStyle = valid ? theme.accent : "#d00";
    g.lineWidth = 2;
    g.beginPath();
    q.forEach((p, i) => (i ? g.lineTo(p.x, p.y) : g.moveTo(p.x, p.y)));
    g.closePath();
    g.stroke();
  };
  scene(screen, k);
  corners.forEach((p, i) => {
    const q = screen(p);
    g.beginPath();
    g.arc(q.x, q.y, HANDLE_R, 0, Math.PI * 2);
    g.fillStyle = i === active ? theme.accent : "#fff";
    g.fill();
    g.lineWidth = 2;
    g.strokeStyle = theme.accent;
    g.stroke();
  });
  // loupe: the active corner magnified, placed in the corner of the view away from it
  if (active !== null && dragging) {
    const p = screen(corners[active]!), left = p.x > size.w / 2, top = p.y > size.h / 2;
    const cx = left ? LOUPE_R + 16 : size.w - LOUPE_R - 16, cy = top ? LOUPE_R + 16 : size.h - LOUPE_R - 16, z = k * LOUPE_ZOOM;
    g.save();
    g.beginPath();
    g.arc(cx, cy, LOUPE_R, 0, Math.PI * 2);
    g.fillStyle = "#fff";
    g.fill();
    g.clip();
    const c0 = corners[active]!;
    scene((pt) => ({ x: cx + (pt.x - c0.x) * z, y: cy + (pt.y - c0.y) * z }), z);
    g.strokeStyle = theme.accent;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(cx - 12, cy); g.lineTo(cx + 12, cy); g.moveTo(cx, cy - 12); g.lineTo(cx, cy + 12);
    g.stroke();
    g.restore();
    g.beginPath();
    g.arc(cx, cy, LOUPE_R, 0, Math.PI * 2);
    g.lineWidth = 3;
    g.strokeStyle = "#fff";
    g.stroke();
    g.lineWidth = 1.5;
    g.strokeStyle = theme.accent;
    g.stroke();
  }
}
