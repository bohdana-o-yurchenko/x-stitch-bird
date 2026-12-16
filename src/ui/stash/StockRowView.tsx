"use client";

import { useRef, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { cx } from "../common/widgets";
import { Button, buttonClass, motion, Menu, NumberField, Popover, RowMenu, StockMeter } from "../kit";
import type { ColourLine, Hero, PieceChip, RowAction, StepOption } from "./useStockRows";
import type { Meter } from "./useStockWords";
import s from "./stockRow.module.css";

type Just = { n: number; key: string; text: string } | null;

/** The head over the Stash view's rows. */
export function StockHeadView({ what }: { what: string }) {
  const t = useTranslations("stash");
  return (
    <div className={s.head} aria-hidden>
      <span className={s.headWhat}>{what}</span>
      <span className={s.headMeter}>{t("stockHead")}</span>
      <span className={s.headMine}>{t("stashHead")}</span>
    </div>
  );
}

function MeterCell({ meter }: { meter: Meter }) {
  return <StockMeter parts={meter.parts} line1={<span title={meter.line1}>{meter.line1}</span>} line2={meter.line2 ? <span title={meter.line2}>{meter.line2}</span> : undefined} className={cx(s.meter, meter.parts ? s.barred : undefined)} testId="stock-meter" />;
}

/** The sign and, on pointing at the control, the amounts it takes or adds. Its place is kept, so nothing moves. */
function Pill({ sign, options, off }: { sign: "−" | "+"; options: StepOption[]; off?: boolean }) {
  const signEl = <i className={s.sign} aria-hidden>{sign}</i>;
  const opts = (
    <span className={s.opts}>
      {options.map((o) => (
        <button key={o.id} type="button" className={s.option} disabled={o.disabled || off} title={o.title} aria-label={o.title} onClick={o.onClick} data-testid={`${sign === "+" ? "add" : "take"}-${o.id}`}>{o.label}</button>
      ))}
    </span>
  );
  return (
    <span className={cx(s.pill, sign === "+" ? s.add : s.take, off && s.off)} role="group">
      {sign === "+" ? <>{signEl}{opts}</> : <>{opts}{signEl}</>}
    </span>
  );
}

function Amount({ hero, empty }: { hero: Hero; empty: boolean }) {
  return (
    // keyed by itself: a changed amount shows that it changed
    <b key={`${hero.n}${hero.unit}${hero.extra}`} className={cx(s.amount, empty && s.emptyAmount)}>
      <span><span className={s.n}>{empty ? "0" : hero.n}</span>{!empty && hero.unit && <span className={s.unit}> {hero.unit}</span>}</span>
      {!empty && hero.extra && <span className={s.extra}>+ {hero.extra}</span>}
    </b>
  );
}

/** A colour's row beside its name: the meter, then − amount + (a line for each Preciosa size), and the ⋯. */
export function ColourStockRowView({ meter, lines, actions, menuTitle, just, canEdit, field }: {
  meter: Meter; lines: ColourLine[]; actions: RowAction[]; menuTitle: string; just: Just; canEdit: boolean;
  /** The amount typed into, over the big number. */
  field: (line: ColourLine) => ReactNode;
}) {
  return (
    <div className={s.rest} data-testid="manager-row">
      {just && <span key={just.n} className={cx(s.tint, motion.flash)} aria-hidden />}
      <MeterCell meter={meter} />
      <div className={cx(s.control, !canEdit && s.readOnly)} data-testid="row-stash">
        {lines.map((l) => (
          <div key={l.item.id} className={s.line}>
            {canEdit && <span className={s.side}><Pill sign="−" options={l.take} off={l.empty} /></span>}
            <span className={s.value}>
              {just?.key === l.item.id && <span key={just.n} className={s.delta} aria-hidden>{just.text}</span>}
              {l.size && <small className={s.size}>{l.size}</small>}
              <span className={s.typed}>
                {canEdit && field(l)}
                <span className={s.over} title={l.words}><Amount hero={l.hero} empty={l.empty} /></span>
                {!canEdit && <span className={s.sr} data-testid="row-amount">{l.words}</span>}
              </span>
            </span>
            {canEdit && <span className={s.side}><Pill sign="+" options={l.add} /></span>}
          </div>
        ))}
      </div>
      {canEdit && <RowMenu title={menuTitle} items={actions} />}
    </div>
  );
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
            <Menu className={cx(buttonClass({ variant: "soft", size: "sm" }), s.addPiece)} title={t("addPieceTitle")} label={`${t("addPiece")} ▾`} testId="add-piece"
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
      {canEdit && <RowMenu title={menuTitle} items={actions} />}
    </div>
  );
}
