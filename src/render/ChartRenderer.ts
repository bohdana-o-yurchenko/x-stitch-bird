import { clothColour } from "@/core/pattern/cloth";
import type { ChartGroup } from "@/core/pattern/groups";
import { rulerLabels } from "@/core/grid/numbering";
import type { Palette } from "@/core/pattern/palette";
import type { KeyIndex, Knot, PartialStitch, Pattern, Point, Rect, Segment, SpecialStitch } from "@/core/pattern/types";
import { ContentTracker } from "./contentTracker";
import type { MirrorMode } from "@/core/transform/mirror";
import { partialKind } from "@/core/stitches/partialKinds";
import { drawCells, drawGrid, drawLines, drawUnderlay, turnAround, viewStyle, type ChartFrame, type ChartView, type UnderlayView } from "./chart";
import { glideAt, ringAt } from "./motion";
import { beadPath, drawBackstitch, drawBeadCell, drawKnot, drawPartial, drawStitchCell } from "./primitives/cells";
import { font, type CanvasTheme } from "./theme";

export interface Viewport {
  zoom: number;
  offX: number;
  offY: number;
}

export type PickerHighlight =
  | { kind: "knot"; point: Knot; key: KeyIndex }
  | { kind: "segment"; segment: Segment; key: KeyIndex }
  | { kind: "special"; special: SpecialStitch; lines: Segment[]; key: KeyIndex }
  | { kind: "bead" | "stitch"; cell: number; key: KeyIndex }
  | { kind: "partial"; cell: number; stitch: PartialStitch; key: KeyIndex };

/** Everything the screen shows, prepared by the editor. Drawing never reads editor state directly. */
export interface ChartScene {
  pattern: Pattern;
  palette: Palette;
  view: ChartView;
  /** The look's tone for a cloth without a colour of its own. */
  cloth?: string;
  viewport: Viewport;
  mirror: MirrorMode;
  /** Hover square: cell and brush size; null hides it. */
  hover: { x: number; y: number; size: number } | null;
  pickerHighlight: PickerHighlight | null;
  preview: { cells: number[]; key: KeyIndex } | null;
  partialPreview: { cell: number; stitch: PartialStitch } | null;
  knotPreview: { point: Point; key: KeyIndex } | null;
  /** Lines a press would add (a special stitch under the pointer). */
  linePreview?: { lines: Segment[]; key: KeyIndex } | null;
  chain: { last: Point; hover: Point | null; key: KeyIndex } | null;
  hoverPoint: Point | null;
  selection: { mask: Uint8Array; bounds: Rect } | null;
  floating: { pattern: Pattern; palette: Palette; at: Point } | null;
  marquee: Rect | null;
  eraseHighlight: Segment[] | null;
  /** Knots and beads between cells the eraser would take. */
  eraseKnots?: Knot[] | null;
  flash: { cell: number; until: number } | null;
  /** A button moved the view: from where, to where (only while that is still the view) and when. */
  glide?: { from: Viewport; to: Viewport; at: number } | null;
  /** Behind: drawn under the stitches. Editing: drawn on top with handles. */
  underlay: (UnderlayView & { editing: boolean }) | null;
  /** Zoomed-in edit frame for the underlay, in canvas px (SPEC §15.15). */
  underlayFrame: Rect | null;
  /** The frame's side ("n", "e", …) or corner ("ne", …) to highlight. */
  underlayHot: string | null;
  /** ↺ ↻ buttons for the underlay, in canvas px. */
  underlayButtons: { x: number; y: number; dir: -1 | 1 }[];
  /** Only this entry at full strength, the rest faded (stitch highlighting). */
  highlight: KeyIndex | null;
  /** Kinds of stitches not drawn (SPEC §15.16). */
  hidden?: readonly ChartGroup[];
  /** Chart checks: every finding's cells (thin outline), the current one's cells (a ring). */
  checks: { all: number[][]; current: number[] | null } | null;
  /** Symbol matching: the block (outlined; `chosen` once read) and its proposals, drawn faintly. */
  match: { block: Rect; chosen: boolean; ghosts: Pattern | null; view: ChartView } | null;
}

export const RULER_SIZE = 26;

/** A canvas the size of the chart canvas, holding the stitched chart between frames. */
export type LayerCanvas = { width: number; height: number; getContext(id: "2d"): unknown };

/** What the cached chart image depends on besides the pattern's content: any change redraws all of it. */
interface ContentKey {
  pattern: Pattern;
  w: number;
  h: number;
  /** The fabric's colour: changed in place on the same pattern (B51 — it showed only after the next pan or zoom). */
  fabric: string;
  palette: Palette;
  view: ChartView;
  zoom: number;
  offX: number;
  offY: number;
  hidden: string;
  highlight: KeyIndex | null;
  underlay: string;
  image: CanvasImageSource | null;
  theme: CanvasTheme;
  width: number;
  height: number;
  dpr: number;
}

