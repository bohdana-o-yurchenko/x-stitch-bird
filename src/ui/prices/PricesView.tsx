"use client";

import { CURRENCIES, type Currency } from "@/core/projects/projectPrices";
import type { PriceLine } from "@/core/stash/prices";
import { Modal, ui } from "../common/widgets";
import { currencySign, NumberField, Select } from "../kit";
import { rowKey, SECTIONS } from "./priceRows";
import s from "./prices.module.css";
import type { PricesDialogVM } from "./usePricesDialog";

export function PricesView({ onClose, t, locale, currency, setCurrency, rows, draft, setDraft, unit, save }: PricesDialogVM & { onClose: () => void }) {
  const row = (l: PriceLine) => {
    const label = l.table === "fabric" ? t("fabricPiece") : l.label;
    const k = rowKey(l);
    return (
      <label key={k} className={s.row}>
        <span className={s.name} title={label}>{label}</span>
        <NumberField size="md" min={0} step="any" inputMode="decimal" value={draft[k] ?? ""} onChange={(v) => setDraft((d) => ({ ...d, [k]: v }))}
          label={`${label}, ${unit(l.per)}`} testId={`price-${l.table}-${l.key || "piece"}`} />
        <span className={s.per}>{unit(l.per)}</span>
      </label>
    );
  };

  return (
    <Modal title={t("title")} help="project#prices" onClose={onClose} testId="prices-dialog"
      buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: save, testId: "prices-save" }]}>
      <p className={ui.hint}>{t("intro")}</p>
      <label className={s.row}>
        <span className={s.name}>{t("currency")}</span>
        <Select size="md" className={s.wide} value={currency} onChange={(v) => setCurrency(v as Currency)} testId="prices-currency"
          options={CURRENCIES.map((c) => ({ value: c, label: `${currencySign(c, locale)} · ${c}` }))} />
      </label>
      {SECTIONS.map((table) => rows[table].length > 0 && (
        <section key={table}>
          <h3 className={s.head}>{t(`section_${table}`)}</h3>
          {rows[table].map(row)}
        </section>
      ))}
    </Modal>
  );
}
