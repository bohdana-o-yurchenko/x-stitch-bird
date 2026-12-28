"use client";

import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import { Button, buttonClass, Menu, MoreMenu, motion, NumberField, Popover, StockMeter } from "../kit";
import type { PieceChip, RowAction } from "./useStockRows";
import type { Meter } from "./useStockWords";
import s from "./stockRow.module.css";

type Just = { n: number; key: string; text: string } | null;

function MeterCell({ meter }: { meter: Meter }) {
  return <StockMeter look="words" label={meter.line1} parts={meter.parts} left={meter.line1} right={meter.line2} className={s.meter} testId="stock-meter" />;
}

/** A fabric's row beside its name: the meter, then the pieces and "+ piece", and the ⋯. */
export function FabricStockRowView({ meter, chips, cuts, add, actions, menuTitle, just, canEdit }: {
  meter: Meter; chips: PieceChip[]; cuts: { w: number; h: number; label: string }[]; add: (w: number, h: number) => void; actions: RowAction[]; menuTitle: string; just: Just; canEdit: boolean;
}) {
  const t = useTranslations("stash");
  const anchor = useRef<HTMLSpanElement>(null);
  const [own, setOwn] = useState<{ w: string; h: string } | null>(null);
  const ok = !!own && Number(own.w) > 0 && Number(own.h) > 0 && Number(own.w) <= 1000 && Number(own.h) <= 1000;
  return (
    <div className={s.rest} data-testid="manager-row">
      {just && <span key={just.n} className={cx(s.tint, motion.flash)} aria-hidden />}
      <MeterCell meter={meter} />
      <div className={cx(s.pieces, !canEdit && s.readOnly)} data-testid="row-stash">
        {chips.map((c, i) => (
          <span key={c.id} className={cx(s.chip, c.locked && s.locked, c.small && s.small, c.fresh && motion.flash, i >= 2 && s.wideOnly)} title={c.title} data-testid="piece-chip">
            {c.label}
            {c.locked && <span aria-hidden>🔒</span>}
            {canEdit && c.onRemove && <button type="button" className={s.x} onClick={c.onRemove} aria-label={t("removePiece", { w: c.label, h: "" })}>✕</button>}
          </span>
        ))}
        {chips.length > 2 && <span className={cx(s.chip, s.more, s.narrowOnly)} title={chips.slice(2).map((c) => c.label).join(", ")}>+{chips.length - 2}</span>}
        {chips.length > 3 && <span className={cx(s.chip, s.more, s.wideOnly)} title={chips.slice(3).map((c) => c.label).join(", ")}>+{chips.length - 3}</span>}
        {canEdit && (
          <span ref={anchor}>
            <Menu className={cx(buttonClass({ size: "sm" }), s.addPiece)} title={t("addPieceTitle")} label={`${t("addPiece")} ▾`} testId="add-piece"
              items={[...cuts.map((c) => ({ label: c.label, onClick: () => add(c.w, c.h) })), "-", { label: t("ownSize"), onClick: () => setOwn({ w: "", h: "" }) }]} />
          </span>
        )}
        <Popover anchor={anchor} open={!!own} onClose={() => setOwn(null)} label={t("ownSize")}>
          <form className={s.own} onSubmit={(e) => {
            e.preventDefault();
            if (!ok) return;
            add(Number(own!.w), Number(own!.h));
            setOwn(null);
          }}>
            <NumberField autoFocus label={t("width")} placeholder={t("width")} value={own?.w ?? ""} onChange={(w) => setOwn((o) => o && { ...o, w })} className={s.cm} />
            ×
            <NumberField label={t("height")} placeholder={t("height")} value={own?.h ?? ""} onChange={(h) => setOwn((o) => o && { ...o, h })} unit={t("cm")} className={s.cm} />
            <Button type="submit" size="sm" variant="primary" disabled={!ok}>{t("add")}</Button>
          </form>
        </Popover>
      </div>
      {canEdit && <MoreMenu row label={menuTitle} items={actions} />}
    </div>
  );
}
