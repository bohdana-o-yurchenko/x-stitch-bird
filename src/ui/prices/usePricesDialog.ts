"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { keysOf, priceOf, type PriceLine, type PricePer } from "@/core/stash/prices";
import { PRICE_TABLES, type Currency, type ProjectPrices } from "@/core/projects/projectPrices";
import type { Project } from "@/core/projects/projects";
import { projectsStore } from "@/editor/projects";
import { showError, showToast } from "../common/PageToast";
import { currencySign } from "../kit";
import { DEFAULT_CURRENCY } from "./CostLine";
import { rowKey, SECTIONS } from "./priceRows";

export type PricesDialogVM = ReturnType<typeof usePricesDialog>;

/** A price as typed: "" for none; a kept number: over 0, to the cent. */
function kept(v: string | undefined): number | undefined {
  const n = Number((v ?? "").replace(",", "."));
  return n > 0 ? Math.round(n * 100) / 100 : undefined;
}

export function usePricesDialog(project: Project, lines: readonly PriceLine[]) {
  const t = useTranslations("prices");
  const locale = useLocale();
  const now = project.prices;
  const [currency, setCurrency] = useState<Currency>(now?.currency ?? DEFAULT_CURRENCY);
  const rows = keysOf(lines);
  const [draft, setDraft] = useState<Record<string, string>>(() =>
    Object.fromEntries(SECTIONS.flatMap((table) => rows[table].map((l) => [rowKey(l), String(priceOf(now, l) ?? "")]))));
  const unit = (per?: PricePer) => (per ? t("unit", { currency: currencySign(currency, locale), per: t(`per_${per}`) }) : currencySign(currency, locale));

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
    (ok ? showToast : showError)(t(ok ? "saved" : "notSaved"));
    return ok;
  };

  return { t, locale, currency, setCurrency, rows, draft, setDraft, unit, save };
}
