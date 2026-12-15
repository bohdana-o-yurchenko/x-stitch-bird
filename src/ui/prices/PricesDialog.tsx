"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { keysOf, priceOf, type PriceLine, type PricePer } from "@/core/stash/prices";
import { CURRENCIES, PRICE_TABLES, type Currency, type PriceTable, type ProjectPrices } from "@/core/projects/projectPrices";
import type { Project } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import { Modal, ui } from "../common/widgets";
import { showToast } from "../common/PageToast";
import { currencySign, NumberField, Select } from "../kit";
import { DEFAULT_CURRENCY } from "./CostLine";
import s from "./prices.module.css";

type Table = PriceTable | "fabric";
const SECTIONS: readonly Table[] = ["floss", "beads", "own", "fabric", "items"];
const rowKey = (l: Pick<PriceLine, "table" | "key">) => `${l.table}|${l.key}`;

/** A price as typed: "" for none; a kept number: over 0, to the cent. */
function kept(v: string | undefined): number | undefined {
  const n = Number((v ?? "").replace(",", "."));
  return n > 0 ? Math.round(n * 100) / 100 : undefined;
}

/**
 * A project's prices (BACKLOG B56), one dialog: its currency; a skein of each library floss brand it uses, a pack of
 * each bead series (a gram of Preciosa); each own colour and each checklist thing on its own; one price for its
 * fabric or blank. Only what the project uses (`lines`) is shown. Empty: no price.
 */
export function PricesDialog({ project, lines, onClose }: { project: Project; lines: readonly PriceLine[]; onClose: () => void }) {
  const t = useTranslations("prices");
  const locale = useLocale();
  const now = project.prices;
  const [currency, setCurrency] = useState<Currency>(now?.currency ?? DEFAULT_CURRENCY);
  const rows = keysOf(lines);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(SECTIONS.flatMap((table) => rows[table].map((l) => [rowKey(l), String(priceOf(now, l) ?? "")]))));
  const unit = (per?: PricePer) => (per ? t("unit", { currency: currencySign(currency, locale), per: t(`per_${per}`) }) : currencySign(currency, locale));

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

  const save = async () => {
    // what it uses now, as typed; prices of things it no longer uses are kept (they come back with them)
    const next: ProjectPrices = { currency };
    for (const table of PRICE_TABLES) {
      const m: Record<string, number> = { ...now?.[table] };
      for (const l of rows[table]) {
        const v = kept(draft[rowKey(l)]);
        if (v === undefined) delete m[l.key];
        else m[l.key] = v;
      }
      if (Object.keys(m).length) next[table] = m;
    }
    const fabric = rows.fabric.length ? kept(draft[rowKey(rows.fabric[0]!)]) : now?.fabric;
    if (fabric !== undefined) next.fabric = fabric;
    const ok = await projectsStore.update(project.id, { prices: next });
    showToast(ok ? t("saved") : t("notSaved"));
    return ok;
  };

  return (
    <Modal title={t("title")} onClose={onClose} testId="prices-dialog"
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
