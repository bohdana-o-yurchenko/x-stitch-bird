"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { CUSTOM_EXAMPLES, CUSTOM_GRID, CUSTOM_MAX_SHAPES, coveredPath, decodeCustomSymbol, encodeCustomSymbol, isCut, validShape, type CustomShape, type Paint, type TriangleDir } from "@/core/symbols/customSymbol";
import { allowed, shapeFrom, type Pt, type Shape } from "@/core/symbols/shapeDraw";
import { SymbolGlyph } from "../../common/SymbolGlyph";
import { cx, Modal } from "../../common/widgets";
import { KeyOpts } from "./KeyOpts";
import s from "./keyEntry.module.css";
import { Button, ModalClose, ModalFoot, Tabs } from "../../kit";

const SHAPES: { id: Shape; icon: string }[] = [
  { id: "circle", icon: "sym:circle-o" }, { id: "rect", icon: "sym:square-o" }, { id: "triangle", icon: "sym:triangle-o" }, { id: "star", icon: "sym:star-o" },
  { id: "line1", icon: "draw:l16b6" }, { id: "line2", icon: "draw:L16b6" }, { id: "arrow", icon: "draw:a2aa2" },
];
const PAINTS: Paint[] = ["fill", "outline", "cut"];
// three flosses the symbol is tried on: red, white, yellow. Floss colours and the chart's ink are data, not the theme's
const SAMPLES = [{ hex: "#C72B3B", size: 30 }, { hex: "#F9F7F1", size: 18 }, { hex: "#FFB515", size: 12 }];
const INK = "#1D1A16";
const DIRS: { id: TriangleDir; icon: string }[] = [{ id: "u", icon: "sym:triangle" }, { id: "r", icon: "sym:triangle-right" }, { id: "d", icon: "sym:triangle-down" }, { id: "l", icon: "sym:triangle-left" }];

// the drawing area: the symbol's 24-unit box at 12 px per unit, so grid point v sits at 24 + 20·v px
const SIZE = 288, PAD = 24, STEP = 20;

/**
 * Draws a chart symbol from a few simple shapes (SPEC §2.5): pick a shape and how it is painted — filled, outline or
 * cut out (a negative that removes what lies under it) — and drag on the grid. The tool can only make what the symbol
 * format holds: at most `CUSTOM_MAX_SHAPES` circles, rectangles, triangles, stars, lines and arrows on a 12×12 grid,
 * so a drawing can never get too heavy for the file or too fussy to read at chart size.
 */
