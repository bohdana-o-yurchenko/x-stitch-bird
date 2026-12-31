"use client";

import { useTranslations } from "next-intl";
import { PRECIOSA_SIZES, type BeadStash, type PreciosaSize } from "@/core/stash/stash";
import { OwnStock, type StockStep } from "../common/OwnStock";
import { ui } from "../common/widgets";
import { Button, Select, useDevice, type StockParts } from "../kit";
import s from "./stash.module.css";

/** What the projects need of a colour, as `OwnStock` takes it (null: none need it). */
export interface NeedMeter {
  parts: StockParts;
  label: string;
  hints: { value?: string; coming?: string; missing?: string };
  left: string;
  right: string;
}

export interface Amounts {
  /** In words; "" none. */
  said: string;
  some: boolean;
  take: readonly StockStep[];
  add: readonly StockStep[];
  onRemoveAll: () => void;
}

/** One entry's amount with its − and + (read-only: said, and all of it can still be taken out). */
export function ColourStockView({ said, some, take, add, onRemoveAll, canEdit, meter, label }: Amounts & { canEdit: boolean; meter?: NeedMeter | null; /** Instead of "My stash" (a Preciosa size). */ label?: string }) {
  const t = useTranslations("stash");
  const size = useDevice() === "laptop" ? undefined : "lg";
  return (
    <div className={s.steps}>
      <OwnStock label={label} amount={said} meter={meter} less={canEdit ? take : undefined} more={canEdit ? add : undefined} />
      {!canEdit && some && <Button icon="trash" testId="stock-remove-all" size={size} wide onClick={onRemoveAll}>{t("removeAll")}</Button>}
    </div>
  );
}

/** Preciosa sold by weight: an amount for each size there is, and a size more to add. */
export function PreciosaStockView({ entries, size, onSize, canEdit, meter, add, renderEntry }: {
  entries: readonly BeadStash[];
  size: PreciosaSize;
  onSize: (v: PreciosaSize) => void;
  canEdit: boolean;
  meter: NeedMeter | null;
  /** What + does for the size picked. */
  add: readonly StockStep[];
  renderEntry: (e: BeadStash, label: string, meter: NeedMeter | null) => React.ReactNode;
}) {
  const t = useTranslations("stash");
  const big = useDevice() === "laptop" ? undefined : "lg";
  const sizes = Object.keys(PRECIOSA_SIZES) as PreciosaSize[];
  return (
    <div className={s.steps}>
      {entries.length ? entries.map((e, i) => renderEntry(e, `${t("title")}, ${e.size}`, i ? null : meter)) : <OwnStock meter={meter} />}
      {canEdit && !entries.some((e) => e.size === size) && (
        <div className={s.sizeAdd}>
          <Select className={s.sizeSelect} testId="bead-size" size={big} label={t("size")} value={size} onChange={(v) => onSize(v as PreciosaSize)}>
            {sizes.map((x) => <option key={x} value={x}>{x}</option>)}
          </Select>
          {add.map((o) => <Button key={o.id} size={big} disabled={o.disabled} aria-label={o.title} onClick={o.onClick} testId={`add-${o.id}`}>+{"\u00a0"}{o.label.replace(" ", "\u00a0")}</Button>)}
        </div>
      )}
      <p className={ui.hint}>{t("gramsHint")}</p>
    </div>
  );
}
