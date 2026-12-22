import type { Point, Rect, Size } from "../pattern/types";

/** Four corners of an area on a photo, in photo pixels: top-left, top-right, bottom-right, bottom-left. */
export type Quad = [Point, Point, Point, Point];

/**
 * How a straightened underlay was made (SPEC §15.15): the original photo, where the user put the 4 corners on it
 * and what they stand for — `cols`×`rows` cells whose top-left corner is chart grid point `at`.
 */
export interface Straighten {
  source: string;
  sourceW: number;
  sourceH: number;
  corners: Quad;
  cols: number;
  rows: number;
  at: Point;
}

/** A page's own placement, kept while another page of the PDF is shown (SPEC §15.41). */
export interface PagePlace {
  imageW: number;
  imageH: number;
  crop: Rect;
  rect: Rect;
  rotation?: number;
  /** Straightened: how (the page is drawn again, then straightened the same way). */
  straighten?: Omit<Straighten, "source">;
}

/**
 * The underlay is a page of a PDF (SPEC §15.41). The PDF (`source`) is the stored picture; the page shown (`image`,
 * and `straighten.source`) is drawn from it — kept in this browser only, drawn again wherever it's missing.
 * Pages count from 1.
 */
export interface PdfPages {
  source: string;
  page: number;
  pages: number;
  /** Pages placed before, by page number (the page shown is in the underlay itself). */
  places?: Record<string, PagePlace>;
}

/**
 * A reference image placed on the chart (SPEC §15.15). `crop` is in image pixels, `rect` in grid units.
 * `image` (and `straighten.source`) refer to stored pictures — ids in the browser, data URLs inside a .json file.
 */
export interface UnderlayData {
  image: string;
  imageW: number;
  imageH: number;
  crop: Rect;
  rect: Rect;
  opacity: number;
  /** true: drawn under the stitches and untouchable; false: edit mode. */
  behind: boolean;
  visible: boolean;
  tool: "move" | "crop";
  straighten?: Straighten;
  /** Small clockwise turn in degrees around the middle of `rect`, for slightly tilted scans (±ROTATION_MAX). */
  rotation?: number;
  /** A page of a PDF (SPEC §15.41). */
  pdf?: PdfPages;
}

/** The photo behind the chart is being edited: it's shown, and in front of the pointer. */
export const isEditingPhoto = (u: UnderlayData | null | undefined): boolean => !!u && u.visible && !u.behind;

/** The placement of the page shown, to keep while another page is (SPEC §15.41). */
export function placeOf(u: UnderlayData): PagePlace {
  const { imageW, imageH, crop, rect, rotation, straighten } = u;
  const s = straighten && { sourceW: straighten.sourceW, sourceH: straighten.sourceH, corners: straighten.corners, cols: straighten.cols, rows: straighten.rows, at: straighten.at };
  return { imageW, imageH, crop, rect, ...(rotation ? { rotation } : {}), ...(s ? { straighten: s } : {}) };
}

/** One click of a rotate button, in degrees; and the most an underlay may be turned. */
export const ROTATION_STEP = 0.2, ROTATION_MAX = 45;

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w" | "inside";

const MIN = 1;

/** The visible part scaled to fit the chart, aspect kept, centred. */
export function fitToChart(crop: Rect, chart: Size): Rect {
  const s = Math.min(chart.w / crop.w, chart.h / crop.h);
  const w = crop.w * s, h = crop.h * s;
  return { x: (chart.w - w) / 2, y: (chart.h - h) / 2, w, h };
}

export function newUnderlay(image: string, imageW: number, imageH: number, chart: Size): UnderlayData {
  const crop = { x: 0, y: 0, w: imageW, h: imageH };
  return { image, imageW, imageH, crop, rect: fitToChart(crop, chart), opacity: 0.5, behind: false, visible: true, tool: "move" };
}

/** Starting corners for the straighten editor: the previous ones, or a slightly inset rectangle. */
export const defaultCorners = (w: number, h: number): Quad => {
  const dx = w * 0.08, dy = h * 0.08;
  return [{ x: dx, y: dy }, { x: w - dx, y: dy }, { x: w - dx, y: h - dy }, { x: dx, y: h - dy }];
};

/** Output size of a straightened image: about as sharp as the photo, at most `max` px on the longer side. */
export function straightenedSize(s: Pick<Straighten, "corners" | "cols" | "rows">, max = 4096): { w: number; h: number } {
  const [a, b, c, d] = s.corners, len = (p: Point, q: Point) => Math.hypot(q.x - p.x, q.y - p.y);
  const perCell = Math.max((len(a, b) + len(d, c)) / 2 / s.cols, (len(a, d) + len(b, c)) / 2 / s.rows);
  const k = Math.min(Math.max(perCell, 4), max / Math.max(s.cols, s.rows));
  return { w: Math.max(1, Math.round(s.cols * k)), h: Math.max(1, Math.round(s.rows * k)) };
}

