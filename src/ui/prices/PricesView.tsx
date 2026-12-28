"use client";

import { CURRENCIES, type Currency } from "@/core/projects/projectPrices";
import type { PriceLine } from "@/core/stash/prices";
import { AmountRow } from "../common/AmountRow";
import { Modal, ui } from "../common/widgets";
import { Card, currencySign, Field, type IconName, Select } from "../kit";
import { rowKey, SECTIONS } from "./priceRows";
import s from "./prices.module.css";
import type { PricesDialogVM } from "./usePricesDialog";

const SIGN: Record<(typeof SECTIONS)[number], IconName> = { floss: "spool", beads: "bead", own: "spool", fabric: "cloth", items: "list" };

export function PricesView({ onClose, t, locale, currency, setCurrency, rows, draft, setDraft, unit, save }: PricesDialogVM & { onClose: () => void }) {
  const row = (l: PriceLine) => {
    const label = l.table === "fabric" ? t("fabricPiece") : l.label;
    const k = rowKey(l);
    return (
      <AmountRow key={k} what={label} per={unit(l.per)}
        field={{ min: 0, step: "any", inputMode: "decimal", value: draft[k] ?? "", onChange: (v) => setDraft((d) => ({ ...d, [k]: v })), label: `${label}, ${unit(l.per)}`, testId: `price-${l.table}-${l.key || "piece"}` }} />
    );
  };

  return (
    <Modal icon="cart" title={t("title")} help="project#prices" onClose={onClose} testId="prices-dialog"
      buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: save, testId: "prices-save" }]}>
      <div className={s.form}>
        <p className={ui.hint}>{t("intro")}</p>
        <Field label={t("currency")}>
          <Select value={currency} onChange={(v) => setCurrency(v as Currency)} testId="prices-currency"
            options={CURRENCIES.map((c) => ({ value: c, label: `${currencySign(c, locale)} · ${c}` }))} />
        </Field>
        <div>
          {SECTIONS.map((table) => rows[table].length > 0 && (
            <Card key={table} block icon={SIGN[table]} title={t(`section_${table}`)}>{rows[table].map(row)}</Card>
          ))}
        </div>
      </div>
    </Modal>
  );
}