const defaultLayer = (): LayerCanvas => (typeof OffscreenCanvas !== "undefined" ? new OffscreenCanvas(1, 1) : document.createElement("canvas"));

/** Cells around a redrawn area that may reach into it: bugle beads, knots, thick lines, symbol halos. */
const reachCells = (z: number) => Math.ceil(Math.max(3 * z, 12) / z);

/**
 * The chart on screen. The stitched chart (fabric, image behind, stitches, grid, lines) is kept in an offscreen
 * image and redrawn only where the pattern changed — tiles of cells after an edit, the uncovered strip after
 * panning, all of it after zooming or a change of view. Every frame copies it and draws what moves on top: hover,
 * previews, selection, underlay handles, rulers (archive/ARCHITECTURE-REVIEW §1).
 */
export class ChartRenderer {
  private g: CanvasRenderingContext2D;
  private width = 0;
  private height = 0;
  private dpr = 1;
  private frameRequested = false;
  private ants = 0;
  private tickTimer: ReturnType<typeof setTimeout> | null = null;
  private layer: LayerCanvas;
  private lg: CanvasRenderingContext2D;
  /**
   * The other copy of the cached chart: panning copies the chart into it, moved, and the two swap. Never a canvas drawn
   * onto itself — Safari garbles that (the chart broke while panning until a zoom drew it all again).
   */
  private spare: LayerCanvas;
  private sg: CanvasRenderingContext2D;
  private key: ContentKey | null = null;
  private tracker = new ContentTracker();

  constructor(private canvas: HTMLCanvasElement, private theme: CanvasTheme, private getScene: () => ChartScene, makeLayer: () => LayerCanvas = defaultLayer) {
    this.g = canvas.getContext("2d")!;
    this.layer = makeLayer();
    this.lg = this.layer.getContext("2d") as CanvasRenderingContext2D;
    this.spare = makeLayer();
    this.sg = this.spare.getContext("2d") as CanvasRenderingContext2D;
  }

  resize(width: number, height: number, dpr: number) {
    this.width = width;
    this.height = height;
    this.dpr = dpr;
    this.canvas.width = this.layer.width = this.spare.width = Math.round(width * dpr);
    this.canvas.height = this.layer.height = this.spare.height = Math.round(height * dpr);
    this.key = null;
    this.draw();
  }

  setTheme(theme: CanvasTheme) {
    this.theme = theme;
    this.request();
  }

  /** Coalesces redraws into one animation frame. */
  request() {
    if (this.frameRequested) return;
    this.frameRequested = true;
    requestAnimationFrame(() => {
      this.frameRequested = false;
      this.draw();
    });
  }

  private frame(s: ChartScene): ChartFrame {
    const { zoom: z, offX, offY } = s.viewport, R = this.theme.rulers.size, p = s.pattern;
    const ox = offX + R, oy = offY + R;
    return {
      z, ox, oy,
      x0: Math.max(0, Math.floor(-offX / z)), y0: Math.max(0, Math.floor(-offY / z)),
      x1: Math.min(p.w, Math.ceil((this.width - ox) / z)), y1: Math.min(p.h, Math.ceil((this.height - oy) / z)),
    };
  }

  private contentKey(s: ChartScene): ContentKey {
    const u = s.underlay && !s.underlay.editing ? s.underlay : null;
    return {
      pattern: s.pattern, w: s.pattern.w, h: s.pattern.h, fabric: clothColour(s.pattern, s.cloth), palette: s.palette, view: s.view,
      zoom: s.viewport.zoom, offX: s.viewport.offX, offY: s.viewport.offY,
      hidden: (s.hidden ?? []).join(), highlight: s.highlight && s.palette[s.highlight] ? s.highlight : null,
      underlay: u ? JSON.stringify([u.crop, u.rect, u.opacity, u.rotation]) : "", image: u?.image ?? null,
      theme: this.theme, width: this.width, height: this.height, dpr: this.dpr,
    };
  }