export function SymbolDrawer({ initial, onUse, onClose }: { initial: string; onUse: (sym: string) => void; onClose: () => void }) {
  const t = useTranslations("keyDialog");
  const [shapes, setShapes] = useState<CustomShape[]>(() => decodeCustomSymbol(initial) ?? []);
  const [shape, setShape] = useState<Shape>("circle");
  const [paint, setPaint] = useState<Paint>("fill");
  const [dir, setDir] = useState<TriangleDir>("u");
  const [drag, setDrag] = useState<{ from: Pt; to: Pt } | null>(null);
  const area = useRef<SVGSVGElement>(null);
  const full = shapes.length >= CUSTOM_MAX_SHAPES;

  useEffect(() => {
    // Esc closes only this dialog, not the key form under it
    const esc = (e: KeyboardEvent) => e.key === "Escape" && (e.stopPropagation(), onClose());
    window.addEventListener("keydown", esc, true);
    return () => window.removeEventListener("keydown", esc, true);
  }, [onClose]);

  const pickShape = (id: Shape) => {
    setShape(id);
    if (!allowed(id).includes(paint)) setPaint("fill");
  };
  const point = (e: React.PointerEvent): Pt => {
    const r = area.current!.getBoundingClientRect(), snap = (px: number) => Math.max(0, Math.min(CUSTOM_GRID, Math.round((px - PAD) / STEP)));
    return { x: snap(e.clientX - r.left), y: snap(e.clientY - r.top) };
  };
  const pending = drag ? shapeFrom(shape, paint, dir, drag.from, drag.to) : null;
  const shown = pending && validShape(pending) ? [...shapes, pending] : shapes;
  const sym = encodeCustomSymbol(shown), result = encodeCustomSymbol(shapes);
  const cuts = shown.filter(isCut);
  const lines = Array.from({ length: CUSTOM_GRID + 1 }, (_, i) => PAD + i * STEP);
  const warn = full || (shapes.length > 0 && !result);

  return (
    <Modal title={t("drawTitle")} help="key#symbols" mid icon="pencil" onClose={onClose} testId="symbol-drawer" dialogProps={{ "data-no-shortcuts": true }}
      foot={
        <ModalFoot>
          <span className={cx(s.drawCount, warn && s.drawWarn)} data-testid="draw-count">
            {full ? t("drawFull", { max: CUSTOM_MAX_SHAPES }) : shapes.length > 0 && !result ? t("drawNeedInk") : t("drawCount", { n: shapes.length, max: CUSTOM_MAX_SHAPES })}
          </span>
          <ModalClose>{t("drawCancel")}</ModalClose>
          <Button variant="primary" disabled={!result} onClick={() => { onUse(result!); onClose(); }}>{t("drawUse")}</Button>
        </ModalFoot>
      }>
          <div className={s.drawRow}>
            <div className={s.drawBoard}>
              <div className={s.drawFrame}>
                <div className={cx(s.drawArea, full && s.drawFull)} style={{ width: SIZE, height: SIZE }}>
                  <svg ref={area} width={SIZE} height={SIZE} data-testid="draw-area"
                    onPointerDown={(e) => {
                      if (full) return;
                      e.currentTarget.setPointerCapture(e.pointerId);
                      const p = point(e);
                      setDrag({ from: p, to: p });
                    }}
                    onPointerMove={(e) => drag && setDrag({ from: drag.from, to: point(e) })}
                    onPointerUp={() => {
                      if (pending && validShape(pending)) setShapes([...shapes, pending]);
                      setDrag(null);
                    }}
                    onPointerCancel={() => setDrag(null)}>
                    {lines.map((v, i) => (
                      <g key={v} className={cx(s.gridLine, i === CUSTOM_GRID / 2 && s.gridMid)}>
                        <line x1={v} y1={PAD} x2={v} y2={SIZE - PAD} />
                        <line x1={PAD} y1={v} x2={SIZE - PAD} y2={v} />
                      </g>
                    ))}
                  </svg>
                  {sym && <div className={s.drawInk}><SymbolGlyph sym={sym} size={SIZE} /></div>}
                  {/* where the cut-outs are, so a cut over empty space is still visible */}
                  {cuts.length > 0 && (
                    <svg className={s.drawCuts} width={SIZE} height={SIZE} viewBox="0 0 24 24" data-testid="draw-cuts">
                      {cuts.map((c, i) => <path key={i} d={coveredPath(c)} />)}
                    </svg>
                  )}
                  {!shown.length && !drag && <span className={s.drawEmpty}>{t("drawEmpty")}</span>}
                </div>
              </div>
              <div className={s.drawButtons}>
                <Button disabled={!shapes.length} onClick={() => setShapes(shapes.slice(0, -1))}>{t("drawUndo")}</Button>
                <Button disabled={!shapes.length} onClick={() => setShapes([])}>{t("drawClear")}</Button>
              </div>
            </div>
            <div className={s.drawSide}>
              <div className={s.drawGroup}>
                <div className={s.drawHead}>
                  <span className={s.drawName}>{t("drawShape")}</span>
                  {/* always there (hidden unless a triangle is chosen), so nothing below jumps */}
                  <KeyOpts label={t("drawDirection")} className={cx(s.drawDirs, shape !== "triangle" && s.keepPlace)} optClass={s.drawDir} value={dir} onPick={setDir}
                    options={DIRS.map((o) => ({ id: o.id, name: t(`drawDir.${o.id}`), face: <SymbolGlyph sym={o.icon} size={12} /> }))} />
                </div>
                <KeyOpts label={t("drawShape")} value={shape} onPick={pickShape}
                  options={SHAPES.map((o) => ({ id: o.id, name: t(`drawTool.${o.id}`), face: <SymbolGlyph sym={o.icon} size={20} /> }))} />
              </div>
              <div className={s.drawGroup}>
                <span className={s.drawName}>{t("drawPaint")}</span>
                <Tabs mode="radio" className={s.drawPaint} label={t("drawPaint")} value={paint} onChange={setPaint}
                  options={PAINTS.map((id) => ({ value: id, label: t(`drawPaintMode.${id}`), title: t(`drawPaintHint.${id}`), disabled: !allowed(shape).includes(id) }))} />
                <p className={s.drawNote}>{t(`drawPaintHint.${allowed(shape).includes(paint) ? paint : "fill"}`)}</p>
              </div>
              <div className={s.drawGroup}>
                <span className={s.drawName}>{t("drawExamples")}</span>
                <div className={s.drawExamples}>
                  {CUSTOM_EXAMPLES.map((ex) => (
                    <Button key={ex.id} title={t(`drawExample.${ex.id}`)} aria-label={t(`drawExample.${ex.id}`)} data-example={ex.id} onClick={() => setShapes(decodeCustomSymbol(ex.sym) ?? [])}>
                      <SymbolGlyph sym={ex.sym} size={26} />
                    </Button>
                  ))}
                </div>
              </div>
              <div className={s.drawIn}>
                <span className={s.drawNote}>{t("drawPreview")}</span>
                <div className={s.drawIn} data-testid="draw-preview">
                  {SAMPLES.map((c) => <span key={c.size} className={s.drawSample} style={{ background: c.hex, color: INK }}>{result && <SymbolGlyph sym={result} size={c.size} />}</span>)}
                </div>
              </div>
            </div>
          </div>
          <p className={s.drawTip} data-testid="draw-tip">{t("drawTip")}</p>
    </Modal>
  );
}
