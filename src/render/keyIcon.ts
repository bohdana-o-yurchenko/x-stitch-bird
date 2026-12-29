import { visibleOn } from "@/core/color/colorMath";
import type { PaletteSlot } from "@/core/pattern/palette";
import { viewStyle, type ChartView } from "./chart";
import type { PartialStitch } from "@/core/pattern/types";
import { drawBackstitch, drawBeadCell, drawKnot, drawPartial, drawStitchCell, drawSymbol, type CellStyle, type Ctx } from "./primitives/cells";
import { strokeLineStyle } from "./primitives/lineStyles";
import type { CanvasTheme } from "./theme";

/**
 * Small sample of a key entry: a stitch, bead, backstitch line (in its line style) or knot with its symbol.
 * Stitches are drawn on the fabric colour, unless the floss would vanish on it (white on white): then on a
 * contrasting tile, so a half cross still reads as a half cross. Lines, knots and beads carry their own outlines.
 * `part`: the floss as a part of a cross (it isn't an entry of its own), as the chart draws one.
 */
export function drawKeyIcon(g: Ctx, slot: PaletteSlot, size: number, view: ChartView, theme: CanvasTheme, fabric: string, symbolInks?: ReadonlyMap<PaletteSlot, string>, part?: PartialStitch) {
  const style = { ...viewStyle(view === "color" ? "both" : view, theme), symbolInks };
  const stitch = slot.t === "thread" || slot.t === "combo";
  g.fillStyle = !style.showColour ? "#fff" : stitch ? visibleOn(fabric, slot.hex, theme.keyIcon) : fabric;
  g.fillRect(0, 0, size, size);
  if (part) drawPartial(g, 0, 0, size, part, slot, style);
  else if ((slot.t === "bead" || slot.t === "combo") && slot.st === "point") {
    // a bead on a grid point: drawn on the middle of the tile, as on the chart
    drawKnot(g, size * 0.5, size * 0.5, size * 0.9, slot, style);
  } else if (slot.t === "bead") drawBeadCell(g, 0, 0, size, slot, style);
  else if (slot.t === "special") drawSpecialIcon(g, slot, size, viewStyle(view, theme));
  else if (slot.t === "back") drawBackstitch(g, size * 0.12, size * 0.88, size * 0.88, size * 0.12, size * 0.8, slot, viewStyle(view, theme));
  else if (slot.t === "knot") drawKnot(g, size * 0.5, size * 0.5, size * 1.4, slot, style);
  else if (slot.t === "combo" && slot.bead && view === "color") {
    // Colour view draws floss + bead as a bead, so the key adds the symbol to tell entries apart
    drawStitchCell(g, 0, 0, size, slot, { ...style, showSymbol: false });
    drawSymbol(g, size / 2, size / 2, size, slot.sym, slot.bead.ink, theme.symbols.scale.combo, theme);
  } else drawStitchCell(g, 0, 0, size, slot, style);
}

/** A special stitch's lines, fitted into the icon with a little room around them (a plain cross until one is chosen). */
function drawSpecialIcon(g: Ctx, slot: PaletteSlot, size: number, style: CellStyle) {
  const d = slot.special ?? { w: 1, h: 1, lines: [{ x1: 0, y1: 1, x2: 1, y2: 0 }, { x1: 0, y1: 0, x2: 1, y2: 1 }] }, pad = size * 0.14, k = (size - 2 * pad) / Math.max(d.w, d.h);
  const ox = (size - d.w * k) / 2, oy = (size - d.h * k) / 2;
  for (const l of d.lines) drawBackstitch(g, ox + l.x1 * k, oy + l.y1 * k, ox + l.x2 * k, oy + l.y2 * k, Math.max(k, size * 0.5), slot, style);
}

/** A line style on its own, for the backstitch style picker; `color` is the interface's text colour (light or dark theme). */
export function drawLineStyleSample(g: Ctx, sym: string, w: number, h: number, color: string) {
  g.clearRect(0, 0, w, h);
  g.strokeStyle = color;
  strokeLineStyle(g, h * 0.3, h / 2, w - h * 0.3, h / 2, Math.max(1.5, h * 0.09), Math.max(2, h * 0.075), sym);
}