  /** Brings the cached chart up to date: all of it, the strip uncovered by panning, or the tiles that changed. */
  private updateContent(s: ChartScene) {
    const key = this.contentKey(s), was = this.key;
    this.key = key;
    const all = { x: 0, y: 0, w: this.width, h: this.height };
    const same = (k: keyof ContentKey) => !!was && was[k] === key[k];
    const unchanged = (Object.keys(key) as (keyof ContentKey)[]).every((k) => k === "offX" || k === "offY" || same(k));
    const dx = key.offX - (was?.offX ?? 0), dy = key.offY - (was?.offY ?? 0);
    if (!unchanged) {
      this.tracker.reset(s.pattern);
      return this.paint(s, all);
    }
    if (dx || dy) {
      // panned: what was drawn moves along; only the uncovered strips are drawn (whole device pixels only)
      const ddx = dx * this.dpr, ddy = dy * this.dpr;
      if (Math.abs(ddx - Math.round(ddx)) > 1e-6 || Math.abs(ddy - Math.round(ddy)) > 1e-6 || Math.abs(dx) >= this.width || Math.abs(dy) >= this.height) {
        this.tracker.reset(s.pattern);
        return this.paint(s, all);
      }
      const sg = this.sg;
      sg.save();
      sg.setTransform(1, 0, 0, 1, 0, 0);
      sg.globalCompositeOperation = "copy";
      sg.drawImage(this.layer as CanvasImageSource, Math.round(ddx), Math.round(ddy));
      sg.restore();
      [this.layer, this.spare, this.lg, this.sg] = [this.spare, this.layer, sg, this.lg];
      // under the rulers the image holds no chart (they cover it): moved into view, it's drawn with the strip
      const R = this.theme.rulers.size;
      if (dx > 0) this.paint(s, { x: 0, y: 0, w: R + dx, h: this.height });
      if (dx < 0) this.paint(s, { x: this.width + dx, y: 0, w: -dx, h: this.height });
      if (dy > 0) this.paint(s, { x: 0, y: 0, w: this.width, h: R + dy });
      if (dy < 0) this.paint(s, { x: 0, y: this.height + dy, w: this.width, h: -dy });
    }
    const changes = this.tracker.changes(s.pattern);
    if (changes === "all") return this.paint(s, all);
    const { z, ox, oy } = this.frame(s);
    for (const c of changes) this.paint(s, { x: ox + c.x * z, y: oy + c.y * z, w: c.w * z, h: c.h * z });
  }

  /** Draws the chart afresh inside `area` (canvas px) of the cached image. */
  private paint(s: ChartScene, area: Rect) {
    const g = this.lg, d = this.dpr;
    // whole device pixels, so a redrawn area meets the rest without a seam
    const x0 = Math.max(0, Math.floor(area.x * d)), y0 = Math.max(0, Math.floor(area.y * d));
    const x1 = Math.min(this.layer.width, Math.ceil((area.x + area.w) * d)), y1 = Math.min(this.layer.height, Math.ceil((area.y + area.h) * d));
    if (x1 <= x0 || y1 <= y0) return;
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.beginPath();
    g.rect(x0, y0, x1 - x0, y1 - y0);
    g.clip();
    g.setTransform(d, 0, 0, d, 0, 0);
    // round the cloth it's see-through: the page's ground shows there
    g.clearRect(x0 / d, y0 / d, (x1 - x0) / d, (y1 - y0) / d);
    const full = this.frame(s), { z, ox, oy } = full, m = reachCells(z);
    const f: ChartFrame = {
      ...full,
      x0: Math.max(full.x0, Math.floor((x0 / d - ox) / z) - m), y0: Math.max(full.y0, Math.floor((y0 / d - oy) / z) - m),
      x1: Math.min(full.x1, Math.ceil((x1 / d - ox) / z) + m), y1: Math.min(full.y1, Math.ceil((y1 / d - oy) / z) + m),
    };
    this.drawContent(g, s, f);
    g.restore();
  }

  /** The stitched chart within frame `f`: fabric, image behind, cells, grid, lines (highlighting fades the rest). */
  private drawContent(g: CanvasRenderingContext2D, s: ChartScene, f: ChartFrame) {
    const t = this.theme, p = s.pattern;
    const style = { ...this.style(s), cloth: s.cloth };
    const behind = s.underlay && !s.underlay.editing ? s.underlay : undefined;
    const hl = s.highlight && s.palette[s.highlight] ? s.highlight : null;
    // highlighting: everything else is drawn faded, then the highlighted entry on top at full strength
    const others = hl ? s.palette.map((slot, k) => (k === hl ? undefined : slot)) : s.palette;
    const only = hl ? s.palette.map((slot, k) => (k === hl ? slot : undefined)) : null;
    if (hl) {
      drawCells(g, p, [], f, style, true, behind);
      g.globalAlpha = t.highlight.dimAlpha;
      drawCells(g, p, others, f, style, false);
      g.globalAlpha = 1;
      drawCells(g, p, only!, f, style, false);
    } else drawCells(g, p, s.palette, f, style, true, behind);
    drawGrid(g, p, f, t, s.view === "symbols");
    if (hl) {
      drawLines(g, p, others, f, style, t.highlight.dimAlpha);
      drawLines(g, p, only!, f, style);
    } else drawLines(g, p, s.palette, f, style);
  }

