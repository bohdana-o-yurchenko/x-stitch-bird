"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isLineStyle } from "@/core/symbols/lineStyles";
import { shapeSymbol } from "@/core/symbols/shapes";
import { isShapeSymbol } from "@/core/symbols/symbols";
import { cx, ui } from "../../common/widgets";
import { SymbolGlyph } from "../../common/SymbolGlyph";
import { Icon } from "../../common/Icon";
import { SymbolDrawer } from "./SymbolDrawer";
import { useLineSample } from "./useLineSample";
import s from "./keyEntry.module.css";
import { Button, Popover, Tabs } from "../../kit";

function LineSample({ sym, w, h }: { sym: string; w: number; h: number }) {
  const ref = useLineSample(sym, w, h);
  return <canvas ref={ref} style={{ width: w, height: h, display: "block" }} />;
}

/** Symbols in the order the picker offers them: shapes (basic, decorative), digits & letters, signs; or line styles. */
function symbolGroups(symbols: readonly string[], lines: boolean) {
  if (lines) return [{ key: "lines", items: symbols }];
  return [
    { key: "groupBasic", items: symbols.filter((x) => shapeSymbol(x)?.group === "basic") },
    { key: "groupDecorative", items: symbols.filter((x) => shapeSymbol(x)?.group === "decorative") },
    { key: "groupLetters", items: symbols.filter((x) => !isShapeSymbol(x) && /[0-9A-Za-z]/.test(x)) },
    { key: "groupSigns", items: symbols.filter((x) => !isShapeSymbol(x) && !/[0-9A-Za-z]/.test(x)) },
  ].filter((gr) => gr.items.length);
}

/**
 * One line: the current symbol and the next free ones to pick in one click, then "All" — a popover with the whole
 * set in tabs (Basic shapes · Decorative · Digits & letters · Signs). Line styles for backstitch.
 */
export function SymbolPicker({ value, used, symbols, onPick }: { value: string; used: Set<string>; symbols: readonly string[]; onPick: (s: string) => void }) {
  const t = useTranslations("keyDialog");
  const [pop, setPop] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  const lines = isLineStyle(value);
  const face = (sym: string) => (lines ? <LineSample sym={sym} w={40} h={18} /> : <SymbolGlyph sym={sym} size={17} />);
  const quick = [value, ...symbols.filter((x) => x !== value && !used.has(x)).slice(0, lines ? 2 : 5)];
  const groups = symbolGroups(symbols, lines);
  const [tab, setTab] = useState(() => Math.max(0, groups.findIndex((gr) => gr.items.includes(value))));
  const close = useCallback(() => setPop(false), []);
  const cell = (sym: string, close: boolean) => (
    <button key={sym} type="button" data-sym={sym} aria-pressed={sym === value} className={cx(s.symcell, lines && s.wide, sym === value && s.cur, used.has(sym) && s.used)} title={used.has(sym) ? t("symbolUsed") : ""} onClick={() => { onPick(sym); if (close) setPop(false); }}>
      {face(sym)}
    </button>
  );
  const items = groups[Math.min(tab, groups.length - 1)]!.items;
  return (
    <div className={s.choiceRow}>
      <span className={s.label}>{lines ? t("lineStyle") : t("symbol")}</span>
      <div className={s.quick} data-testid="symbol-quick" data-guide="symbol-quick">{quick.map((sym) => cell(sym, false))}</div>
      <Button ref={more} size="sm" className={s.allBtn} aria-expanded={!!pop} testId="symbol-button" onClick={() => setPop(!pop)}>{t("allSymbols")}</Button>
      {!lines && (
        <Button size="sm" className={s.allBtn} title={t("drawSymbol")} aria-label={t("drawSymbol")} testId="symbol-draw" data-guide="symbol-draw" onClick={() => { setPop(false); setDrawing(true); }}><Icon name="pencil" size={14} /></Button>
      )}
      {drawing && createPortal(<SymbolDrawer initial={value} onUse={onPick} onClose={() => setDrawing(false)} />, document.body)}
      <Popover anchor={more} open={pop} onClose={close} label={lines ? t("lineStyle") : t("symbol")} className={s.symPop} data={{ "data-symbol-pop": true, "data-no-shortcuts": true }}>
          {groups.length > 1 && (
            <Tabs look="pill" value={tab} onChange={setTab} options={groups.map((gr, i) => ({ value: i, label: t(`${gr.key}Tab`), title: t(gr.key) }))} />
          )}
          <div className={cx(s.symgrid, lines && s.lines)}>{items.map((sym) => cell(sym, true))}</div>
          <div className={ui.hint}>{t("symbolUsed")}</div>
      </Popover>
    </div>
  );
}
