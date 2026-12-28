"use client";

import { useCallback, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { isLineStyle } from "@/core/symbols/lineStyles";
import { shapeSymbol } from "@/core/symbols/shapes";
import { isShapeSymbol } from "@/core/symbols/symbols";
import { SymbolGlyph } from "../../common/SymbolGlyph";
import { KeyOpts } from "./KeyOpts";
import { LineSample } from "./LineSample";
import { SymbolDrawer } from "./SymbolDrawer";
import s from "./keyForm.module.css";
import { Button, Choice, IconButton, Popover, Tabs, cx } from "../../kit";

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

/** How many the short row offers. */
const SHORT = 3;

/**
 * The short row: the one chosen and the next free ones. One pressed in it stays where it is (the ring goes to it);
 * only one taken from elsewhere ("All…", a drawn one, another kind's) comes first.
 */
function useShortRow(value: string, used: Set<string>, symbols: readonly string[]) {
  const fresh = () => [value, ...symbols.filter((x) => x !== value && !used.has(x)), ...symbols.filter((x) => x !== value && used.has(x))].slice(0, SHORT);
  const [row, setRow] = useState(fresh);
  if (row.includes(value) && row.every((x) => x === value || (!used.has(x) && symbols.includes(x)))) return row;
  const next = fresh();
  if (next.join("\n") === row.join("\n")) return row;
  setRow(next);
  return next;
}

/**
 * One line: a few symbols to pick in one press, then "All…" — the whole set above the row, in tabs (Basic shapes ·
 * Decorative · Digits & letters · Signs), where a press picks and closes. Line styles for backstitch.
 */
export function SymbolPicker({ value, used, symbols, onPick }: { value: string; used: Set<string>; symbols: readonly string[]; onPick: (s: string) => void }) {
  const t = useTranslations("keyDialog");
  const [pop, setPop] = useState(false);
  const [drawing, setDrawing] = useState(false);
  const line = useRef<HTMLDivElement>(null);
  const lines = isLineStyle(value);
  const row = useShortRow(value, used, symbols);
  const groups = symbolGroups(symbols, lines);
  const [tab, setTab] = useState(() => Math.max(0, groups.findIndex((gr) => gr.items.includes(value))));
  const close = useCallback(() => setPop(false), []);
  const label = lines ? t("lineStyle") : t("symbol");
  const option = (sym: string) => ({
    id: sym,
    name: used.has(sym) ? t("symbolUsed") : label,
    face: lines ? <LineSample sym={sym} w={32} h={18} /> : <SymbolGlyph sym={sym} size={18} />,
    faded: used.has(sym),
    data: { "data-sym": sym },
  });
  const items = groups[Math.min(tab, groups.length - 1)]!.items;
  return (
    <div ref={line}>
      <Choice group head label={label} className={s.set}>
        <div className={s.short}>
          <KeyOpts mode="pressed" label={label} testId="symbol-quick" data={{ "data-guide": "symbol-quick" }} value={value} onPick={onPick} options={row.map(option)} />
          <Button size="sm" aria-expanded={pop} testId="symbol-button" onClick={() => setPop(!pop)}>{t("allSymbols")}</Button>
          {!lines && (
            <IconButton icon="pencil" label={t("drawSymbol")} size="sm" testId="symbol-draw" data-guide="symbol-draw" onClick={() => { setPop(false); setDrawing(true); }} />
          )}
        </div>
      </Choice>
      {drawing && createPortal(<SymbolDrawer initial={value} onUse={onPick} onClose={() => setDrawing(false)} />, document.body)}
      <Popover anchor={line} open={pop} onClose={close} label={label} className={s.symPop} data={{ "data-symbol-pop": true, "data-no-shortcuts": true }}>
        {groups.length > 1 && (
          <Tabs mode="tabs" size="sm" wide value={tab} onChange={setTab} options={groups.map((gr, i) => ({ value: i, label: t(`${gr.key}Tab`), title: t(gr.key) }))} />
        )}
        <KeyOpts mode="pressed" label={label} className={cx(s.all, lines && s.allLines)} value={value} onPick={(sym) => { onPick(sym); setPop(false); }} options={items.map(option)} />
        <p className={s.popNote}>{t("symbolUsedHint")}</p>
      </Popover>
    </div>
  );
}