  private style(s: ChartScene) {
    const t = this.theme;
    return s.hidden?.length ? { ...viewStyle(s.view, t), hidden: new Set(s.hidden) } : viewStyle(s.view, t);
  }

  draw() {
    let s = this.getScene();
    const g = this.g, t = this.theme, p = s.pattern;
    // on the way there; any other move of the view since ends it
    const way = s.glide && s.glide.to === s.viewport ? (Date.now() - s.glide.at) / t.glide.ms : 1;
    if (way < 1) s = { ...s, viewport: glideAt(s.glide!.from, s.glide!.to, way) };
    this.updateContent(s);
    g.setTransform(1, 0, 0, 1, 0, 0);
    // the image is see-through round the cloth: the frame before would show there
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    g.drawImage(this.layer as CanvasImageSource, 0, 0);
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const f = this.frame(s), { z, ox, oy } = f, style = this.style(s);
    if (s.preview) {
      g.globalAlpha = t.preview.alpha;
      const slot = s.palette[s.preview.key];
      if (slot) {
        const ps = { ...style, showColour: true, showSymbol: false };
        for (const i of s.preview.cells) {
          const px = ox + (i % p.w) * z, py = oy + ((i / p.w) | 0) * z;
          if (slot.t === "bead") drawBeadCell(g, px, py, z, slot, ps);
          else drawStitchCell(g, px, py, z, slot, ps);
        }
      }
      g.globalAlpha = 1;
    }
    if (s.partialPreview) {
      const slot = s.palette[s.partialPreview.stitch.k], i = s.partialPreview.cell;
      g.globalAlpha = t.preview.alpha;
      if (slot) drawPartial(g, ox + (i % p.w) * z, oy + ((i / p.w) | 0) * z, z, s.partialPreview.stitch, slot, { ...style, showColour: true });
      g.globalAlpha = 1;
    }
    if (s.underlay?.editing) this.drawUnderlayEditor(s.underlay, p, f);
    if (s.underlayFrame) this.drawEditFrame(s.underlayFrame, s.underlayHot);
    for (const b of s.underlayButtons) this.drawRotateButton(b.x, b.y, b.dir);
    this.drawOverlays(s, f);
    this.drawRulers(s, f);
    const flashing = !!s.flash && s.flash.until > Date.now();
    if (way < 1 || (flashing && ringAt(Date.now() - (s.flash!.until - t.flash.durationMs), t.flash.ringMs))) this.request();
    if (s.selection || s.floating || flashing) this.tick(flashing ? 40 : 120);
  }

  /** One pending animation timer at most (marching ants, go-to flash). */
  private tick(ms: number) {
    if (this.tickTimer) return;
    this.tickTimer = setTimeout(() => {
      this.tickTimer = null;
      this.ants = (this.ants + 1) % 64;
      this.request();
    }, ms);
  }