/** Which handle (or the inside) is under a point; `tol` is the grab distance in grid units. */
export function handleAt(r: Rect, p: Point, tol: number): Handle | null {
  const near = (a: number, b: number) => Math.abs(a - b) <= tol;
  const inX = p.x >= r.x - tol && p.x <= r.x + r.w + tol, inY = p.y >= r.y - tol && p.y <= r.y + r.h + tol;
  if (!inX || !inY) return null;
  const left = near(p.x, r.x), right = near(p.x, r.x + r.w), top = near(p.y, r.y), bottom = near(p.y, r.y + r.h);
  const midX = near(p.x, r.x + r.w / 2), midY = near(p.y, r.y + r.h / 2);
  if (top && left) return "nw";
  if (top && right) return "ne";
  if (bottom && right) return "se";
  if (bottom && left) return "sw";
  if (top && midX) return "n";
  if (bottom && midX) return "s";
  if (left && midY) return "w";
  if (right && midY) return "e";
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h ? "inside" : null;
}

/**
 * The edit frame's side or corner within `tol` of `p` — a band along the whole outline, inside and outside it
 * (the sides work as rulers); never "inside". Corners win where two sides meet; in a small frame the nearer side wins.
 */
export function frameHandleAt(r: Rect, p: Point, tol: number): Exclude<Handle, "inside"> | null {
  const dw = Math.abs(p.x - r.x), de = Math.abs(p.x - r.x - r.w), dn = Math.abs(p.y - r.y), ds = Math.abs(p.y - r.y - r.h);
  const inX = p.x >= r.x - tol && p.x <= r.x + r.w + tol, inY = p.y >= r.y - tol && p.y <= r.y + r.h + tol;
  if (!inX || !inY) return null;
  const west = dw <= tol && dw <= de, east = de <= tol && de < dw, north = dn <= tol && dn <= ds, south = ds <= tol && ds < dn;
  const v = north ? "n" : south ? "s" : "", h = west ? "w" : east ? "e" : "";
  return ((v + h) as Exclude<Handle, "inside">) || null;
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Result of dragging `handle` by (dx, dy) grid units from the state `u` had when the drag started.
 * Move & resize: corners keep the aspect ratio unless `free`. Crop: trims the visible part; position and
 * scale of what stays visible do not change, and the crop never passes the image edges.
 */
export function dragUnderlay(u: UnderlayData, handle: Handle, dx: number, dy: number, free: boolean): Pick<UnderlayData, "crop" | "rect"> {
  if (handle === "inside" || !u.rotation) return dragUnturned(u, handle, dx, dy, free);
  // turned: drag in the image's own frame, then put the opposite side or corner back where it was
  const a = -rad(u), d = { x: dx * Math.cos(a) - dy * Math.sin(a), y: dx * Math.sin(a) + dy * Math.cos(a) };
  const west = handle.includes("w"), east = handle.includes("e"), north = handle.startsWith("n"), south = handle.startsWith("s");
  const fx = west ? 1 : east ? 0 : 0.5, fy = north ? 1 : south ? 0 : 0.5;
  const fixedPx = { x: u.crop.x + fx * u.crop.w, y: u.crop.y + fy * u.crop.h }, fixedAt = imageToGrid(u, fixedPx);
  const next = { ...u, ...dragUnturned(u, handle, d.x, d.y, free) };
  const pinned = pinImagePoint(next, fixedPx, fixedAt);
  return { crop: pinned.crop, rect: pinned.rect };
}

function dragUnturned(u: UnderlayData, handle: Handle, dx: number, dy: number, free: boolean): Pick<UnderlayData, "crop" | "rect"> {
  const { rect: r, crop: c } = u;
  if (handle === "inside") return { crop: c, rect: { ...r, x: r.x + dx, y: r.y + dy } };
  const west = handle.includes("w"), east = handle.includes("e"), north = handle.startsWith("n"), south = handle.startsWith("s");

  if (u.tool === "crop") {
    const sx = r.w / c.w, sy = r.h / c.h;
    let { x: left, y: top } = r, right = r.x + r.w, bottom = r.y + r.h;
    if (west) left = clamp(left + dx, r.x - c.x * sx, right - MIN);
    if (east) right = clamp(right + dx, left + MIN, r.x + (u.imageW - c.x) * sx);
    if (north) top = clamp(top + dy, r.y - c.y * sy, bottom - MIN);
    if (south) bottom = clamp(bottom + dy, top + MIN, r.y + (u.imageH - c.y) * sy);
    const crop = { x: c.x + (left - r.x) / sx, y: c.y + (top - r.y) / sy, w: (right - left) / sx, h: (bottom - top) / sy };
    return { crop, rect: { x: left, y: top, w: right - left, h: bottom - top } };
  }

  return { crop: c, rect: resizeRect(r, handle, dx, dy, free, MIN) };
}

/**
 * `r` with the side or corner `handle` dragged by (dx, dy); the opposite side stays put. Corners keep the aspect
 * ratio unless `free`; nothing gets smaller than `min`. Same units in and out (grid units or screen px).
 */
export function resizeRect(r: Rect, handle: Exclude<Handle, "inside">, dx: number, dy: number, free: boolean, min: number): Rect {
  const west = handle.includes("w"), east = handle.includes("e"), north = handle.startsWith("n"), south = handle.startsWith("s");
  let w = r.w + (east ? dx : west ? -dx : 0), h = r.h + (south ? dy : north ? -dy : 0);
  const corner = (west || east) && (north || south);
  if (corner && !free) {
    const aspect = r.h / r.w;
    w = Math.max(min, Math.abs(dx) >= Math.abs(dy) ? w : h / aspect);
    h = w * aspect;
    if (h < min) { h = min; w = h / aspect; }
  }
  w = Math.max(min, w);
  h = Math.max(min, h);
  return { x: west ? r.x + r.w - w : r.x, y: north ? r.y + r.h - h : r.y, w, h };
}

const rad = (u: UnderlayData) => ((u.rotation ?? 0) * Math.PI) / 180;
const turn = (p: Point, c: Point, a: number): Point => {
  const cos = Math.cos(a), sin = Math.sin(a), dx = p.x - c.x, dy = p.y - c.y;
  return { x: c.x + dx * cos - dy * sin, y: c.y + dx * sin + dy * cos };
};
const middle = (r: Rect): Point => ({ x: r.x + r.w / 2, y: r.y + r.h / 2 });

/** A grid point in the image's own unturned frame (where `rect`, handles and crop are defined). */
export const toLocal = (u: UnderlayData, p: Point): Point => turn(p, middle(u.rect), -rad(u));

/** Where a pixel of the image (`px` in image pixels) is on the chart, in grid units, turn included. */
export function imageToGrid(u: UnderlayData, px: Point): Point {
  const { rect: r, crop: c } = u;
  return turn({ x: r.x + ((px.x - c.x) * r.w) / c.w, y: r.y + ((px.y - c.y) * r.h) / c.h }, middle(r), rad(u));
}

/** The image pixel under a grid point. */
export function gridToImage(u: UnderlayData, p: Point): Point {
  const { rect: r, crop: c } = u, l = toLocal(u, p);
  return { x: c.x + ((l.x - r.x) * c.w) / r.w, y: c.y + ((l.y - r.y) * c.h) / r.h };
}

/**
 * `u` moved so that image pixel `px` lands on grid point `at` again. Every resize, crop, stretch and turn ends with
 * this: the point that should stay put (the opposite side, the pinned side, the pivot) is put back exactly.
 */
export function pinImagePoint(u: UnderlayData, px: Point, at: Point): UnderlayData {
  const now = imageToGrid(u, px);
  return { ...u, rect: { ...u.rect, x: u.rect.x + at.x - now.x, y: u.rect.y + at.y - now.y } };
}

/** Turned by `deg` degrees around grid point `pivot` (the image point there stays put); kept within ±ROTATION_MAX. */
export function rotateUnderlay(u: UnderlayData, deg: number, pivot: Point): UnderlayData {
  const px = gridToImage(u, pivot);
  const rotation = Math.round(Math.max(-ROTATION_MAX, Math.min(ROTATION_MAX, (u.rotation ?? 0) + deg)) * 1000) / 1000;
  return pinImagePoint({ ...u, rotation }, px, pivot);
}

/** The axis-aligned box around the turned image, in grid units. */
export function turnedBounds(u: UnderlayData): Rect {
  const r = u.rect, c = middle(r), a = rad(u);
  const pts = [{ x: r.x, y: r.y }, { x: r.x + r.w, y: r.y }, { x: r.x + r.w, y: r.y + r.h }, { x: r.x, y: r.y + r.h }].map((p) => turn(p, c, a));
  const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y);
  return { x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs), h: Math.max(...ys) - Math.min(...ys) };
}

