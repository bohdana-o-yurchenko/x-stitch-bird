"use client";

import { useLocale, useTranslations } from "next-intl";
import { formatNumber } from "../kit";
import type { useStitchesPlan } from "./useStitchesPlan";

/** How long all its crosses would take at one's usual pace; its place is kept while the days load. */
export function StitchesPlanView({ plan, className }: { plan: NonNullable<ReturnType<typeof useStitchesPlan>>; className?: string }) {
  const t = useTranslations("projectsPage");
  const locale = useLocale();
  return (
    <span className={className} title={t("stitchesPlanTitle")} data-testid="stitches-plan">
      {plan.days !== null ? t("stitchesPlan", { days: plan.days, n: formatNumber(plan.perDay, locale), why: plan.why }) : " "}
    </span>
  );
}
