"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { WantUnit } from "@/core/stash/wants";
import { Icon } from "../common/Icon";
import s from "./shopControls.module.css";
import { Button, Select } from "../kit";

/** The number to buy: − [n] + and the unit; typed into, Enter or leaving it saves. */
export function StepperView({ n, unit, step, label, disabled, onChange, bare, boxed }: { n: number; unit: WantUnit; step: number; label: string; disabled: boolean; onChange: (n: number) => void; bare?: boolean; /** In a border of its own (Ordering). */ boxed?: boolean }) {
  const t = useTranslations("stash");
  const [draft, setDraft] = useState<string | null>(null);
  const commit = () => {
    if (draft === null) return;
    const v = Number(draft.replace(",", ".").trim() || 0);
    setDraft(null);
    if (Number.isFinite(v) && v >= 0 && v <= 9999) onChange(unit === "grams" ? Math.round(v * 100) / 100 : Math.round(v));
  };
  return (
    <span className={boxed ? `${s.stepper} ${s.boxed}` : s.stepper} data-testid="to-buy">
      {!bare && <span className={s.toBuy}>{t("toBuy")}</span>}
      <button type="button" className={s.step} disabled={disabled || n <= 0} onClick={() => onChange(Math.max(0, n - step))} aria-label={t("buyLess", { code: label })}>−</button>
      <input className={s.n} value={draft ?? (n ? String(n) : "")} placeholder="0" inputMode="decimal" disabled={disabled} aria-label={t("toBuyOf", { code: label })}
        onFocus={(e) => {
          setDraft(n ? String(n) : "");
          const el = e.currentTarget;
          requestAnimationFrame(() => el.select());
        }}
        onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === "Escape") setDraft(null);
        }} data-testid="to-buy-n" />
      <button type="button" className={s.step} disabled={disabled} onClick={() => onChange(n + step)} aria-label={t("buyMore", { code: label })}>+</button>
      <span className={s.unit}>{t(`unitWord_${({ skeins: "skein", packs: "pack", loose: "bead", grams: "gram" } as const)[unit]}`, { n })}</span>
    </span>
  );
}

/** Bought · Ordered: the two ways a row is bought (no `onBuy`: only ordered — the Shopping views). */
export function GetButtonsView({ onBuy, onOrder, disabled }: { onBuy?: () => void; onOrder: () => void; disabled?: boolean }) {
  const t = useTranslations("projectsPage");
  return (
    <span className={s.get}>
      {onBuy && <Button size="sm" className={s.bought} disabled={disabled} onClick={onBuy} title={t("boughtTitle")} testId="bought">{t("bought")}</Button>}
      <Button size="sm" disabled={disabled} onClick={onOrder} title={t("orderedTitle")} testId="order">{t("orderIt")}</Button>
    </span>
  );
}

/** The amount to buy of a colour (read-only: the amount, or nothing). */
export function ToBuyReadOnlyView({ n, unit }: { n: number; unit: WantUnit }) {
  const tp = useTranslations("projectsPage");
  return n ? <b className={s.readOnly}>{tp(`unit_${unit}`, { n })}</b> : null;
}

/** A fabric to order: a size, then Ordered — or on the list. */
export function FabricToBuyView({ choices, size, onSize, list, onList, onOrder }: { choices: string[]; size: string; onSize: (v: string) => void; list: boolean; onList: () => void; onOrder: () => void }) {
  const t = useTranslations("stash");
  return (
    <span className={s.buy}>
      <Select className={s.size} label={t("pieceToBuy")} value={size} onChange={onSize} testId="piece-size">
        {choices.map((c) => <option key={c} value={c}>{c.replace("x", " × ")} {t("cm")}</option>)}
      </Select>
      {list && <Button variant="ghost" size="sm" onClick={onList} title={t("listPiece")} aria-label={t("listPiece")} testId="fabric-list"><Icon name="cart" size={14} /></Button>}
      <GetButtonsView onOrder={onOrder} />
    </span>
  );
}