/**
 * The zoomed-in edit frame is needed when the image covers the middle of the view and any control a corner can't
 * stand in for — a side's middle handle, a rotate button — is out of reach. `view` is the visible chart area and
 * `controls` those controls' places, in grid units.
 */
export function frameNeeded(img: Rect, view: Rect, controls: Point[]): boolean {
  const cx = view.x + view.w / 2, cy = view.y + view.h / 2;
  if (cx < img.x || cx > img.x + img.w || cy < img.y || cy > img.y + img.h) return false;
  return controls.some((p) => !(p.x > view.x && p.x < view.x + view.w && p.y > view.y && p.y < view.y + view.h));
}

/** Show the whole image again; the part that was visible stays exactly where it was. */
export function resetCrop(u: UnderlayData): Pick<UnderlayData, "crop" | "rect"> {
  const sx = u.rect.w / u.crop.w, sy = u.rect.h / u.crop.h;
  return {
    crop: { x: 0, y: 0, w: u.imageW, h: u.imageH },
    rect: { x: u.rect.x - u.crop.x * sx, y: u.rect.y - u.crop.y * sy, w: u.imageW * sx, h: u.imageH * sy },
  };
}

const isPoint = (v: unknown): v is Point => !!v && Number.isFinite((v as Point).x) && Number.isFinite((v as Point).y);
const isRect = (v: unknown): v is Rect => !!v && ["x", "y", "w", "h"].every((k) => Number.isFinite((v as Record<string, number>)[k]));