  private drawOverlays(s: ChartScene, f: ChartFrame) {
    const g = this.g, t = this.theme, p = s.pattern, { z, ox, oy } = f;
    const cellRect = (i: number) => [ox + (i % p.w) * z, oy + ((i / p.w) | 0) * z] as const;

    if (z >= t.ambiguous.minZoom && p.layers.ambiguous.size) {
      g.fillStyle = t.accent;
      for (const i of p.layers.ambiguous) {
        const [px, py] = cellRect(i), c = z * t.ambiguous.corner;
        g.beginPath();
        g.moveTo(px + z - c, py);
        g.lineTo(px + z, py);
        g.lineTo(px + z, py + c);
        g.closePath();
        g.fill();
      }
    }
    if (s.eraseHighlight) this.lightUp(s.eraseHighlight, f);
    if (s.eraseKnots) {
      g.save();
      g.fillStyle = g.strokeStyle = t.eraser.highlight;
      g.lineWidth = Math.max(3, z * 0.12);
      for (const o of s.eraseKnots) {
        const slot = s.palette[o.k], cx = ox + o.x * z, cy = oy + o.y * z;
        if (slot?.bead && (slot.t === "bead" || slot.t === "combo")) beadPath(g, cx, cy, z, slot.bead.shape);
        else {
          g.beginPath();
          g.arc(cx, cy, Math.max(2, z * t.knots.radius) + 2, 0, Math.PI * 2);
        }
        g.fill();
        g.stroke();
      }
      g.restore();
    }
    if (s.chain && s.chain.hover) {
      const slot = s.palette[s.chain.key];
      if (slot) drawBackstitch(g, ox + s.chain.last.x * z, oy + s.chain.last.y * z, ox + s.chain.hover.x * z, oy + s.chain.hover.y * z, z, slot, viewStyle("both", t), t.preview.alpha);
    }
    if (s.linePreview) {
      const slot = s.palette[s.linePreview.key];
      if (slot) for (const l of s.linePreview.lines) drawBackstitch(g, ox + l.x1 * z, oy + l.y1 * z, ox + l.x2 * z, oy + l.y2 * z, z, slot, viewStyle(s.view, t), t.preview.alpha);
    }
    if (s.knotPreview) {
      const slot = s.palette[s.knotPreview.key];
      if (slot) drawKnot(g, ox + s.knotPreview.point.x * z, oy + s.knotPreview.point.y * z, z, slot, viewStyle(s.view, t), t.preview.alpha);
    }
    if (s.hoverPoint) {
      g.fillStyle = t.accent;
      g.beginPath();
      g.arc(ox + s.hoverPoint.x * z, oy + s.hoverPoint.y * z, Math.max(3, z * 0.12), 0, Math.PI * 2);
      g.fill();
    }
    if (s.chain) {
      g.strokeStyle = t.accent;
      g.lineWidth = 1.5;
      g.beginPath();
      g.arc(ox + s.chain.last.x * z, oy + s.chain.last.y * z, Math.max(4, z * 0.18), 0, Math.PI * 2);
      g.stroke();
    }
    if (s.mirror !== "off") {
      g.save();
      g.setLineDash([6, 4]);
      g.strokeStyle = t.accent;
      g.lineWidth = 2;
      g.beginPath();
      if (s.mirror !== "horizontal") { g.moveTo(ox + (p.w * z) / 2, oy); g.lineTo(ox + (p.w * z) / 2, oy + p.h * z); }
      if (s.mirror !== "vertical") { g.moveTo(ox, oy + (p.h * z) / 2); g.lineTo(ox + p.w * z, oy + (p.h * z) / 2); }
      g.stroke();
      g.restore();
    }
    if (s.selection) this.marchingAnts(s.selection.mask, p.w, p.h, ox, oy, z);
    if (s.floating) {
      const fp = s.floating.pattern, fo = { z, ox: ox + s.floating.at.x * z, oy: oy + s.floating.at.y * z, x0: 0, y0: 0, x1: fp.w, y1: fp.h };
      g.globalAlpha = t.selection.floatingAlpha;
      drawCells(g, fp, s.floating.palette, fo, viewStyle(s.view, t), false);
      drawLines(g, fp, s.floating.palette, fo, viewStyle(s.view, t));
      g.globalAlpha = 1;
      const mask = new Uint8Array(fp.w * fp.h).fill(1);
      this.marchingAnts(mask, fp.w, fp.h, fo.ox, fo.oy, z);
    }
    if (s.marquee) {
      g.save();
      g.setLineDash(t.selection.dash);
      g.strokeStyle = t.selection.ants[0];
      g.strokeRect(ox + s.marquee.x * z + 0.5, oy + s.marquee.y * z + 0.5, s.marquee.w * z, s.marquee.h * z);
      g.restore();
    }
    if (s.checks) this.drawFindings(s.checks, p, f);
    if (s.match) this.drawMatch(s.match, s, f);
    if (s.flash && s.flash.until > Date.now()) {
      const [px, py] = cellRect(s.flash.cell), left = s.flash.until - Date.now();
      const around = (gap: number, alpha: number) => {
        g.globalAlpha = alpha;
        for (const [colour, width] of [[t.flash.halo, 5], [t.accent, 2.5]] as const) {
          g.strokeStyle = colour;
          g.lineWidth = width;
          g.strokeRect(px - gap, py - gap, z + gap * 2, z + gap * 2);
        }
      };
      // the cell's own outline stays a moment after the ring has closed on it
      around(0, Math.min(1, left / 300));
      const ring = ringAt(t.flash.durationMs - left, t.flash.ringMs);
      if (ring) around(ring.gap * z, ring.alpha);
      g.globalAlpha = 1;
    }
    if (s.hover && s.hover.x >= 0 && s.hover.y >= 0 && s.hover.x < p.w && s.hover.y < p.h) {
      const o = Math.floor((s.hover.size - 1) / 2);
      g.strokeStyle = t.accent;
      g.lineWidth = 3;
      g.strokeRect(ox + (s.hover.x - o) * z + 1, oy + (s.hover.y - o) * z + 1, s.hover.size * z - 2, s.hover.size * z - 2);
    }
    if (s.pickerHighlight) this.drawPickerHighlight(s.pickerHighlight, s, f);
  }

