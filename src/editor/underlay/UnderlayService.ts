import type { Point, Rect } from "@/core/pattern/types";
import { defaultCorners, dragUnderlay, fitToChart, frameHandleAt, frameNeeded, handleAt, imageToGrid, newUnderlay, placeOf, resetCrop, resizeRect, rotateUnderlay, ROTATION_STEP, straightenedSize, toLocal, turnedBounds, type Handle, type PagePlace, type Straighten, type UnderlayData } from "@/core/underlay/underlay";
import { loadImage } from "@/platform/images";
import { isPdf } from "@/platform/pdf";
import { RULER_SIZE } from "@/render/ChartRenderer";
import { runStraighten } from "../heavy";
import type { Editor } from "../createEditor";
import { PICKING } from "../matching/matching";

import { confirmLargePhoto } from "../images/largePhoto";
import { addPdf, drawPdfPage, type DrawnPage } from "../images/pdfPages";
import { photoFits } from "../images/photoRoom";
import { pictureIn } from "../images/pictureIn";

const SAVE_DELAY = 700;
/** Grab distance for the image's own handles, in screen pixels. */
const GRAB_PX = 8;
/**
 * Grab distance for the edit frame's sides and corners. Wider: everything around the frame is the photo, so a
 * press that misses the frame moves the photo instead — the band has to be easy to hit.
 */
const FRAME_GRAB_PX = 14;
/** The zoomed-in edit frame: starting size and smallest size, in screen pixels. */
const FRAME = { w: 320, h: 220 }, FRAME_MIN = 40;
/** Rotate buttons: distance above the edge and between the two (screen px); their size is the theme's. */
const ROT_GAP = 26, ROT_SPREAD = 16;

export interface RotateButton {
  x: number;
  y: number;
  dir: -1 | 1;
  /** The grid point the image turns around. */
  pivot: Point;
}
const UNDO_LIMIT = 50;

const CURSORS: Record<Handle, string> = { nw: "nwse-resize", se: "nwse-resize", ne: "nesw-resize", sw: "nesw-resize", n: "ns-resize", s: "ns-resize", e: "ew-resize", w: "ew-resize", inside: "move" };

/**
 * The reference image on the chart canvas (SPEC §15.15). Edit mode routes the pointer here; behind mode leaves
 * the chart tools alone. Saved per pattern like reference windows — never while a pattern's underlay is loading.
 */
export class UnderlayService {
  private patternId: string | null = null;
  private ready = false;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private dirty = false;
  private drag: { handle: Handle; from: Point; start: UnderlayData } | null = null;
  private frameDrag: { handle: Exclude<Handle, "inside">; from: Point; frame: Rect; start: UnderlayData } | null = null;
  /** Whether the edit frame was shown when a drag began: it stays so until the drag ends, so it never flickers. */
  private frameHeld: boolean | null = null;
  private undoStack: UnderlayData[] = [];
  /** The pattern's own underlay being loaded (`switchTo`). */
  private switching: Promise<void> = Promise.resolve();

  constructor(private ed: Editor) {}

  get data(): UnderlayData | null {
    return this.ed.state.underlay;
  }

  /** Edit mode is on: the pointer edits the image instead of the chart. */
  get editing(): boolean {
    const u = this.data;
    return !!u && u.visible && !u.behind;
  }

  private set(u: UnderlayData | null, save = true) {
    this.ed.store.setState({ underlay: u });
    if (save) this.save();
  }

  /** `redraw`: a PDF page whose picture can't be loaded is drawn again — once (drawn and still not loading: as is). */
  private async show(u: UnderlayData | null, redraw = true): Promise<void> {
    this.ed.store.setState({ underlay: u, underlayImage: null });
    if (!u) return;
    const img = await this.ed.images.load(u.image).catch(() => null);
    // a page of a PDF this browser hasn't drawn (opened on another device, or from a file): drawn now
    if (!img && u.pdf && redraw && this.data === u) {
      const drawn = await drawPdfPage(this.ed, u.pdf.source, u.pdf.page);
      const again = drawn && this.data === u ? await this.asPlaced(u, drawn) : null;
      if (!again || this.data !== u) return;
      this.ed.store.setState({ underlay: again });
      this.save();
      return this.show(again, false);
    }
    if (this.data?.image === u.image) this.ed.store.setState({ underlayImage: img });
  }