function cleanStraighten(raw: unknown): Straighten | undefined {
  const s = raw as (Partial<Straighten> & { src?: string }) | null;
  const source = s?.source ?? s?.src;
  if (!s || typeof source !== "string" || !source || !Array.isArray(s.corners) || s.corners.length !== 4 || !s.corners.every(isPoint)) return undefined;
  if (!(Number(s.cols) >= 1) || !(Number(s.rows) >= 1) || !(Number(s.sourceW) > 0) || !(Number(s.sourceH) > 0) || !isPoint(s.at)) return undefined;
  return { source, sourceW: Number(s.sourceW), sourceH: Number(s.sourceH), corners: s.corners as Quad, cols: Math.round(Number(s.cols)), rows: Math.round(Number(s.rows)), at: s.at };
}

function cleanPlace(raw: unknown): PagePlace | null {
  const p = raw as Partial<PagePlace> | null;
  if (!p || !isRect(p.rect) || !isRect(p.crop) || !(Number(p.imageW) > 0) || !(Number(p.imageH) > 0)) return null;
  const s = p.straighten && cleanStraighten({ ...p.straighten, source: "-" });
  return {
    imageW: Number(p.imageW), imageH: Number(p.imageH), crop: p.crop, rect: p.rect,
    ...(Number.isFinite(p.rotation) && p.rotation ? { rotation: clamp(Number(p.rotation), -ROTATION_MAX, ROTATION_MAX) } : {}),
    ...(s ? { straighten: { sourceW: s.sourceW, sourceH: s.sourceH, corners: s.corners, cols: s.cols, rows: s.rows, at: s.at } } : {}),
  };
}

/** A PDF's pages as stored, or undefined. Files name the PDF `src` (a data URL). */
export function cleanPdfPages(raw: unknown): PdfPages | undefined {
  const d = raw as (Partial<PdfPages> & { src?: string }) | null;
  const source = d?.source ?? d?.src;
  const pages = Math.round(Number(d?.pages));
  if (!d || typeof source !== "string" || !source || !(pages >= 1)) return undefined;
  const places: Record<string, PagePlace> = {};
  for (const [k, v] of Object.entries(d.places ?? {})) {
    const p = cleanPlace(v);
    if (p && Number(k) >= 1 && Number(k) <= pages) places[k] = p;
  }
  return { source, page: Math.min(pages, Math.max(1, Math.round(Number(d.page)) || 1)), pages, ...(Object.keys(places).length ? { places } : {}) };
}

/** Validates an underlay read from a file or storage. Files (and older storage) name the picture `src`. */
export function cleanUnderlay(raw: unknown): UnderlayData | null {
  const u = raw as (Partial<UnderlayData> & { src?: string }) | null;
  const image = u?.image ?? u?.src;
  const pdf = cleanPdfPages(u?.pdf);
  // a page of a PDF may come without its picture: it's drawn when shown (SPEC §15.41)
  if (!u || typeof image !== "string" || (!image && !pdf) || !isRect(u.rect) || !isRect(u.crop) || !(Number(u.imageW) > 0) || !(Number(u.imageH) > 0)) return null;
  const straighten = cleanStraighten(u.straighten);
  return {
    image, imageW: Number(u.imageW), imageH: Number(u.imageH), crop: u.crop, rect: u.rect,
    opacity: clamp(Number(u.opacity) || 0.5, 0.1, 1), behind: !!u.behind, visible: u.visible !== false, tool: u.tool === "crop" ? "crop" : "move",
    ...(straighten && { straighten }),
    ...(Number.isFinite(u.rotation) && u.rotation && { rotation: clamp(Number(u.rotation), -ROTATION_MAX, ROTATION_MAX) }),
    ...(pdf ? { pdf } : {}),
  };
}
