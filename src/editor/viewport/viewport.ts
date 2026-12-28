import type { Point, Rect } from "@/core/pattern/types";
import type { EditorStore } from "../store/editorStore";

const MIN_ZOOM = 2, MAX_ZOOM = 60, MAX_FIT_ZOOM = 40;
/** Zoom per wheel delta unit: a mouse notch is ~100 units, a trackpad pinch sends many small deltas. */
const WHEEL_SPEED = 0.0025, PINCH_SPEED = 0.012;

export type WheelLike = { deltaX: number; deltaY: number; deltaMode: number; ctrlKey: boolean; metaKey: boolean; shiftKey: boolean };

/** How long after a trackpad's own small steps a big step still belongs to the same two-finger move (ms). */
const TRACKPAD_HOLD = 300;

/**
 * What a wheel event means on a zoomable picture (the chart, a photo window): a trackpad pinch (it arrives as Ctrl +
 * small pixel deltas), Ctrl/⌘ + wheel or a real mouse wheel zooms by `zoom`; two fingers on a trackpad move by
 * (dx, dy); Shift + wheel moves sideways. `trackpad`: a trackpad gesture is under way — then a big whole-number step
 * is several of its steps that the browser bundled while the page was busy, not a mouse wheel notch.
 */
export function wheelGesture(e: WheelLike, trackpad = false): { zoom: number; dx: 0; dy: 0 } | { zoom: 0; dx: number; dy: number } {
  const mouseWheel = e.deltaMode !== 0 || (!trackpad && e.deltaX === 0 && Math.abs(e.deltaY) >= 50 && Number.isInteger(e.deltaY));
  if (e.ctrlKey || e.metaKey || (mouseWheel && !e.shiftKey)) {
    const pinch = !mouseWheel && e.deltaMode === 0;
    const d = Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 33 : 1)));
    return { zoom: Math.exp(-d * (pinch ? PINCH_SPEED : WHEEL_SPEED)), dx: 0, dy: 0 };
  }
  if (e.shiftKey && !e.deltaX) return { zoom: 0, dx: -e.deltaY, dy: 0 };
  return { zoom: 0, dx: -e.deltaX, dy: -e.deltaY };
}

/**
 * Reads wheel events one after another, remembering whether a trackpad is in use: once its small steps arrive, the
 * gesture stays a two-finger move. Without it a step bundled during a short pause looked like a mouse wheel notch,
 * and the chart suddenly zoomed in the middle of a move.
 */
export class WheelReader {
  private trackpadAt = -Infinity;

  read(e: WheelLike, now = Date.now()) {
    const g = wheelGesture(e, now - this.trackpadAt < TRACKPAD_HOLD);
    // a trackpad's own steps: small or fractional, often sideways too (a pinch's are small as well)
    const small = e.deltaMode === 0 && (e.deltaX !== 0 || Math.abs(e.deltaY) < 50 || !Number.isInteger(e.deltaY));
    if (small || (g.zoom === 0 && now - this.trackpadAt < TRACKPAD_HOLD)) this.trackpadAt = now;
    return g;
  }
}

/** Zoom and pan of the chart canvas (SPEC §5.1). Screen points are relative to the canvas element. */
export class ViewportService {
  private wheelReader = new WheelReader();
  width = 0;
  height = 0;

  constructor(private store: EditorStore, private ruler: number) {}

  setSize(width: number, height: number) {
    this.width = width;
    this.height = height;
  }

  toGrid(sx: number, sy: number): Point {
    const { zoom, offX, offY } = this.store.getState().viewport;
    return { x: (sx - this.ruler - offX) / zoom, y: (sy - this.ruler - offY) / zoom };
  }

  toScreen(p: Point): Point {
    const { zoom, offX, offY } = this.store.getState().viewport;
    return { x: this.ruler + offX + p.x * zoom, y: this.ruler + offY + p.y * zoom };
  }

  /** The visible chart area (right of and below the rulers) in grid units. */
  visibleGrid(): Rect {
    const a = this.toGrid(this.ruler, this.ruler), b = this.toGrid(this.width, this.height);
    return { x: a.x, y: a.y, w: b.x - a.x, h: b.y - a.y };
  }

  /** The middle of the visible chart area, in canvas pixels. */
  centreOnScreen(): Point {
    return { x: (this.width + this.ruler) / 2, y: (this.height + this.ruler) / 2 };
  }

  toCell(sx: number, sy: number): Point {
    const g = this.toGrid(sx, sy);
    return { x: Math.floor(g.x), y: Math.floor(g.y) };
  }

  fit() {
    const { doc } = this.store.getState();
    const z = Math.min((this.width - this.ruler - 30) / doc.w, (this.height - this.ruler - 30) / doc.h);
    const zoom = Math.max(MIN_ZOOM, Math.min(MAX_FIT_ZOOM, Math.floor(z * 2) / 2 || MIN_ZOOM));
    this.store.setState({ viewport: { zoom, offX: (this.width - this.ruler - doc.w * zoom) / 2, offY: (this.height - this.ruler - doc.h * zoom) / 2 } });
  }

  zoomAt(factor: number, sx = this.width / 2, sy = this.height / 2) {
    const { zoom, offX, offY } = this.store.getState().viewport;
    const nz = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, zoom * factor));
    const wx = (sx - this.ruler - offX) / zoom, wy = (sy - this.ruler - offY) / zoom;
    this.store.setState({ viewport: { zoom: nz, offX: sx - this.ruler - wx * nz, offY: sy - this.ruler - wy * nz } });
  }

  panBy(dx: number, dy: number) {
    const v = this.store.getState().viewport;
    this.store.setState({ viewport: { ...v, offX: v.offX + dx, offY: v.offY + dy } });
  }

  setOffset(offX: number, offY: number) {
    this.store.setState({ viewport: { ...this.store.getState().viewport, offX, offY } });
  }

  /** A move asked with a button: the view glides there (`move` sets it at once, as ever). */
  glide(move: () => void) {
    const from = this.store.getState().viewport;
    move();
    this.store.setState({ glide: { from, to: this.store.getState().viewport, at: Date.now() } });
  }

  /** A press on the chart: it is where it was going, at once. */
  endGlide() {
    if (this.store.getState().glide) this.store.setState({ glide: null });
  }

  /** Centre a cell on screen, zooming in if it would be too small to see. */
  centreOn(cell: number, flashMs = 900) {
    const { doc, viewport } = this.store.getState();
    const zoom = Math.max(viewport.zoom, 10);
    const x = cell % doc.w, y = (cell / doc.w) | 0;
    this.glide(() => this.store.setState({ viewport: { zoom, offX: (this.width - this.ruler) / 2 - (x + 0.5) * zoom, offY: (this.height - this.ruler) / 2 - (y + 0.5) * zoom } }));
    this.store.setState({ flash: { cell, until: Date.now() + flashMs } });
  }

  /** Mouse wheel: real wheels and Ctrl/⌘ zoom, trackpads pan (SPEC §5.1). */
  wheel(e: WheelLike, sx: number, sy: number) {
    const g = this.wheelReader.read(e);
    if (g.zoom) this.zoomAt(g.zoom, sx, sy);
    else this.panBy(g.dx, g.dy);
  }

  get percent() {
    return Math.round((this.store.getState().viewport.zoom / 12) * 100);
  }
}