  /** A drawn page as `u` places it — straightened again the same way when it was (SPEC §15.41). */
  private async asPlaced(u: UnderlayData, page: DrawnPage): Promise<UnderlayData | null> {
    if (!u.straighten) return { ...u, image: page.image, imageW: page.w, imageH: page.h };
    const blob = await this.ed.images.blob(page.image);
    if (!blob) return null;
    const size = straightenedSize(u.straighten);
    const out = await runStraighten({ blob, corners: u.straighten.corners, w: size.w, h: size.h });
    return { ...u, image: await this.ed.images.put(out), imageW: size.w, imageH: size.h, straighten: { ...u.straighten, source: page.image, sourceW: page.w, sourceH: page.h } };
  }

  /**
   * Shows page `n` of the PDF (SPEC §15.41): the page shown keeps its placement for when it's back; a page placed
   * before comes back where it was (straightened again), a new one fits the chart.
   */
  async showPage(n: number) {
    const u = this.data;
    if (!u?.pdf) return;
    const page = Math.min(u.pdf.pages, Math.max(1, Math.round(n)));
    if (page === u.pdf.page) return;
    this.ed.store.setState({ underlayPageBusy: true });
    try {
      const drawn = await drawPdfPage(this.ed, u.pdf.source, page);
      if (!drawn || this.data !== u) return void (drawn || this.ed.toast("toasts.badPdf"));
      const places: Record<string, PagePlace> = { ...u.pdf.places, [u.pdf.page]: placeOf(u) };
      const kept = places[page];
      delete places[page];
      const pdf = { ...u.pdf, page, ...(Object.keys(places).length ? { places } : {}) };
      if (!Object.keys(places).length) delete pdf.places;
      const base: UnderlayData = { ...u, pdf, straighten: undefined, rotation: undefined };
      delete base.straighten;
      delete base.rotation;
      const next = kept
        ? await this.asPlaced({ ...base, ...kept, straighten: kept.straighten && { ...kept.straighten, source: drawn.image } } as UnderlayData, drawn)
        : { ...newUnderlay(drawn.image, drawn.w, drawn.h, this.ed.doc), opacity: u.opacity, behind: u.behind, visible: true, tool: u.tool, pdf };
      if (!next || this.data !== u) return;
      this.undoStack = [];
      await this.show(next);
      this.save();
    } finally {
      this.ed.store.setState({ underlayPageBusy: false });
    }
  }

  /** `incoming`: the underlay from a loaded .json file (pictures as data URLs). */
  switchTo(patternId: string, incoming: UnderlayData | null): Promise<void> {
    return (this.switching = this.load(patternId, incoming));
  }

  private async load(patternId: string, incoming: UnderlayData | null) {
    if (this.dirty) this.saveNow();
    this.patternId = patternId;
    this.ready = false;
    void this.show(null);
    const u = incoming ? await this.ed.images.underlayFromFile(incoming) : await this.ed.persistence.underlays.load(patternId);
    if (this.patternId !== patternId) return;
    this.ready = true;
    await this.show(u);
    if (incoming) this.save();
  }

  /**
   * Stores the photo as it is, however large (SPEC §15.33: a very large one after a word about freezes), fits it to the chart in edit mode and opens
   * the straighten dialog. `keepPlacement`: replacing keeps where the old one was.
   */
  async addFromFile(picked: File, keepPlacement = false) {
    if (isPdf(picked)) return this.addPdfFile(picked);
    // a TIFF or HEIC kept as a PNG every browser shows (quick wins QW3)
    const f = await pictureIn(this.ed, picked);
    if (!f) return;
    const img = await loadImage(f).catch(() => null);
    if (!img) return this.ed.toast("toasts.badImage");
    if (!(await photoFits(this.ed, f)) || !(await confirmLargePhoto(this.ed, img))) return;
    const w = Math.max(1, img.naturalWidth), h = Math.max(1, img.naturalHeight);
    const fresh = newUnderlay(await this.ed.images.put(f), w, h, this.ed.doc);
    const old = this.data;
    const u = keepPlacement && old ? { ...fresh, rect: { ...old.rect, h: (old.rect.w * h) / w }, opacity: old.opacity } : fresh;
    await this.show(u);
    this.save();
    this.ed.openDialog({ type: "straighten" });
    // the first time: once the straighten dialog is closed, point at the quick edit toggle
    this.ed.store.setState({ pendingTip: "underlay" });
    // its controls come into the side panel
    this.ed.showSection("references");
  }

  /**
   * A ready-made underlay for the pattern just opened — a PDF chart's pages, lined up (SPEC §15.48) — once that
   * pattern's own (none) has loaded.
   */
  async put(patternId: string, u: UnderlayData) {
    await this.switching;
    if (this.patternId !== patternId) return;
    this.undoStack = [];
    await this.show(u);
    this.save();
  }

