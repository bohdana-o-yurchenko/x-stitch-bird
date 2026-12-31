import type { Rect } from "@/core/pattern/types";
import type { ChartScene } from "@/render/ChartRenderer";
import { visibleFindings, type ChecksState } from "./checks/checks";
import type { MatchState } from "./matching/matching";
import type { EditorState } from "./store/editorStore";

/** The edit frame and the ↺ ↻ buttons of the image behind, as `ed.underlay` has them now. */
export type UnderlayHandles = { frame: Rect | null; buttons: ChartScene["underlayButtons"] };

/** What the canvas draws, from the editor's state: the big objects as they are, never copied (the renderer compares them). */
export function scene(st: EditorState, handles: UnderlayHandles): ChartScene {
  return {
    pattern: st.doc,
    palette: st.palette,
    view: st.view,
    viewport: st.viewport,
    mirror: st.mirror,
    hover: st.overlay.hover,
    pickerHighlight: (st.momentaryTool ?? st.tool) === "picker" ? st.overlay.pickerHighlight : null,
    preview: st.overlay.preview,
    partialPreview: st.overlay.partialPreview,
    knotPreview: st.overlay.knotPreview,
    linePreview: st.overlay.linePreview,
    chain: st.overlay.chain,
    hoverPoint: st.overlay.hoverPoint,
    selection: st.selection,
    floating: st.floating && { pattern: st.floating.preview.pattern, palette: st.floating.preview.palette, at: st.floating.at },
    marquee: st.overlay.marquee,
    eraseHighlight: (st.momentaryTool ?? st.tool) === "eraser" ? st.overlay.eraseHighlight : null,
    eraseKnots: (st.momentaryTool ?? st.tool) === "eraser" ? st.overlay.eraseKnots : null,
    flash: st.flash,
    glide: st.glide,
    underlay: st.underlay && st.underlay.visible && st.underlayImage
      ? { image: st.underlayImage, crop: st.underlay.crop, rect: st.underlay.rect, opacity: st.underlay.opacity, rotation: st.underlay.rotation ?? 0, editing: !st.underlay.behind }
      : null,
    highlight: st.highlight && st.activeEntry ? st.activeEntry : null,
    hidden: st.hiddenGroups,
    underlayFrame: handles.frame,
    underlayHot: st.underlayHot,
    checks: checksScene(st.checks),
    match: st.momentaryTool ? null : matchScene(st.match, st.matchView ?? (st.view === "symbols" ? "symbols" : "both"), st.matchPeek),
    underlayButtons: handles.buttons,
  };
}

/**
 * What the canvas shows of Autofill: the block under the pointer, or the one read and its proposals — in their own
 * view, or none while peeking under them. Nothing while another tool is held (Alt, Space).
 */
export function matchScene(m: MatchState | null, view: "both" | "symbols", peek: boolean): ChartScene["match"] {
  if (!m) return null;
  if (m.phase === "pick") return m.hover && { block: m.hover, chosen: false, ghosts: null, view };
  return { block: m.block, chosen: true, ghosts: peek ? null : m.ghosts, view };
}

/** What the canvas shows of the chart checks: all findings outlined, the current one ringed. */
export function checksScene(c: ChecksState | null) {
  const list = visibleFindings(c);
  return c && list.length ? { all: list.map((f) => f.cells), current: list[c.current]?.cells ?? null } : null;
}