  /** Lines under a thick translucent stroke: what the eraser would take, the special stitch the picker would. */
  private lightUp(lines: readonly Segment[], { z, ox, oy }: ChartFrame) {
    const g = this.g, t = this.theme;
    g.save();
    g.lineCap = "round";
    g.strokeStyle = t.eraser.highlight;
    g.lineWidth = Math.max(t.eraser.minWidth, z * t.eraser.width);
    g.beginPath();
    for (const l of lines) {
      g.moveTo(ox + l.x1 * z, oy + l.y1 * z);
      g.lineTo(ox + l.x2 * z, oy + l.y2 * z);
    }
    g.stroke();
    g.restore();
  }

  /** Outline the item under the picker instead of the cell beneath a top-layer item. */
  private drawPickerHighlight(hit: PickerHighlight, s: ChartScene, f: ChartFrame) {
    const g = this.g, { z, ox, oy } = f, slot = s.palette[hit.key];
    if (!slot || hit.kind === "stitch") return;
    if (hit.kind === "special") return this.lightUp(hit.lines, f);
    g.save();
    g.strokeStyle = this.theme.accent;
    g.lineWidth = 3;
    g.lineJoin = "round";
    if (hit.kind === "segment") {
      g.lineCap = "round";
      g.lineWidth = Math.max(3, z * 0.13);
      g.beginPath();
      g.moveTo(ox + hit.segment.x1 * z, oy + hit.segment.y1 * z);
      g.lineTo(ox + hit.segment.x2 * z, oy + hit.segment.y2 * z);
    } else if (hit.kind === "knot") {
      const { x, y } = hit.point, cx = ox + x * z, cy = oy + y * z;
      if (slot.bead && (slot.t === "bead" || slot.t === "combo")) beadPath(g, cx, cy, z, slot.bead.shape);
      else {
        g.beginPath();
        g.arc(cx, cy, Math.max(2, z * this.theme.knots.radius) + 1, 0, Math.PI * 2);
      }
    } else {
      const px = ox + (hit.cell % s.pattern.w) * z, py = oy + ((hit.cell / s.pattern.w) | 0) * z;
      if (hit.kind === "bead") {
        if (!slot.bead) { g.restore(); return; }
        beadPath(g, px + z / 2, py + z / 2, z, slot.bead.shape);
      } else if (hit.kind === "partial") {
        const poly = partialKind(hit.stitch.kind).polygon(hit.stitch.corner);
        g.beginPath();
        poly.forEach(([x, y], i) => (i ? g.lineTo(px + x * z, py + y * z) : g.moveTo(px + x * z, py + y * z)));
        g.closePath();
      }
    }
    g.stroke();
    g.restore();
  }