  /** A PDF behind the chart (SPEC §15.41, §15.44): the page picked, fitted to the chart, then straightened like a photo. */
  private async addPdfFile(f: File) {
    const added = await addPdf(this.ed, f, "underlay");
    if (!added) return;
    const { drawn, source, page, pages } = added;
    const u: UnderlayData = { ...newUnderlay(drawn.image, drawn.w, drawn.h, this.ed.doc), pdf: { source, page, pages } };
    await this.show(u);
    this.save();
    this.ed.openDialog({ type: "straighten" });
    this.ed.store.setState({ pendingTip: "underlay" });
    this.ed.showSection("references");
  }

  update(patch: Partial<UnderlayData>) {
    if (!this.data) return;
    if (patch.rect || patch.crop) this.remember();
    this.set({ ...this.data, ...patch });
  }

  /** Behind = stitching; off = edit mode, which starts with a fresh edit frame and its own undo. */
  setBehind(behind: boolean) {
    this.update({ behind, visible: true });
    // Autofill reads the photo where it is: editing it pauses the tool and drops the block being reviewed
    this.ed.store.setState({ underlayFrame: null, underlayHot: null, ...(!behind && this.ed.state.match ? { match: PICKING } : {}) });
    if (behind) this.undoStack = [];
    this.ed.tools.leave();
  }

  fit() {
    if (this.data) this.update({ rect: fitToChart(this.data.crop, this.ed.doc) });
  }

  resetCrop() {
    if (this.data) this.update(resetCrop(this.data));
  }

  remove() {
    this.set(null);
    this.ed.store.setState({ underlayImage: null });
    if (this.ed.state.tool === "autofill") this.ed.setTool("pencil");
  }

  nudge(dx: number, dy: number) {
    const u = this.data;
    if (u) this.update({ rect: { ...u.rect, x: u.rect.x + dx, y: u.rect.y + dy } });
  }

  /** What the straighten dialog starts from: the original photo and the previous corners and sizes. */
  straightenStart(): (Pick<Straighten, "source" | "sourceW" | "sourceH" | "corners" | "cols" | "rows" | "at">) | null {
    const u = this.data;
    if (!u) return null;
    if (u.straighten) return u.straighten;
    return { source: u.image, sourceW: u.imageW, sourceH: u.imageH, corners: defaultCorners(u.imageW, u.imageH), cols: this.ed.doc.w, rows: this.ed.doc.h, at: { x: 0, y: 0 } };
  }

  /**
   * Straightens the marked area of the original photo (4 corners) into a flat picture exactly `cols`×`rows` cells,
   * placed with its top-left at grid point `at`. The original and the corners are kept, so it can be redone.
   */
  async straighten(o: Pick<Straighten, "corners" | "cols" | "rows" | "at">) {
    const start = this.straightenStart(), u = this.data;
    if (!start || !u) return;
    const blob = await this.ed.images.blob(start.source);
    if (!blob) return this.ed.toast("toasts.badImage");
    const size = straightenedSize(o);
    const out = await runStraighten({ blob, corners: o.corners, w: size.w, h: size.h });
    const image = await this.ed.images.put(out);
    const straighten: Straighten = { source: start.source, sourceW: start.sourceW, sourceH: start.sourceH, ...o };
    const next: UnderlayData = { ...u, image, imageW: size.w, imageH: size.h, crop: { x: 0, y: 0, w: size.w, h: size.h }, rect: { x: o.at.x, y: o.at.y, w: o.cols, h: o.rows }, straighten, visible: true, tool: "move", rotation: 0 };
    await this.show(next);
    this.save();
    this.ed.toast("toasts.straightened");
  }

  /** The zoomed-in edit frame (SPEC §15.15), in canvas pixels; null when the image's own handles are reachable. */
  frame(): Rect | null {
    const u = this.data;
    if (!u || !this.editing || u.tool !== "move" || !(this.frameHeld ?? this.frameNeeded(u))) return null;
    if (this.ed.state.underlayFrame) return this.ed.state.underlayFrame;
    const c = this.ed.viewport.centreOnScreen();
    return { x: c.x - FRAME.w / 2, y: c.y - FRAME.h / 2, ...FRAME };
  }

  /** The image covers the middle of the view and a side's middle handle or a rotate button is out of reach. */
  private frameNeeded(u: UnderlayData): boolean {
    const v = this.ed.viewport, c = u.crop;
    const sides = [{ x: c.x + c.w / 2, y: c.y }, { x: c.x + c.w, y: c.y + c.h / 2 }, { x: c.x + c.w / 2, y: c.y + c.h }, { x: c.x, y: c.y + c.h / 2 }].map((p) => imageToGrid(u, p));
    const buttons = this.imageRotateButtons(u).map((b) => v.toGrid(b.x, b.y));
    return frameNeeded(turnedBounds(u), v.visibleGrid(), [...sides, ...buttons]);
  }

