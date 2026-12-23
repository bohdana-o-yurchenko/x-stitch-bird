"use client";

import { useTranslations } from "next-intl";
import type { WantUnit } from "@/core/stash/wants";
import { Stepper } from "../kit";

const WORD = { skeins: "skein", packs: "pack", loose: "bead", grams: "gram" } as const;

/** How much to buy, in its unit: − / + or typed into. */
export function BuyStepper({ n, unit, step, label, onChange }: { n: number; unit: WantUnit; step: number; label: string; onChange: (n: number) => void }) {
  const t = useTranslations("stash");
  return (
    <Stepper look="boxed" value={n} step={step} clamp unit={t(`unitWord_${WORD[unit]}`, { n })} label={label} testId="to-buy" fieldTestId="to-buy-n"
      labels={{ dec: t("buyLess", { code: label }), inc: t("buyMore", { code: label }), value: t("toBuyOf", { code: label }) }}
      onStep={(d) => onChange(Math.max(0, n + d))}
      onValue={(v) => {
        if (v >= 0 && v <= 9999) onChange(unit === "grams" ? Math.round(v * 100) / 100 : Math.round(v));
      }} />
  );
}
