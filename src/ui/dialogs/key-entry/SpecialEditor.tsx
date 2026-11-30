"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { SpecialDef, SpecialLine } from "@/core/pattern/types";
import { BUILT_IN_SPECIALS, cleanSpecialDef, MAX_SPECIAL } from "@/core/specials/specials";
import type { SpecialDraft } from "@/editor/actions/specials";
import { cx, ui } from "../../common/widgets";
import { SpecialDiagram, arrowHead, diagramScale, threadWidth } from "../../common/SpecialDiagram";
import { HelpLink } from "../../common/HelpLink";
import s from "./keyEntry.module.css";

type Pt = { x: number; y: number };

/** The stage's square, px: every stitch drawn as large as fits in it, a cell at most MAX_CELL (common/SpecialDiagram). */
const STAGE = 400, MAX_CELL = 400;

const sameLine = (a: SpecialLine, b: SpecialLine) =>
  (a.x1 === b.x1 && a.y1 === b.y1 && a.x2 === b.x2 && a.y2 === b.y2) || (a.x1 === b.x2 && a.y1 === b.y2 && a.x2 === b.x1 && a.y2 === b.y1);

/** 1–12 cells; anything else typed (empty, 0, 99, 2.5) is the nearest of those, 1 when there's no number. */
const clampSize = (n: number) => (Number.isFinite(n) ? Math.min(MAX_SPECIAL, Math.max(1, Math.round(n))) : 1);
const fits = (l: SpecialLine, w: number, h: number) => Math.max(l.x1, l.x2) <= w && Math.max(l.y1, l.y2) <= h;

const move = <T,>(list: T[], from: number, to: number) => {
  const out = [...list], [x] = out.splice(from, 1);
  out.splice(to, 0, x!);
  return out;
};

/**
 * Draws a special stitch of one's own, or changes one (SPEC §15.58): a block of a fixed number of cells and its
 * stitches in sewing order, drawn one stitch at a time as it's sewn: a click where the needle comes up, a click where it
 * goes down (or a drag from one to the other); the next starts afresh. The numbers on the drawing are the order; rows
 * of the list beside it are dragged to change it, turned the other way round, or taken away. **Play** shows it sewn. It
 * can start from a built-in stitch. Once the chart has it, its size stays.
 */