  /**
   * Autofill: the block between heavy lines — in the look of the image's edit frame (white halo, accent outline,
   * accent handles) over a light accent wash, dashed while picking and solid once chosen — and the proposals at
   * half strength.
   */
  private drawMatch(m: NonNullable<ChartScene["match"]>, s: ChartScene, f: ChartFrame) {
    const g = this.g, t = this.theme, { z, ox, oy } = f, H = t.underlayFrame.handle;
    const x = ox + m.block.x * z, y = oy + m.block.y * z, w = m.block.w * z, h = m.block.h * z;
    g.save();
    if (!m.chosen) {
      g.globalAlpha = 0.14;
      g.fillStyle = t.accent;
      g.fillRect(x, y, w, h);
      g.globalAlpha = 1;
    }
    if (m.ghosts) {
      const fo = { z, ox: x, oy: y, x0: 0, y0: 0, x1: m.block.w, y1: m.block.h };
      g.globalAlpha = 0.5;
      drawCells(g, m.ghosts, s.palette, fo, viewStyle(m.view, t), false);
      g.globalAlpha = 1;
    }
    g.lineWidth = 5;
    g.strokeStyle = "rgba(255,255,255,0.9)";
    g.strokeRect(x, y, w, h);
    if (!m.chosen) g.setLineDash([9, 6]);
    g.lineWidth = 2.5;
    g.strokeStyle = t.accent;
    g.strokeRect(x, y, w, h);
    g.setLineDash([]);
    for (const [hx, hy] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]] as const) {
      const px = x + hx * w - H / 2, py = y + hy * h - H / 2;
      g.fillStyle = t.accent;
      g.fillRect(px, py, H, H);
      g.lineWidth = 1;
      g.strokeStyle = "#fff";
      g.strokeRect(px + 0.5, py + 0.5, H - 1, H - 1);
    }
    g.restore();
  }

  /** Chart checks: a thin box around every finding, and a ring around the one being looked at. */
  private drawFindings(c: NonNullable<ChartScene["checks"]>, p: Pattern, f: ChartFrame) {
    const g = this.g, t = this.theme, { z, ox, oy } = f;
    const box = (cells: number[]) => {
      const xs = cells.map((i) => i % p.w), ys = cells.map((i) => (i / p.w) | 0);
      const x0 = Math.min(...xs), y0 = Math.min(...ys);
      return { x: ox + x0 * z, y: oy + y0 * z, w: (Math.max(...xs) - x0 + 1) * z, h: (Math.max(...ys) - y0 + 1) * z };
    };
    g.save();
    g.strokeStyle = t.accent;
    g.lineWidth = Math.max(1, Math.min(2, z / 8));
    g.globalAlpha = 0.75;
    for (const cells of c.all) for (const i of cells) {
      const b = box([i]);
      g.strokeRect(b.x + 1, b.y + 1, b.w - 2, b.h - 2);
    }
    if (c.current) {
      g.globalAlpha = 1;
      const b = box(c.current), r = Math.max(b.w, b.h) / 2 + Math.max(6, z * 0.6);
      g.lineWidth = 3;
      g.strokeStyle = "rgba(255,255,255,0.9)";
      g.beginPath();
      g.arc(b.x + b.w / 2, b.y + b.h / 2, r, 0, Math.PI * 2);
      g.stroke();
      g.lineWidth = 2;
      g.strokeStyle = t.accent;
      g.stroke();
    }
    g.restore();
  }

  /** Edit mode: the image above the stitches, its outline and 8 handles. */
  /** A round ↺ / ↻ button (curved arrow) for turning the underlay a little. */
  private drawRotateButton(x: number, y: number, dir: -1 | 1) {
    const g = this.g, t = this.theme, r = t.underlayFrame.rotate;
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fillStyle = "#fff";
    g.fill();
    g.lineWidth = 1.5;
    g.strokeStyle = t.accent;
    g.stroke();
    // a clockwise arc with its arrow head; mirrored for ↺
    g.translate(x, y);
    g.scale(dir, 1);
    const a0 = -Math.PI * 0.85, a1 = Math.PI * 0.35, rr = r * 0.5;
    g.beginPath();
    g.arc(0, 0, rr, a0, a1);
    g.lineWidth = 1.6;
    g.stroke();
    const ex = Math.cos(a1) * rr, ey = Math.sin(a1) * rr, tang = a1 + Math.PI / 2;
    g.beginPath();
    g.moveTo(ex + Math.cos(tang) * 3.2, ey + Math.sin(tang) * 3.2);
    g.lineTo(ex + Math.cos(tang + 2.4) * 3.6, ey + Math.sin(tang + 2.4) * 3.6);
    g.lineTo(ex + Math.cos(tang - 2.4) * 3.6, ey + Math.sin(tang - 2.4) * 3.6);
    g.closePath();
    g.fillStyle = t.accent;
    g.fill();
    g.restore();
  }

  /**
   * A dashed outline with 8 handles, transparent inside so the photo under it stays visible. `hot`: the side or
   * corner a press would take — its side(s) are drawn solid and thick, so it's clear the frame will stretch.
   */
  private drawEditFrame(r: Rect, hot: string | null) {
    const g = this.g, t = this.theme, H = t.underlayFrame.handle;
    g.save();
    g.lineWidth = 3;
    g.strokeStyle = "rgba(255,255,255,0.85)";
    g.strokeRect(r.x, r.y, r.w, r.h);
    g.setLineDash([7, 5]);
    g.lineWidth = 1.5;
    g.strokeStyle = t.accent;
    g.strokeRect(r.x, r.y, r.w, r.h);
    g.setLineDash([]);
    if (hot) {
      const sides: Record<string, [number, number, number, number]> = { n: [r.x, r.y, r.x + r.w, r.y], s: [r.x, r.y + r.h, r.x + r.w, r.y + r.h], w: [r.x, r.y, r.x, r.y + r.h], e: [r.x + r.w, r.y, r.x + r.w, r.y + r.h] };
      g.lineCap = "round";
      for (const [width, colour] of [[7, "rgba(255,255,255,0.9)"], [4, t.accent]] as const) {
        g.lineWidth = width;
        g.strokeStyle = colour;
        g.beginPath();
        for (const side of hot) {
          const [x1, y1, x2, y2] = sides[side]!;
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
        }
        g.stroke();
      }
      g.lineWidth = 1;
    }
    for (const [hx, hy] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]] as const) {
      const x = r.x + hx * r.w - H / 2, y = r.y + hy * r.h - H / 2;
      g.fillStyle = t.accent;
      g.fillRect(x, y, H, H);
      g.strokeStyle = "#fff";
      g.strokeRect(x + 0.5, y + 0.5, H - 1, H - 1);
    }
    g.restore();
  }

  private drawUnderlayEditor(u: UnderlayView, p: Pattern, f: ChartFrame) {
    const g = this.g, t = this.theme, { z, ox, oy } = f;
    drawUnderlay(g, p, u, f, false);
    const x = ox + u.rect.x * z, y = oy + u.rect.y * z, w = u.rect.w * z, h = u.rect.h * z;
    g.save();
    turnAround(g, u, f);
    g.setLineDash(t.selection.dash);
    g.lineWidth = 1.5;
    g.strokeStyle = t.accent;
    g.strokeRect(x + 0.5, y + 0.5, w, h);
    g.setLineDash([]);
    g.fillStyle = "#fff";
    for (const [hx, hy] of [[0, 0], [0.5, 0], [1, 0], [1, 0.5], [1, 1], [0.5, 1], [0, 1], [0, 0.5]] as const) {
      g.fillRect(x + hx * w - 4, y + hy * h - 4, 8, 8);
      g.strokeRect(x + hx * w - 4 + 0.5, y + hy * h - 4 + 0.5, 8, 8);
    }
    g.restore();
  }

  /** Dashed outline around masked cells, animated. */
  private marchingAnts(mask: Uint8Array, w: number, h: number, ox: number, oy: number, z: number) {
    const g = this.g, t = this.theme;
    g.beginPath();
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        if (!mask[y * w + x]) continue;
        const px = ox + x * z, py = oy + y * z;
        if (y === 0 || !mask[(y - 1) * w + x]) { g.moveTo(px, py); g.lineTo(px + z, py); }
        if (y === h - 1 || !mask[(y + 1) * w + x]) { g.moveTo(px, py + z); g.lineTo(px + z, py + z); }
        if (x === 0 || !mask[y * w + x - 1]) { g.moveTo(px, py); g.lineTo(px, py + z); }
        if (x === w - 1 || !mask[y * w + x + 1]) { g.moveTo(px + z, py); g.lineTo(px + z, py + z); }
      }
    g.save();
    g.lineWidth = 1.5;
    g.setLineDash(t.selection.dash);
    g.strokeStyle = t.selection.ants[1];
    g.lineDashOffset = 0;
    g.stroke();
    g.strokeStyle = t.selection.ants[0];
    g.lineDashOffset = -this.ants;
    g.stroke();
    g.restore();
  }

  private drawRulers(s: ChartScene, f: ChartFrame) {
    const g = this.g, t = this.theme, R = t.rulers.size, p = s.pattern, { z, ox, oy } = f;
    // wiped, not painted over: they stand on the page's ground, and a colour would show as a flat band
    g.clearRect(0, 0, this.width, R);
    g.clearRect(0, 0, R, this.height);
    g.fillStyle = t.rulers.text;
    g.font = font(t, 500, 10.5);
    g.textBaseline = "middle";
    g.textAlign = "center";
    const base = p.grid.label;
    const step = z >= 4 ? base : z >= 2 ? base * 2 : base * 5;
    const size = { w: p.w, h: p.h };
    for (const l of rulerLabels(p.grid, "x", size, step)) {
      const px = ox + l.at * z;
      if (px < R - 2 || px > this.width) continue;
      g.fillText(String(l.text), px, R / 2);
      g.fillRect(px, R - 5, 1, 5);
    }
    for (const l of rulerLabels(p.grid, "y", size, step)) {
      const py = oy + l.at * z;
      if (py < R - 2 || py > this.height) continue;
      g.save();
      g.translate(R / 2, py);
      g.rotate(-Math.PI / 2);
      g.fillText(String(l.text), 0, 0);
      g.restore();
      g.fillRect(R - 5, py, 5, 1);
    }
    g.fillStyle = t.accent;
    const cx = ox + (p.w * z) / 2, cy = oy + (p.h * z) / 2;
    if (cx > R) { g.beginPath(); g.moveTo(cx - 5, R - 8); g.lineTo(cx + 5, R - 8); g.lineTo(cx, R - 1); g.fill(); }
    if (cy > R) { g.beginPath(); g.moveTo(R - 8, cy - 5); g.lineTo(R - 8, cy + 5); g.lineTo(R - 1, cy); g.fill(); }
    g.clearRect(0, 0, R, R);
    g.strokeStyle = t.rulers.line;
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(0, R + 0.5);
    g.lineTo(this.width, R + 0.5);
    g.moveTo(R + 0.5, 0);
    g.lineTo(R + 0.5, this.height);
    g.stroke();
  }
}
