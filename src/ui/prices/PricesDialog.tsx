"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { byGram, CURRENCIES, CUT_KEYS, keyLabel, type Currency, type Prices } from "@/core/stash/prices";
import { pricesStore } from "@/editor/prices";
import { Modal, ui } from "../common/widgets";
import { showToast } from "../common/PageToast";
import { NumberField, Select } from "../kit";
import { currencySign } from "./usePrices";
import s from "./prices.module.css";

type Table = "floss" | "beads" | "fabric";

/** A table as typed: "" for no price. */
const typed = (t: Record<string, number>) => Object.fromEntries(Object.entries(t).map(([k, v]) => [k, String(v)]));
function kept(t: Record<string, string>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(t)) {
    const n = Number(v.replace(",", "."));
    if (n > 0) out[k] = Math.round(n * 100) / 100;
  }
  return out;
}

/**
 * Prices (BACKLOG B56), one dialog: the currency; a skein of each floss brand, a pack of each bead series (a gram of
 * Preciosa), a piece of each usual cut of fabric. Shown: the brands and series that what's being priced uses (`keys`),
 * and any already priced; DMC always. Empty: no price.
 */
export function PricesDialog({ prices, keys, onClose }: { prices: Prices; keys: { floss: string[]; beads: string[] }; onClose: () => void }) {
  const t = useTranslations("prices");
  const locale = useLocale();
  const [currency, setCurrency] = useState<Currency>(prices.currency);
  const [draft, setDraft] = useState<Record<Table, Record<string, string>>>({ floss: typed(prices.floss), beads: typed(prices.beads), fabric: typed(prices.fabric) });
  const shown = (table: "floss" | "beads", always: string[]) => [...new Set([...always, ...keys[table], ...Object.keys(prices[table])])].sort((a, b) => a.localeCompare(b));
  const unit = (per: string) => t("unit", { currency: currencySign(currency, locale), per });
  const set = (table: Table, key: string) => (v: string) => setDraft((d) => ({ ...d, [table]: { ...d[table], [key]: v } }));
  const row = (table: Table, key: string, label: string, per: string) => (
    <label key={key} className={s.row}>
      <span className={s.name}>{label}</span>
      <NumberField size="md" min={0} step="any" inputMode="decimal" value={draft[table][key] ?? ""} onChange={set(table, key)} label={`${label}, ${unit(per)}`} testId={`price-${table}-${key}`} />
      <span className={s.per}>{unit(per)}</span>
    </label>
  );
  const save = async () => {
    const next: Prices = { ...prices, currency, floss: kept(draft.floss), beads: kept(draft.beads), fabric: kept(draft.fabric) };
    const ok = await pricesStore.set(next);
    showToast(ok ? t("saved") : t("notSaved"));
    return ok;
  };
  const beads = shown("beads", []);

  return (
    <Modal title={t("title")} onClose={onClose} testId="prices-dialog"
      buttons={[{ label: t("cancel") }, { label: t("save"), primary: true, onClick: save, testId: "prices-save" }]}>
      <p className={ui.hint}>{t("intro")}</p>
      <label className={s.row}>
        <span className={s.name}>{t("currency")}</span>
        <Select size="md" className={s.wide} value={currency} onChange={(v) => setCurrency(v as Currency)} testId="prices-currency"
          options={CURRENCIES.map((c) => ({ value: c, label: `${currencySign(c, locale)} · ${c}` }))} />
      </label>

      <h3 className={s.head}>{t("floss")}</h3>
      {shown("floss", ["DMC"]).map((k) => row("floss", k, k, t("perSkein")))}

      <h3 className={s.head}>{t("beads")}</h3>
      {beads.length ? beads.map((k) => row("beads", k, keyLabel(k), t(byGram(k) ? "perGram" : "perPack"))) : <p className={ui.hint}>{t("noBeads")}</p>}

      <h3 className={s.head}>{t("fabric")}</h3>
      {CUT_KEYS.map((k) => {
        const [w, h] = k.split("x");
        return row("fabric", k, t("cut", { w: w!, h: h! }), t("perPiece"));
      })}
    </Modal>
  );
}
