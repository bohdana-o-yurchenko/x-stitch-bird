"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button, Icon, IconButton, NumberField, StockMeter, useDevice, type StockParts } from "../kit";
import s from "./ownStock.module.css";

/** A step of the amount: "skein", "1 m"; `title` says the whole of it. */
export interface StockStep {
  id: string;
  label: string;
  title: string;
  disabled?: boolean;
  onClick: () => void;
}

/** A piece of fabric: its size, and what it is for ("free", "for “Poppies”"). */
export interface StockPiece {
  id: string;
  size: string;
  note: string;
  /** None: it is set aside, or this can't be changed. */
  remove?: { label: string; press: () => void };
}

/**
 * How much of it one has, and the buttons that change it: a row to take, a row to add. A fabric: its pieces, the usual cuts to
 * add and a size of one's own. `label`: another name than "My stash" (the colour's own, over a list). Without `less` and `more`
 * (without `cuts`) it is only read.
 */
export function OwnStock({ label, amount, meter, less, more, pieces, cuts, onAdd, own: ownOpen = false }: {
  label?: string;
  /** "3 skeins"; none: "none yet". */
  amount?: string;
  /** What the projects need of it. */
  meter?: { parts: StockParts; label: string; hints?: { value?: string; coming?: string; missing?: string }; left?: string; right?: string } | null;
  less?: readonly StockStep[];
  more?: readonly StockStep[];
  pieces?: readonly StockPiece[];
  cuts?: readonly { w: number; h: number }[];
  onAdd?: (w: number, h: number) => void;
  /** Another size is being written. */
  own?: boolean;
}) {
  const t = useTranslations("stash");
  const touch = useDevice() !== "laptop", size = touch ? "lg" : undefined;
  const name = label ?? t("title");
  const steps = (of: readonly StockStep[], sign: "−" | "+", said: string) => (
    <div className={s.steps} style={{ "--n": of.length } as React.CSSProperties} role="group" aria-label={said}>
      {of.map((x) => <Button key={x.id} size={size} className={s.step} disabled={x.disabled} aria-label={x.title} onClick={x.onClick} testId={`${sign === "+" ? "add" : "take"}-${x.id}`}>{sign}{"\u00a0"}{x.label.replace(" ", "\u00a0")}</Button>)}
    </div>
  );
  return (
    <div className={s.stock}>
      <div>
        <p className={s.head}><span className={s.name}>{!label && <Icon name="spool" />}{name}</span><b className={s.amount} data-testid="stash-amount" aria-live="polite">{amount || t("none")}</b></p>
        {meter && <StockMeter className={s.meter} look={touch ? "words" : "bar"} label={meter.label} parts={meter.parts} hints={meter.hints} left={meter.left} right={meter.right} />}
      </div>
      {!!pieces?.length && (
        <ul className={s.pieces}>
          {pieces.map((p) => (
            <li key={p.id} data-testid="stash-piece"><span>{p.size}<small>{p.note}</small></span>{p.remove && <IconButton icon="trash" size={size} label={p.remove.label} onClick={p.remove.press} />}</li>
          ))}
        </ul>
      )}
      {(less || more) && <div className={s.rows}>{less && steps(less, "−", t("stockTake", { label: name }))}{more && steps(more, "+", t("stockAdd", { label: name }))}</div>}
      {cuts && onAdd && <Cuts cuts={cuts} onAdd={onAdd} size={size} start={ownOpen} />}
    </div>
  );
}

/** The usual cuts, and a size of one's own. */
function Cuts({ cuts, onAdd, size, start }: { cuts: readonly { w: number; h: number }[]; onAdd: (w: number, h: number) => void; size?: "lg"; start: boolean }) {
  const t = useTranslations("stash");
  const [own, setOwn] = useState(start ? { w: "", h: "" } : null);
  const w = Number(own?.w), h = Number(own?.h), ok = w > 0 && h > 0 && w <= 1000 && h <= 1000;
  if (own) return (
    <form className={s.own} onSubmit={(e) => {
      e.preventDefault();
      if (!ok) return;
      onAdd(w, h);
      setOwn(null);
    }} onKeyDown={(e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      setOwn(null);
    }}>
      <p>{t("ownSizeTitle")}</p>
      <div className={s.sizes}>
        <NumberField autoFocus={!start} size={size} label={t("width")} placeholder={t("width")} value={own.w} onChange={(v) => setOwn({ ...own, w: v })} />×
        <NumberField size={size} label={t("height")} placeholder={t("height")} value={own.h} onChange={(v) => setOwn({ ...own, h: v })} />{t("cm")}
      </div>
      <Button type="submit" variant="primary" size={size} wide disabled={!ok}>{t("add")}</Button>
    </form>
  );
  return (
    <div className={s.rows}>
      <div className={s.steps} style={{ "--n": 3 } as React.CSSProperties} role="group" aria-label={t("addPieceTitle")}>
        {cuts.map((c) => <Button key={`${c.w}x${c.h}`} size={size} className={s.step} aria-label={t("addPieceOf", { w: c.w, h: c.h })} onClick={() => onAdd(c.w, c.h)} testId={`add-${c.w}x${c.h}`}>+{"\u00a0"}{c.w}{"\u00a0"}×{"\u00a0"}{c.h}</Button>)}
      </div>
      <Button size={size} wide onClick={() => setOwn({ w: "", h: "" })}>{t("ownSize")}</Button>
    </div>
  );
}