export function SpecialEditor({ initial, asNew, sizeLocked, builtInName, onSave, onClose }: {
  initial?: SpecialDef;
  /** `initial` is only where a new one starts (a copy, one's own made from a built-in): saved as a new stitch. */
  asNew?: boolean;
  /** The chart has it: width and height can't change. */
  sizeLocked?: boolean;
  builtInName: (d: SpecialDef) => string;
  onSave: (d: SpecialDraft) => boolean;
  onClose: () => void;
}) {
  const t = useTranslations("specials");
  const td = useTranslations("dialogs");
  /** Width and height as typed (as the New dialog's size: anything while typing, held to 1–12 on leaving the box). */
  const [wIn, setW] = useState(initial?.w ?? 2);
  const [hIn, setH] = useState(initial?.h ?? 2);
  const w = clampSize(wIn), h = clampSize(hIn);
  const [lines, setLines] = useState<SpecialLine[]>(initial?.lines ?? []);
  const [name, setName] = useState(initial?.name ?? "");
  const [sel, setSel] = useState<number | null>(null);
  /** The line being drawn, as on the chart's backstitch: where the last stitch ended; the point under the pointer. */
  const [chain, setChain] = useState<Pt | null>(null);
  const [hover, setHover] = useState<Pt | null>(null);
  const chainRef = useRef<Pt | null>(null), downRef = useRef<Pt | null>(null);
  /** A row being dragged to another place in the order, and the row it would go to. */
  const [dragFrom, setDragFrom] = useState<number | null>(null);
  const [dropAt, setDropAt] = useState<number | null>(null);
  /** A row of the list under the pointer: its stitch lights up. */
  const [hot, setHot] = useState<number | null>(null);
  /** While playing: how many stitches are sewn so far. */
  const [shown, setShown] = useState<number | null>(null);
  const area = useRef<SVGSVGElement>(null);
  const { cell, pad: PAD } = diagramScale(w, h, STAGE, MAX_CELL);
  const X = (v: number) => PAD + v * cell, Y = X;

  const remove = (i: number) => {
    setLines(lines.filter((_, j) => j !== i));
    setSel(null);
  };
  const moveChain = (pt: Pt | null) => {
    chainRef.current = pt;
    setChain(pt);
  };
  /** One stitch from `a` to `b`: none of zero length, none twice. */
  const addStitch = (a: Pt, b: Pt) => {
    if (a.x === b.x && a.y === b.y) return;
    const l = { x1: a.x, y1: a.y, x2: b.x, y2: b.y };
    setLines((ls) => (ls.some((o) => sameLine(o, l)) ? ls : [...ls, l]));
  };
  useEffect(() => {
    // Esc closes only this dialog, not the one under it
    const key = (e: KeyboardEvent) => {
      // Esc ends the line being drawn first, then closes
      if (e.key === "Escape") return void (e.stopPropagation(), chainRef.current ? moveChain(null) : onClose());
      if ((e.key === "Delete" || e.key === "Backspace") && sel !== null && !(e.target as Element).closest?.("input")) {
        e.preventDefault();
        remove(sel);
      }
    };
    window.addEventListener("keydown", key, true);
    return () => window.removeEventListener("keydown", key, true);
  });

  useEffect(() => {
    if (shown === null) return;
    if (shown >= lines.length) {
      const done = setTimeout(() => setShown(null), 900);
      return () => clearTimeout(done);
    }
    const next = setTimeout(() => setShown(shown + 1), 550);
    return () => clearTimeout(next);
  }, [shown, lines.length]);

  /** The half-grid point nearest the pointer, inside the block. */
  const point = (e: React.PointerEvent): Pt => {
    const r = area.current!.getBoundingClientRect(), snap = (px: number, max: number) => Math.max(0, Math.min(max, Math.round(((px - PAD) / cell) * 2) / 2));
    return { x: snap(e.clientX - r.left, w), y: snap(e.clientY - r.top, h) };
  };
  /**
   * The size typed is settled (the box left, Enter): held to 1–12, and the stitches that no longer fit go. While
   * typing the drawing follows the size, but nothing is taken away — "12" typed through "1" keeps every stitch.
   */
  const settleSize = () => {
    setW(w);
    setH(h);
    setLines((ls) => ls.filter((l) => fits(l, w, h)));
    setSel(null);
    moveChain(null);
  };
  const startFrom = (id: string) => {
    const d = BUILT_IN_SPECIALS.find((x) => x.id === id);
    if (!d || (sizeLocked && (d.w !== w || d.h !== h))) return;
    setW(d.w);
    setH(d.h);
    setLines(d.lines.map((l) => ({ ...l })));
    moveChain(null);
    if (!name) setName(builtInName(d));
    setSel(null);
  };
  const result = cleanSpecialDef({ id: "own:draft", name, w, h, lines });
  // stitches outside a size still being typed aren't drawn (they go once it's settled)
  const visible = (shown === null ? lines : lines.slice(0, shown)).filter((l) => fits(l, w, h));
  const starts = BUILT_IN_SPECIALS.filter((d) => !sizeLocked || (d.w === w && d.h === h));

  const title = initial && !asNew ? t("editTitle") : t("drawTitle");
  return (
    <div className={ui.backdrop} onPointerDown={(e) => e.target === e.currentTarget && onClose()}>
      {/* the same frame as the large dialogs (Print): settings on the left, the work on a stage on the right, one size
          whatever the stitch — the stitch is drawn as large as the stage allows */}
      <div className={cx(ui.modal, ui.wide, s.specialEditor)} role="dialog" aria-modal="true" aria-label={title} data-no-shortcuts data-testid="special-editor">
        <h2>{title}<HelpLink to="key#specials" /></h2>
        <div className={ui.modalBody}>
          <div className={s.edLayout}>
            <div className={s.edSettings}>
              <section className={s.edGroup}>
                <h3>{t("aboutIt")}</h3>
                <label className={s.edField}>
                  <span>{t("name")}</span>
                  <input className={ui.input} value={name} maxLength={40} placeholder={t("namePlaceholder")} data-testid="special-name" onChange={(e) => setName(e.target.value)} />
                </label>
                <div className={s.edField} title={sizeLocked ? t("sizeLocked") : undefined}>
                  <span>{t("size")}</span>
                  {/* as the New dialog's size: W and H before the boxes */}
                  <div className={s.edSize}>
                    <span className={s.edAxis} aria-hidden>{td("w")}</span>
                    <input className={cx(ui.input, s.edNum)} type="number" min={1} max={MAX_SPECIAL} aria-label={t("width")} disabled={sizeLocked} data-testid="special-w"
                      value={Number.isFinite(wIn) ? wIn : ""} onChange={(e) => setW(e.target.valueAsNumber)} onBlur={settleSize} onKeyDown={(e) => e.key === "Enter" && settleSize()} />
                    <span className={s.edTimes}>×</span>
                    <span className={s.edAxis} aria-hidden>{td("h")}</span>
                    <input className={cx(ui.input, s.edNum)} type="number" min={1} max={MAX_SPECIAL} aria-label={t("height")} disabled={sizeLocked} data-testid="special-h"
                      value={Number.isFinite(hIn) ? hIn : ""} onChange={(e) => setH(e.target.valueAsNumber)} onBlur={settleSize} onKeyDown={(e) => e.key === "Enter" && settleSize()} />
                    <span className={ui.hint}>{t("cells")}</span>
                  </div>
                </div>
                {sizeLocked && <p className={cx(ui.hint, s.edNote)}>{t("sizeLocked")}</p>}
                {starts.length > 0 && (
                  <label className={s.edField}>
                    <span>{t("startFrom")}</span>
                    <select className={ui.input} value="" data-testid="special-start" onChange={(e) => startFrom(e.target.value)}>
                      <option value="">—</option>
                      {starts.map((d) => <option key={d.id} value={d.id}>{builtInName(d)}</option>)}
                    </select>
                  </label>
                )}
              </section>
              <section className={cx(s.edGroup, s.edStitches)}>
                <div className={s.edGroupHead}>
                  <h3 data-testid="special-count">{t("count", { n: lines.length })}</h3>
                  <button type="button" className={cx(ui.btn, ui.sm)} disabled={!lines.length} data-testid="special-play" onClick={() => { setSel(null); setShown(0); }}>▶ {t("play")}</button>
                </div>
                <ol className={s.specialList} data-testid="special-list">
                  {lines.map((l, i) => (
                    // dragged up or down the list to change the sewing order
                    <li key={i} className={cx(i === sel && s.on, i === dragFrom && s.dragging, dropAt === i && dragFrom !== null && dragFrom !== i && (dropAt < dragFrom ? s.dropBefore : s.dropAfter))}
                      draggable title={t("dragHint")} data-testid="special-row"
                      onClick={() => setSel(i === sel ? null : i)} onPointerEnter={() => setHot(i)} onPointerLeave={() => setHot(null)}
                      onDragStart={(e) => { setDragFrom(i); e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", String(i)); }}
                      onDragOver={(e) => { if (dragFrom === null) return; e.preventDefault(); e.dataTransfer.dropEffect = "move"; if (dropAt !== i) setDropAt(i); }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (dragFrom !== null && dragFrom !== i) {
                          setLines(move(lines, dragFrom, i));
                          setSel(i);
                        }
                        setDragFrom(null);
                        setDropAt(null);
                      }}
                      onDragEnd={() => { setDragFrom(null); setDropAt(null); }}>
                      <span className={s.grip} aria-hidden>⋮⋮</span>
                      <span className={s.specialListNum}>{i + 1}</span>
                      <span className={s.specialListText}>{t("stitchN", { up: i * 2 + 1, down: i * 2 + 2 })}</span>
                      <button type="button" className={ui.iconbtn} title={t("reverse")} aria-label={t("reverse")} data-testid="special-reverse" onClick={(e) => { e.stopPropagation(); setLines(lines.map((x, j) => (j === i ? { x1: x.x2, y1: x.y2, x2: x.x1, y2: x.y1 } : x))); }}>⇄</button>
                      <button type="button" className={ui.iconbtn} title={t("removeStitch")} aria-label={t("removeStitch")} onClick={(e) => { e.stopPropagation(); remove(i); }}>✕</button>
                    </li>
                  ))}
                  {!lines.length && <li className={s.edEmpty}>{t("emptyList")}</li>}
                </ol>
                <div className={s.specialSideFoot}>
                  <button type="button" className={cx(ui.btn, ui.sm)} disabled={!lines.length} onClick={() => { setLines(lines.slice(0, -1)); setSel(null); }}>{t("undo")}</button>
                  <button type="button" className={cx(ui.btn, ui.sm)} disabled={!lines.length} onClick={() => { setLines([]); setSel(null); moveChain(null); }}>{t("clear")}</button>
                </div>
              </section>
            </div>
            <div className={s.edStage}>
              <div className={s.edSheet}>
                {/* one stitch at a time, as it's sewn: a click where the needle comes up, a click where it goes down (or a
                    drag from one to the other) — then the next starts afresh wherever; Esc or a right-click lets go of a
                    stitch begun */}
                <SpecialDiagram w={w} h={h} lines={visible} room={STAGE} maxCell={MAX_CELL} lit={(i) => i === sel || i === hot} svgRef={area} data-testid="special-area" data-drawing={chain ? "" : undefined}
                  onPointerDown={(e) => {
                    if (e.button === 2) return;
                    e.currentTarget.setPointerCapture(e.pointerId);
                    const pt = point(e), up = chainRef.current;
                    setShown(null);
                    setSel(null);
                    // the second click: where the needle goes down — the stitch is done, the next one begins afresh
                    if (up) {
                      addStitch(up, pt);
                      moveChain(null);
                      downRef.current = null;
                      return;
                    }
                    moveChain(pt);
                    downRef.current = pt;
                  }}
                  onPointerMove={(e) => setHover(point(e))}
                  onPointerUp={(e) => {
                    const pt = point(e), up = chainRef.current;
                    // a drag from one point to another: that stitch, done
                    if (downRef.current && up && (pt.x !== up.x || pt.y !== up.y)) {
                      addStitch(up, pt);
                      moveChain(null);
                    }
                    downRef.current = null;
                  }}
                  onPointerLeave={() => setHover(null)}
                  onPointerCancel={() => (downRef.current = null)}
                  onDoubleClick={() => moveChain(null)}
                  onContextMenu={(e) => {
                    e.preventDefault();
                    moveChain(null);
                  }}>
                  {/* the stitch being made, as a stitch: a thread's thickness, dashed, an arrowhead to where it would go
                      down — in the gradient's deep colour, which every theme (310 too) keeps clear on the paper */}
                  {chain && hover && (hover.x !== chain.x || hover.y !== chain.y) && (() => {
                    const width = threadWidth(cell), a = arrowHead(X(chain.x), Y(chain.y), X(hover.x), Y(hover.y), width);
                    return (
                      <g className={s.specialPending} data-testid="special-pending">
                        <line x1={X(chain.x)} y1={Y(chain.y)} x2={a.end.x} y2={a.end.y} strokeWidth={width} strokeDasharray={`${width * 1.6} ${width * 1.2}`} />
                        <polygon points={a.points} />
                      </g>
                    );
                  })()}
                  {chain && <circle className={s.specialChainEnd} cx={X(chain.x)} cy={Y(chain.y)} r={Math.max(5, threadWidth(cell) * 0.8)} />}
                  {hover && <circle className={s.specialHover} cx={X(hover.x)} cy={Y(hover.y)} r={Math.max(6, threadWidth(cell) * 1.2)} />}
                </SpecialDiagram>
              </div>
              <ul className={s.edHints}>
                <li>{t.rich("hintClick", { b: (c) => <b>{c}</b> })}</li>
                <li>{t.rich("hintEnd", { b: (c) => <b>{c}</b> })}</li>
                <li>{t.rich("hintOrder", { b: (c) => <b>{c}</b> })}</li>
              </ul>
            </div>
          </div>
        </div>
        <div className={ui.modalFoot}>
          <button type="button" className={ui.btn} onClick={onClose}>{t("cancel")}</button>
          <button type="button" className={cx(ui.btn, ui.primary)} disabled={!result} data-testid="special-save"
            onClick={() => { if (onSave({ ...(initial && !asNew ? { id: initial.id } : {}), name: result!.name, w: result!.w, h: result!.h, lines: result!.lines })) onClose(); }}>
            {t("save")}
          </button>
        </div>
      </div>
    </div>
  );
}
