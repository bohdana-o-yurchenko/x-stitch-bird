"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { costOf, keysOf, type PriceLine } from "@/core/stash/prices";
import { useRole } from "../account/useRole";
import { cx, ui } from "../common/widgets";
import { Button } from "../kit";
import { PricesDialog } from "./PricesDialog";
import { money, usePrices } from "./usePrices";
import s from "./prices.module.css";

/** What each sum costs, the prices and what they price — null while the prices (or the sums) load. */
export function useCost(sums: { label: "toBuy" | "all"; lines: PriceLine[] }[] | null) {
  const { prices } = usePrices();
  if (!prices || !sums) return null;
  const set = !!(Object.keys(prices.floss).length + Object.keys(prices.beads).length + Object.keys(prices.fabric).length);
  return { prices, set, costs: sums.map((x) => ({ ...x, cost: costOf(x.lines, prices) })), keys: keysOf(sums.flatMap((x) => x.lines)) };
}

/**
 * What something costs (BACKLOG B56), in one line: each sum labelled (to buy, all materials), how many things have no
 * price; *Prices…* beside it. No prices yet: a word that they can be set. Its place is kept while the prices load.
 */
export function CostLine({ sums, stacked, testId }: {
  /** Null while what's priced isn't known yet (its place is kept). */
  sums: { label: "toBuy" | "all"; lines: PriceLine[] }[] | null;
  /** Each sum on a line of its own (a narrow column). */
  stacked?: boolean;
  testId?: string;
}) {
  const t = useTranslations("prices");
  const locale = useLocale();
  const cost = useCost(sums);
  const canEdit = useRole("stitch") === "use";
  const [open, setOpen] = useState(false);
  const cls = cx(s.cost, stacked && s.stacked);
  if (!cost) return <p className={cls} aria-busy="true">{"\u00a0"}</p>;
  const { prices, set, costs, keys } = cost;
  return (
    <p className={cls} data-testid={testId}>
      {!set ? <span className={ui.hint}>{t("none")}</span>
        : costs.map((c) => (
          <span key={c.label} data-testid={`cost-${c.label}`}>
            {t(c.label === "toBuy" ? "toBuyCost" : "allCost", { total: money(c.cost.total, prices.currency, locale) })}
            {c.cost.unpriced > 0 && <span className={ui.hint}> · {t("unpriced", { n: c.cost.unpriced })}</span>}
          </span>
        ))}
      {canEdit && <Button size="sm" onClick={() => setOpen(true)} testId="prices-open">{t("open")}</Button>}
      {open && <PricesDialog prices={prices} keys={keys} onClose={() => setOpen(false)} />}
    </p>
  );
}