  /** Undo inside edit mode: the image's placement before the last change. */
  undo() {
    const prev = this.undoStack.pop();
    if (prev) this.set(prev);
  }

  private remember() {
    const u = this.data, last = this.undoStack[this.undoStack.length - 1];
    if (!u || (last && last.rect === u.rect && last.crop === u.crop)) return;
    this.undoStack.push(u);
    if (this.undoStack.length > UNDO_LIMIT) this.undoStack.shift();
  }

  private grabTolerance() {
    return GRAB_PX / this.ed.state.viewport.zoom;
  }

  /**
   * The ↺ ↻ buttons in edit mode (Move & resize), in canvas px: above the frame when it is shown (turning around its
   * middle), and above the image's top edge when that is on screen (turning around the image's middle).
   */
  rotateButtons(): RotateButton[] {
    const u = this.data, v = this.ed.viewport;
    if (!u || !this.editing || u.tool !== "move") return [];
    const out: RotateButton[] = [];
    const f = this.frame();
    if (f) {
      const pivot = v.toGrid(f.x + f.w / 2, f.y + f.h / 2), y = f.y - ROT_GAP;
      out.push({ x: f.x + f.w / 2 - ROT_SPREAD, y, dir: -1, pivot }, { x: f.x + f.w / 2 + ROT_SPREAD, y, dir: 1, pivot });
    }
    for (const b of this.imageRotateButtons(u)) if (b.x > RULER_SIZE && b.y > RULER_SIZE && b.x < v.width && b.y < v.height) out.push(b);
    return out;
  }

  /** The image's own ↺ ↻, above the middle of its top edge along its own (turned) axes, on screen or not. */
  private imageRotateButtons(u: UnderlayData): RotateButton[] {
    const v = this.ed.viewport, a = ((u.rotation ?? 0) * Math.PI) / 180, top = v.toScreen(imageToGrid(u, { x: u.crop.x + u.crop.w / 2, y: u.crop.y }));
    const pivot = imageToGrid(u, { x: u.crop.x + u.crop.w / 2, y: u.crop.y + u.crop.h / 2 });
    const up = { x: Math.sin(a), y: -Math.cos(a) }, along = { x: Math.cos(a), y: Math.sin(a) };
    return ([-1, 1] as const).map((dir) => ({ x: top.x + up.x * ROT_GAP + along.x * dir * ROT_SPREAD, y: top.y + up.y * ROT_GAP + along.y * dir * ROT_SPREAD, dir, pivot }));
  }

  /** Turn by one small step (↺ = -1, ↻ = 1) around a grid point (default: the middle of the view). */
  rotate(dir: number, pivot = this.ed.viewport.toGrid(this.ed.viewport.centreOnScreen().x, this.ed.viewport.centreOnScreen().y)) {
    const u = this.data;
    if (!u) return;
    this.remember();
    this.set(rotateUnderlay(u, dir * ROTATION_STEP, pivot));
  }

  /** An exact angle (side panel), turning around the image's middle. */
  setRotation(deg: number) {
    const u = this.data;
    if (!u || !Number.isFinite(deg)) return;
    this.remember();
    this.set(rotateUnderlay(u, deg - (u.rotation ?? 0), imageToGrid(u, { x: u.crop.x + u.crop.w / 2, y: u.crop.y + u.crop.h / 2 })));
  }

  private rotateButtonAt(s: Point): RotateButton | undefined {
    const r = this.ed.theme.underlayFrame.rotate + 2;
    return this.rotateButtons().find((b) => Math.hypot(b.x - s.x, b.y - s.y) <= r);
  }

  private frameHandle(s: Point): Exclude<Handle, "inside"> | null {
    const f = this.frame();
    return f ? frameHandleAt(f, s, FRAME_GRAB_PX) : null;
  }

  private setHot(hot: Exclude<Handle, "inside"> | null) {
    if (this.ed.state.underlayHot !== hot) this.ed.store.setState({ underlayHot: hot });
  }

  /** Pointer moved with no button down (canvas point `s`; null = left the canvas): highlight the frame side a press would take. */
  hover(s: Point | null) {
    this.setHot(s && this.editing && !this.rotateButtonAt(s) ? this.frameHandle(s) : null);
  }

