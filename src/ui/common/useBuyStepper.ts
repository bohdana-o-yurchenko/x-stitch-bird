"use client";

import { useLocale, useTranslations } from "next-intl";
import type { WantUnit } from "@/core/stash/wants";

const WORD = { skeins: "skein", packs: "pack", loose: "bead", grams: "gram" } as const;

export type BuyStepper = ReturnType<ReturnType<typeof useBuyStepper>>;

/** How much to buy, in its unit: what the kit's `Stepper` says and does for it. */
export function useBuyStepper() {
  const t = useTranslations("stash");
  const locale = useLocale();
  return ({ n, unit, step, min = 0, label, onChange }: { n: number; unit: WantUnit; step: number; /** The least; 0 takes it off the order. */ min?: number; label: string; onChange: (n: number) => void }) => ({
    value: n,
    step,
    min,
    max: 9999,
    unit: t(`unitWord_${WORD[unit]}`, { n }),
    locale,
    label: t("toBuyOf", { code: label }),
    labels: { dec: t("buyLess", { code: label }), inc: t("buyMore", { code: label }) },
    testId: "to-buy",
    fieldTestId: "to-buy-n",
    onStep: (d: number) => onChange(n + d),
    onValue: (v: number) => onChange(unit === "grams" ? Math.round(v * 100) / 100 : Math.round(v)),
  });
}
