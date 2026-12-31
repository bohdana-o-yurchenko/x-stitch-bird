import type { Editor } from "../createEditor";
import { panTool } from "./pan";
import { PLACEMENT_TOOLS, resolveTool, toolById } from "./registry";
import type { Tool, ToolPointer } from "./types";
import { VIEW_TOOLS } from "./waiting";

/**
 * Routes canvas pointer events to the right tool. Priority: floating content, panning (middle/right button,
 * Space or the Pan tool), then the active tool — or the backstitch / knot behaviour when the active entry
 * places lines or points.
 */
export class ToolManager {
  private active: Tool | null = null;
  private panning = false;
  private underlayDrag = false;
  private lastGrid: ToolPointer["grid"] | null = null;
  private lastScreen: { x: number; y: number } | null = null;
  /** Where the pointer last was over the chart; null once it has left. */
  private lastPointer: ToolPointer | null = null;

  constructor(private ed: Editor) {}

  /** The tool that handles the next pointer event. */
  resolve(): Tool {
    return resolveTool(this.ed.state);
  }

  cursor(): string {
    if (this.panning) return "grabbing";
    if (this.ed.underlay.editing && !this.ed.state.momentaryTool) return this.ed.underlay.cursorAt(this.lastGrid, this.lastScreen);
    if (this.ed.state.floating) return "move";
    return this.resolve().cursor;
  }

  down(p: ToolPointer) {
    const ed = this.ed;
    if (p.button === 2 && ed.state.overlay.chain) return this.cancel();
    if (ed.state.floating && p.button === 0) {
      if (ed.selection.floatingContains(p.cell)) ed.selection.startDrag(p.cell);
      else ed.selection.commitFloating();
      return;
    }
    if (p.button === 1 || p.button === 2 || this.resolve() === panTool) {
      if (ed.state.overlay.pickerHighlight) ed.setOverlay({ pickerHighlight: null });
      this.panning = true;
      this.active = panTool;
      panTool.down(ed, p);
      return;
    }
    if (p.button !== 0) return;
    if (ed.underlay.editing) {
      ed.underlay.pointerDown(p.grid, { x: p.sx, y: p.sy });
      this.underlayDrag = true;
      return;
    }
    if (p.alt && this.resolve().id !== "picker") {
      toolById("picker").down(ed, p);
      if (ed.state.momentaryTool === "picker") ed.momentaryPicked = true;
      return;
    }
    // following another window (SPEC §15.34): looking around only
    if (ed.live.readOnly && !VIEW_TOOLS.has(this.resolve().id)) return ed.live.blocked();
    this.active = this.resolve();
    this.active.down(ed, p);
  }

  move(p: ToolPointer) {
    this.lastPointer = p;
    this.lastGrid = p.grid;
    this.lastScreen = { x: p.sx, y: p.sy };
    if (this.underlayDrag) return this.ed.underlay.pointerMove(p.grid, this.lastScreen, p.shift);
    if (this.ed.underlay.editing && !this.active) {
      this.ed.underlay.hover(this.lastScreen);
      if (this.ed.state.overlay.pickerHighlight) this.ed.setOverlay({ pickerHighlight: null });
      return this.ed.setHover(p.cell, 1, false);
    }
    const ed = this.ed, size = this.active?.usesBrush || (!this.active && this.resolve().usesBrush) ? ed.state.brush : 1;
    if (!this.active && !ed.state.floating) this.resolve().hover?.(ed, p);
    if (this.resolve().id !== "picker" && ed.state.overlay.pickerHighlight) ed.setOverlay({ pickerHighlight: null });
    ed.setHover(p.cell, size, this.showsHoverSquare());
    if (ed.state.floating && !this.active) return ed.selection.drag(p.cell);
    this.active?.move?.(ed, p);
  }

  up(p: ToolPointer) {
    if (this.underlayDrag) {
      this.underlayDrag = false;
      this.ed.underlay.pointerUp();
    }
    const t = this.active;
    this.active = null;
    this.panning = false;
    if (this.ed.state.floating) this.ed.selection.endDrag();
    t?.up?.(this.ed, p);
  }

  /**
   * Another tool under a pointer that stays where it is (Alt, Space held or let go): what the one before showed there
   * goes, what this one shows comes. A stroke in progress keeps its own; a backstitch line begun keeps its start.
   */
  refreshHover() {
    if (this.active || this.underlayDrag) return;
    const { chain } = this.ed.state.overlay;
    this.ed.setOverlay({ hoverPoint: null, knotPreview: null, partialPreview: null, linePreview: null, eraseHighlight: null, eraseKnots: null, pickerHighlight: null, chain: chain && { ...chain, hover: null } });
    if (this.lastPointer && !this.ed.state.floating) this.move(this.lastPointer);
  }

  leave() {
    this.lastPointer = null;
    this.ed.underlay.hover(null);
    this.ed.setHover(null, 1, false);
    this.ed.setOverlay({ hoverPoint: null, knotPreview: null, partialPreview: null, linePreview: null, eraseHighlight: null, eraseKnots: null, pickerHighlight: null });
  }

  /** Esc / tool switch: end chains, drop previews, close open strokes. */
  cancel() {
    this.active?.cancel?.(this.ed);
    this.active = null;
    this.panning = false;
    for (const t of new Set([...Object.values(PLACEMENT_TOOLS), this.resolve()])) t.cancel?.(this.ed);
  }

  private showsHoverSquare(): boolean {
    const t = this.resolve();
    const onLine = (t.id === "eraser" && !!(this.ed.state.overlay.eraseHighlight || this.ed.state.overlay.eraseKnots)) || (t.id === "picker" && !!this.ed.state.overlay.pickerHighlight);
    return t.hoverSquare !== false && !onLine && !this.ed.state.floating;
  }
}