  /** CSS cursor in edit mode for a pointer at grid point `p` / canvas point `s`. */
  cursorAt(p: Point | null, s: Point | null): string {
    const u = this.data;
    if (this.drag) return CURSORS[this.drag.handle];
    if (this.frameDrag) return CURSORS[this.frameDrag.handle];
    if (s && this.rotateButtonAt(s)) return "pointer";
    const fh = s && this.frameHandle(s);
    if (fh) return CURSORS[fh];
    const h = u && p ? handleAt(u.rect, toLocal(u, p), this.grabTolerance()) : null;
    return h ? CURSORS[h] : "default";
  }

  /** Rotate buttons first, then the edit frame's sides, then the image's own handles; inside the image = move. */
  pointerDown(p: Point, s: Point) {
    const u = this.data;
    if (!u) return;
    const rb = this.rotateButtonAt(s);
    if (rb) return this.rotate(rb.dir, rb.pivot);
    const fh = this.frameHandle(s);
    if (fh) {
      this.remember();
      this.frameHeld = true;
      this.frameDrag = { handle: fh, from: s, frame: this.frame()!, start: u };
      this.setHot(fh);
      return;
    }
    const handle = handleAt(u.rect, toLocal(u, p), this.grabTolerance());
    if (handle) {
      this.remember();
      this.frameHeld = !!this.frame();
      this.drag = { handle, from: p, start: u };
    }
  }

  /**
   * Edit frame: works like pulling the photo's own side — the photo under the dragged side follows the pointer and
   * the photo's opposite side (not the frame's) stays where it was, so a grid line can be dragged onto the chart's.
   */
  pointerMove(p: Point, s: Point, free: boolean) {
    const fd = this.frameDrag;
    if (fd) {
      const f0 = fd.frame, f1 = resizeRect(f0, fd.handle, s.x - fd.from.x, s.y - fd.from.y, free, FRAME_MIN);
      const h = fd.handle, east = h.includes("e"), west = h.includes("w"), south = h.startsWith("s"), north = h.startsWith("n");
      // the frame's dragged side or corner, before and after, in grid units
      const grip = (f: Rect) => this.ed.viewport.toGrid(west ? f.x : east ? f.x + f.w : f.x + f.w / 2, north ? f.y : south ? f.y + f.h : f.y + f.h / 2);
      const u0 = fd.start, g0 = grip(f0), g1 = grip(f1), r = u0.rect, a = ((u0.rotation ?? 0) * Math.PI) / 180;
      // how far the photo under the grip moves, along the photo's own axes
      const d = { x: (g1.x - g0.x) * Math.cos(a) + (g1.y - g0.y) * Math.sin(a), y: -(g1.x - g0.x) * Math.sin(a) + (g1.y - g0.y) * Math.cos(a) };
      // the photo's own opposite side stays put, so its dragged edge moves (whole size ÷ distance from that side) times as far
      const l = toLocal(u0, g0), dx = east ? l.x - r.x : r.x + r.w - l.x, dy = south ? l.y - r.y : r.y + r.h - l.y;
      const ex = (d.x * r.w) / Math.max(dx, 1e-6), ey = (d.y * r.h) / Math.max(dy, 1e-6);
      const grid = { x: ex * Math.cos(a) - ey * Math.sin(a), y: ex * Math.sin(a) + ey * Math.cos(a) };
      this.ed.store.setState({ underlayFrame: f1 });
      this.set({ ...u0, ...dragUnderlay(u0, h, grid.x, grid.y, free) }, false);
      return;
    }
    const d = this.drag;
    if (!d) return;
    this.set({ ...d.start, ...dragUnderlay(d.start, d.handle, p.x - d.from.x, p.y - d.from.y, free) }, false);
  }

  pointerUp() {
    if (!this.drag && !this.frameDrag) return;
    this.drag = null;
    this.frameDrag = null;
    this.frameHeld = null;
    this.save();
  }

  save() {
    this.dirty = true;
    // a picture added to the demo (or an empty start) makes it a pattern worth keeping
    this.ed.autosave.adopt();
    if (this.timer) clearTimeout(this.timer);
    this.timer = setTimeout(() => this.saveNow(), SAVE_DELAY);
  }

  saveNow() {
    if (this.timer) clearTimeout(this.timer);
    this.timer = null;
    if (!this.patternId || !this.ready) return;
    this.dirty = false;
    void this.ed.persistence.underlays.save(this.patternId, this.data).then((r) => {
      if (!r.ok) this.ed.toast("toasts.refsTooBig");
    });
  }

  flush() {
    if (this.dirty) this.saveNow();
  }
}
